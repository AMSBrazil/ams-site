"""AMS Eye-Tracker LSL test receiver - v4 (24/11/2026): v3 translated to English (same behavior).

  - one live plot per channel (last 5 s), one point per received sample
  - samples/s measured from the LSL timestamps, mean interval between samples and LOST FRAMES
    (from the frame counter: a jump from 1000 to 1002 = 1 lost frame)
  - 'Show data flow': every received sample as scrolling text
  - 'Record CSV' saves everything to C:\\recordings\\lsl_receiver_<date>
Reconnects automatically on every new AMS recording (new streams).

Usage: python receptor_lsl_v4.py   (the AMS must be RECORDING in LSL mode)
Requires: python -m pip install pylsl PySide6
MATLAB version: receptor_lsl_ams_v3.m
"""
import os
import sys
import tempfile
import time
from collections import deque

_cfg = os.path.join(tempfile.gettempdir(), "ams_lsl_quiet.cfg")       # no technical messages from liblsl
try:
    with open(_cfg, "w") as _f:
        _f.write("[log]\nlevel = -3\n")
    os.environ.setdefault("LSLAPICFG", _cfg)
except OSError:
    pass

try:
    import pylsl
except ImportError:
    print("pylsl is not installed. Run:  python -m pip install pylsl")
    sys.exit(1)

from PySide6.QtCore import QPointF, QRectF, Qt, QTimer
from PySide6.QtGui import QColor, QFont, QPainter, QPen
from PySide6.QtWidgets import (QApplication, QCheckBox, QHBoxLayout, QLabel, QPlainTextEdit, QPushButton,
                               QSplitter, QVBoxLayout, QWidget)

WINDOW_S = 5.0
COLORS = ["#4fc3f7", "#ffb74d", "#81c784", "#e57373", "#ba68c8", "#fff176", "#4db6ac", "#f06292"]


def channel_names(info):
    names = []
    try:
        ch = info.desc().child("channels").child("channel")
        while not ch.empty():
            names.append(ch.child_value("label") or ch.child_value("name"))
            ch = ch.next_sibling()
    except Exception:
        pass
    return names if len(names) == info.channel_count() else [f"ch{i + 1}" for i in range(info.channel_count())]


class Stream:
    def __init__(self, info):
        self.name = info.name()
        self.inlet = pylsl.StreamInlet(info, max_buflen=10)
        self.inlet.open_stream(5.0)
        self.names = channel_names(self.inlet.info(5.0))
        self.t = deque()                  # LSL timestamps (last WINDOW_S)
        self.x = deque()                  # rows of values
        self.total = 0
        self.lost = 0
        self.last_frame = None
        self.f = None

    def pull(self, flood):
        try:
            chunk, ts = self.inlet.pull_chunk(timeout=0.0, max_samples=4096)
        except Exception:
            return
        if not ts:
            return
        fi = self.names.index("frame") if "frame" in self.names else None
        for t, row in zip(ts, chunk):
            self.t.append(t); self.x.append(row); self.total += 1
            if fi is not None:
                fr = row[fi]
                if self.last_frame is not None and fr > self.last_frame + 1:
                    self.lost += int(fr - self.last_frame - 1)
                self.last_frame = fr
            if flood is not None:
                flood.append(f"{self.name:16s} t={t:.4f}  " + "  ".join(f"{k}={v:.2f}" for k, v in zip(self.names, row)))
            if self.f:
                self.f.write(f"{t:.6f}," + ",".join(f"{v:.4f}" for v in row) + "\n")
        while self.t and self.t[0] < self.t[-1] - WINDOW_S:
            self.t.popleft(); self.x.popleft()

    def rate(self):
        """(samples in the last 1 s, mean interval in ms) from the LSL timestamps."""
        if len(self.t) < 2:
            return 0, float("nan")
        last = self.t[-1]
        n = sum(1 for v in reversed(self.t) if v > last - 1.0)
        recent = [v for v in self.t if v > last - 1.0]
        dt = (recent[-1] - recent[0]) / (len(recent) - 1) * 1000 if len(recent) > 1 else float("nan")
        return n, dt


class Plot(QWidget):
    """Simple plot: one channel of one stream, last 5 s, one point per sample."""

    def __init__(self, stream, ci, color):
        super().__init__()
        self.s, self.ci, self.color = stream, ci, QColor(color)
        self.setMinimumHeight(70)

    def paintEvent(self, _e):
        p = QPainter(self)
        p.fillRect(self.rect(), QColor("#1b1b1b"))
        w, h = self.width(), self.height()
        left, top, bottom = 90, 6, 6
        p.setPen(QColor("#dddddd")); p.setFont(QFont("Segoe UI", 9))
        p.drawText(QRectF(4, 0, left - 8, h), Qt.AlignVCenter | Qt.AlignLeft, self.s.names[self.ci])
        s = self.s
        if not s.t:
            p.drawText(QRectF(left, 0, w - left, h), Qt.AlignCenter, "(no data)"); return
        t_end = s.t[-1]
        pts = [(t, row[self.ci]) for t, row in zip(s.t, s.x) if row[self.ci] == row[self.ci]]   # skip NaN
        if not pts:
            p.drawText(QRectF(left, 0, w - left, h), Qt.AlignCenter, "(empty: NaN)"); return
        ys = [v for _t, v in pts]
        lo, hi = min(ys), max(ys)
        if hi - lo < 1e-9:
            lo, hi = lo - 1, hi + 1
        pad = (hi - lo) * 0.1; lo -= pad; hi += pad
        pw, ph = w - left - 70, h - top - bottom

        def xy(t, v):
            return QPointF(left + (t - (t_end - WINDOW_S)) / WINDOW_S * pw, top + (hi - v) / (hi - lo) * ph)
        p.setPen(QColor("#333333")); p.drawRect(left, top, pw, ph)
        p.setPen(QPen(self.color, 1.0))
        prev = None
        for t, v in pts:
            q = xy(t, v)
            if prev is not None and t - prev[0] < 0.05:
                p.drawLine(prev[1], q)
            prev = (t, q)
        p.setPen(QPen(self.color, 3.0))
        for t, v in pts:
            p.drawPoint(xy(t, v))
        p.setPen(QColor("#dddddd"))
        p.drawText(QRectF(left + pw + 4, top, 66, ph), Qt.AlignVCenter | Qt.AlignLeft, f"{ys[-1]:.2f}")
        p.setPen(QColor("#888888")); p.setFont(QFont("Segoe UI", 7))
        p.drawText(QRectF(left + pw + 4, top, 66, 12), Qt.AlignLeft, f"{hi:.1f}")
        p.drawText(QRectF(left + pw + 4, top + ph - 12, 66, 12), Qt.AlignLeft, f"{lo:.1f}")


class Window(QWidget):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("AMS LSL receiver - live (last 5 s, 1 point per sample)")
        self.resize(1100, 800)
        self.setStyleSheet("background:#121212;color:#eeeeee;font:10pt 'Segoe UI';")
        self.streams = {}
        lay = QVBoxLayout(self)
        top = QHBoxLayout()
        self.status = QLabel("Looking for AMS streams (the AMS must be RECORDING in LSL mode)...")
        top.addWidget(self.status, 1)
        self.c_flood = QCheckBox("Show data flow (every sample)"); top.addWidget(self.c_flood)
        self.b_csv = QPushButton("Record CSV"); self.b_csv.setCheckable(True); top.addWidget(self.b_csv)
        self.b_csv.toggled.connect(self._csv)
        lay.addLayout(top)
        split = QSplitter(Qt.Vertical); lay.addWidget(split, 1)
        self.plots_box = QWidget(); self.plots = QVBoxLayout(self.plots_box); self.plots.setSpacing(2)
        split.addWidget(self.plots_box)
        self.flood = QPlainTextEdit(); self.flood.setReadOnly(True); self.flood.setMaximumBlockCount(3000)
        self.flood.setStyleSheet("background:#000;color:#9be29b;font:9pt Consolas;")
        self.flood.setVisible(False); split.addWidget(self.flood)
        self.c_flood.toggled.connect(self.flood.setVisible)
        self.out_dir = None
        self.t_scan = 0.0
        self.timer = QTimer(self); self.timer.timeout.connect(self.tick); self.timer.start(30)

    def _csv(self, on):
        if on:
            self.out_dir = os.path.join(r"C:\recordings", time.strftime("lsl_receiver_%Y%m%d_%H%M%S"))
            os.makedirs(self.out_dir, exist_ok=True)
            for s in self.streams.values():
                self._open_csv(s)
            self.b_csv.setText("Recording CSV... (click to stop)")
        else:
            for s in self.streams.values():
                if s.f:
                    s.f.close(); s.f = None
            if self.out_dir:
                self.status.setText(f"CSV files saved in {self.out_dir}")
            self.out_dir = None; self.b_csv.setText("Record CSV")

    def _open_csv(self, s):
        if self.out_dir and not s.f:
            s.f = open(os.path.join(self.out_dir, f"{s.name}_{time.strftime('%H%M%S')}.csv"), "w", encoding="utf-8")
            s.f.write("lsl_time," + ",".join(s.names) + "\n")

    def rebuild(self):
        while self.plots.count():
            it = self.plots.takeAt(0)
            if it.widget():
                it.widget().deleteLater()
        k = 0
        for s in self.streams.values():
            head = QLabel(s.name); head.setStyleSheet("font:bold 10pt 'Segoe UI';color:#ffffff;padding-top:4px;")
            s.head = head; self.plots.addWidget(head)
            for ci, n in enumerate(s.names):
                if n in ("frame", "ok"):
                    continue
                self.plots.addWidget(Plot(s, ci, COLORS[k % len(COLORS)])); k += 1

    def scan(self):
        found = {i.uid(): i for i in pylsl.resolve_streams(wait_time=0.3) if i.name().startswith("AMS_")}
        changed = False
        for uid in list(self.streams):
            s = self.streams[uid]
            if uid in found:
                s.miss = 0
                continue
            s.miss = getattr(s, "miss", 0) + 1         # a quick search can miss a stream: drop it after 3 misses
            if s.miss >= 3:
                self.streams.pop(uid)
                if s.f:
                    s.f.close()
                changed = True
        for uid, info in found.items():
            if uid not in self.streams:
                self.streams[uid] = Stream(info); self._open_csv(self.streams[uid]); changed = True
        if changed:
            self.rebuild()

    def tick(self):
        now = time.time()
        if now - self.t_scan > 2.0:
            self.t_scan = now; self.scan()
        lines = [] if self.c_flood.isChecked() else None
        for s in self.streams.values():
            s.pull(lines)
        if lines:
            self.flood.appendPlainText("\n".join(lines[-1500:]))
        if self.streams:
            for s in self.streams.values():
                n, dt = s.rate()
                lost = f" | lost frames: {s.lost}" if "frame" in s.names else ""
                s.head.setText(f"{s.name}   {n} samples in the last second   (1 every {dt:.2f} ms)"
                               f" | received: {s.total}{lost}")
            if self.out_dir is None:
                self.status.setText(f"Receiving {len(self.streams)} AMS stream(s)")
        elif self.out_dir is None:
            self.status.setText("Looking for AMS streams (the AMS must be RECORDING in LSL mode)...")
        for i in range(self.plots.count()):
            w = self.plots.itemAt(i).widget()
            if isinstance(w, Plot):
                w.update()

    def closeEvent(self, e):
        self._csv(False)
        super().closeEvent(e)


def main():
    app = QApplication(sys.argv)
    w = Window(); w.show()
    if "--seconds" in sys.argv:                       # automatic test: closes by itself
        secs = float(sys.argv[sys.argv.index("--seconds") + 1])

        def report():
            for s in w.streams.values():
                n, dt = s.rate()
                print(f"{s.name}: {n} samples/s, received {s.total}, lost frames {s.lost}", flush=True)
            if "--print" in sys.argv:
                w.grab().save(sys.argv[sys.argv.index("--print") + 1])
            app.quit()
        QTimer.singleShot(int(secs * 1000), report)
    app.exec()


if __name__ == "__main__":
    main()
