function AMS_LSL = receptor_lsl_ams_v3(seconds, pngFile)
% RECEPTOR_LSL_AMS_V3  AMS Eye-Tracker LSL test receiver for MATLAB - v3 (24/11/2026).
% Same as the Python receiver (receptor_lsl_v4.py / RECEPTOR_LSL_GRAFICO.bat):
%   - one live plot per channel (last 5 s), one point per received sample
%   - per stream: samples in the last second, mean interval, total received and LOST FRAMES
%     (from the frame counter: a jump from 1000 to 1002 = 1 lost frame)
%   - "Show data flow": every received sample as scrolling text
%   - "Record CSV": saves everything to C:\recordings\lsl_receiver_<date>
%   - reconnects automatically on every new AMS recording (new streams)
%
%   receptor_lsl_ams_v3        -> runs until the window is closed
%   receptor_lsl_ams_v3(30)    -> runs for 30 s
%   D = receptor_lsl_ams_v3(30) -> also returns the received data (t = LSL clock in s, x = columns)
%
% Before: open the AMS in LSL mode (Preferences > Enable LSL mode) and click Record.
% LSL access (uses whichever is available, nothing to compile):
%   A) liblsl-Matlab (official, github.com/labstreaminglayer/liblsl-Matlab, "release" for Windows):
%      addpath(genpath('<folder>')) so that lsl_loadlib.m exists;
%   B) without downloading anything: pylsl from the Python installed on this PC, through MATLAB's pyenv.

if nargin < 1 || isempty(seconds), seconds = Inf; end
if nargin < 2, pngFile = ''; end
WINDOW_S = 5;

if exist('lsl_loadlib', 'file') == 2
    mode = 'liblsl-Matlab'; lib = lsl_loadlib();
else
    mode = 'pylsl (Python bridge)'; usePython(); lib = [];
end
fprintf('LSL access: %s\n', mode);

S = struct('uid', {}, 'name', {}, 'inlet', {}, 'cols', {}, 't', {}, 'x', {}, ...
           'total', {}, 'lost', {}, 'lastFrame', {}, 'fid', {}, 'allT', {}, 'allX', {}, 'miss', {});
outDir = '';

fig = figure('Name', 'AMS LSL receiver - live (last 5 s, 1 point per sample)', 'NumberTitle', 'off', ...
             'Color', [0.07 0.07 0.07], 'Position', [80 60 1100 800], 'MenuBar', 'none', 'ToolBar', 'none');
hStatus = uicontrol(fig, 'Style', 'text', 'Units', 'normalized', 'Position', [0.01 0.955 0.62 0.035], ...
    'String', 'Looking for AMS streams (the AMS must be RECORDING in LSL mode)...', ...
    'HorizontalAlignment', 'left', 'BackgroundColor', [0.07 0.07 0.07], 'ForegroundColor', [0.93 0.93 0.93], ...
    'FontSize', 10);
hFlow = uicontrol(fig, 'Style', 'checkbox', 'Units', 'normalized', 'Position', [0.64 0.958 0.18 0.032], ...
    'String', 'Show data flow (every sample)', 'BackgroundColor', [0.07 0.07 0.07], ...
    'ForegroundColor', [0.93 0.93 0.93], 'Callback', @(~, ~) layout());
hCsv = uicontrol(fig, 'Style', 'togglebutton', 'Units', 'normalized', 'Position', [0.83 0.955 0.16 0.036], ...
    'String', 'Record CSV', 'Callback', @(h, ~) toggleCsv(get(h, 'Value')));
plotPanel = uipanel(fig, 'Units', 'normalized', 'Position', [0 0 1 0.95], 'BorderType', 'none', ...
    'BackgroundColor', [0.07 0.07 0.07]);
flowBox = uicontrol(fig, 'Style', 'listbox', 'Units', 'normalized', 'Position', [0.01 0.01 0.98 0.3], ...
    'BackgroundColor', [0 0 0], 'ForegroundColor', [0.61 0.89 0.61], 'FontName', 'Consolas', ...
    'FontSize', 9, 'Visible', 'off', 'String', {});
flowLines = {};
items = zeros(0, 2); ax = gobjects(0); ln = gobjects(0); dots = gobjects(0); heads = gobjects(0);
colors = [0.31 0.76 0.97; 1 0.72 0.30; 0.51 0.78 0.52; 0.90 0.45 0.45; 0.73 0.41 0.78; ...
          1 0.95 0.46; 0.30 0.71 0.67; 0.94 0.38 0.57];

tStart = tic; tScan = -Inf; tDraw = tic;
while ishandle(fig) && toc(tStart) < seconds
    if toc(tStart) - tScan > 2
        tScan = toc(tStart); scan();
    end
    showFlow = get(hFlow, 'Value') == 1;
    newLines = {};
    for k = 1:numel(S)
        [x, t] = pullChunk(S(k).inlet, mode);
        if isempty(t), continue; end
        fi = find(strcmpi(S(k).cols, 'frame'), 1);
        for r = 1:numel(t)
            if ~isempty(fi)
                fr = x(r, fi);
                if ~isempty(S(k).lastFrame) && fr > S(k).lastFrame + 1
                    S(k).lost = S(k).lost + (fr - S(k).lastFrame - 1);
                end
                S(k).lastFrame = fr;
            end
            if showFlow
                parts = arrayfun(@(c) sprintf('%s=%.2f', S(k).cols{c}, x(r, c)), 1:numel(S(k).cols), ...
                                 'UniformOutput', false);
                newLines{end + 1} = sprintf('%-16s t=%.4f  %s', S(k).name, t(r), strjoin(parts, '  ')); %#ok<AGROW>
            end
        end
        if S(k).fid > 0
            fprintf(S(k).fid, ['%.6f' repmat(',%.4f', 1, size(x, 2)) '\n'], [t(:) x]');
        end
        S(k).total = S(k).total + numel(t);
        S(k).t = [S(k).t; t(:)]; S(k).x = [S(k).x; x];
        S(k).allT = [S(k).allT; t(:)]; S(k).allX = [S(k).allX; x];
        keep = S(k).t >= S(k).t(end) - WINDOW_S;
        S(k).t = S(k).t(keep); S(k).x = S(k).x(keep, :);
    end
    if showFlow && ~isempty(newLines)
        flowLines = [flowLines, newLines]; %#ok<AGROW>
        if numel(flowLines) > 1500, flowLines = flowLines(end - 1499:end); end
        set(flowBox, 'String', flowLines, 'Value', numel(flowLines));
    end
    if toc(tDraw) > 0.1 && ishandle(fig)
        tDraw = tic; draw();
    end
    pause(0.02);
end
toggleCsv(0);
AMS_LSL = struct('name', {S.name}, 'cols', {S.cols}, 't', {S.allT}, 'x', {S.allX}, ...
                 'total', {S.total}, 'lost', {S.lost});
for k = 1:numel(S)
    fprintf('%s: %d samples/s, received %d, lost frames %d\n', S(k).name, rateOf(S(k)), S(k).total, S(k).lost);
end
if ~isempty(pngFile) && ishandle(fig)
    exportgraphics(fig, pngFile);
end
if isfinite(seconds) && ishandle(fig), close(fig); end

    % ---------------------------------------------------------------- nested helpers
    function scan()
        found = findStreams(lib, mode);
        changed = false;
        keepIdx = true(1, numel(S));
        for kk = 1:numel(S)
            if any(strcmp(S(kk).uid, {found.uid}))
                S(kk).miss = 0;
            else                                   % a quick search can miss a stream: drop it only after 3 misses
                S(kk).miss = S(kk).miss + 1;
                if S(kk).miss >= 3
                    if S(kk).fid > 0, fclose(S(kk).fid); end
                    keepIdx(kk) = false; changed = true;
                end
            end
        end
        S = S(keepIdx);
        for ff = 1:numel(found)
            if any(strcmp(found(ff).uid, {S.uid})), continue; end
            [inl, cols] = openInlet(found(ff).info, mode);
            S(end + 1) = struct('uid', found(ff).uid, 'name', found(ff).name, 'inlet', inl, 'cols', {cols}, ...
                't', [], 'x', zeros(0, numel(cols)), 'total', 0, 'lost', 0, 'lastFrame', [], 'fid', -1, ...
                'allT', [], 'allX', zeros(0, numel(cols)), 'miss', 0); %#ok<AGROW>
            openCsv(numel(S));
            fprintf('  + %-16s columns: %s\n', found(ff).name, strjoin(cols, ', '));
            changed = true;
        end
        if changed, rebuild(); end
    end

    function rebuild()
        delete(get(plotPanel, 'Children'));
        items = zeros(0, 2);
        for kk = 1:numel(S)
            for c = 1:numel(S(kk).cols)
                if ~any(strcmpi(S(kk).cols{c}, {'frame', 'ok'})), items(end + 1, :) = [kk c]; end %#ok<AGROW>
            end
        end
        n = size(items, 1);
        ax = gobjects(n, 1); ln = gobjects(n, 1); dots = gobjects(n, 1); heads = gobjects(numel(S), 1);
        for i = 1:n
            ax(i) = axes(plotPanel, 'Color', [0.105 0.105 0.105], 'XColor', [0.6 0.6 0.6], ...
                'YColor', [0.6 0.6 0.6], 'Box', 'on', 'FontSize', 7); %#ok<LAXES>
            hold(ax(i), 'on');
            col = colors(mod(i - 1, size(colors, 1)) + 1, :);
            ln(i) = plot(ax(i), NaN, NaN, '-', 'Color', col, 'LineWidth', 1);
            dots(i) = plot(ax(i), NaN, NaN, '.', 'Color', col, 'MarkerSize', 8);
            ylabel(ax(i), strrep(S(items(i, 1)).cols{items(i, 2)}, '_', '\_'), 'Color', [0.87 0.87 0.87], ...
                'Rotation', 0, 'HorizontalAlignment', 'right', 'FontSize', 9);
            set(ax(i), 'XLim', [-WINDOW_S 0]);
        end
        for kk = 1:numel(S)
            heads(kk) = uicontrol(plotPanel, 'Style', 'text', 'Units', 'normalized', ...
                'HorizontalAlignment', 'left', 'BackgroundColor', [0.07 0.07 0.07], ...
                'ForegroundColor', [1 1 1], 'FontWeight', 'bold', 'String', S(kk).name);
        end
        layout();
    end

    function layout()
        showFlow = get(hFlow, 'Value') == 1;
        set(flowBox, 'Visible', ternary(showFlow, 'on', 'off'));
        set(plotPanel, 'Position', ternary(showFlow, [0 0.32 1 0.63], [0 0 1 0.95]));
        n = size(items, 1); nh = numel(heads);
        if n == 0 && nh == 0, return; end
        unit = 1 / (n + 0.55 * nh); y = 1;
        i = 1;
        for kk = 1:numel(S)
            y = y - 0.55 * unit;
            if kk <= nh && isgraphics(heads(kk)), set(heads(kk), 'Position', [0.01 y 0.98 0.55 * unit]); end
            while i <= n && items(i, 1) == kk
                y = y - unit;
                if isgraphics(ax(i)), set(ax(i), 'Position', [0.10 y + 0.12 * unit 0.82 0.80 * unit]); end
                i = i + 1;
            end
        end
    end

    function draw()
        for i = 1:size(items, 1)
            kk = items(i, 1); c = items(i, 2);
            if ~isgraphics(ln(i)) || isempty(S(kk).t), continue; end
            tt = S(kk).t - S(kk).t(end); yy = S(kk).x(:, c);
            set(ln(i), 'XData', tt, 'YData', yy); set(dots(i), 'XData', tt, 'YData', yy);
            f = yy(isfinite(yy));
            if ~isempty(f)
                lo = min(f); hi = max(f); if hi - lo < 1e-9, lo = lo - 1; hi = hi + 1; end
                pad = 0.1 * (hi - lo); set(ax(i), 'YLim', [lo - pad, hi + pad]);
                title(ax(i), sprintf('%.2f', f(end)), 'Color', [0.87 0.87 0.87], 'FontSize', 8, ...
                      'FontWeight', 'normal', 'Units', 'normalized', 'Position', [1.02 0.35 0], ...
                      'HorizontalAlignment', 'left');
            end
        end
        for kk = 1:min(numel(S), numel(heads))
            if ~isgraphics(heads(kk)), continue; end
            [n1, dt] = rateOf(S(kk));
            lost = '';
            if any(strcmpi(S(kk).cols, 'frame')), lost = sprintf(' | lost frames: %d', S(kk).lost); end
            set(heads(kk), 'String', sprintf('%s   %d samples in the last second   (1 every %.2f ms) | received: %d%s', ...
                S(kk).name, n1, dt, S(kk).total, lost));
        end
        if isempty(outDir)
            if isempty(S)
                set(hStatus, 'String', 'Looking for AMS streams (the AMS must be RECORDING in LSL mode)...');
            else
                set(hStatus, 'String', sprintf('Receiving %d AMS stream(s)', numel(S)));
            end
        end
        drawnow limitrate;
    end

    function toggleCsv(on)
        if on
            outDir = fullfile('C:\recordings', ['lsl_receiver_' datestr(now, 'yyyymmdd_HHMMSS')]); %#ok<TNOW1,DATST>
            if ~isfolder(outDir), mkdir(outDir); end
            for kk = 1:numel(S), openCsv(kk); end
            if ishandle(fig), set(hCsv, 'String', 'Recording CSV... (click to stop)'); end
        else
            for kk = 1:numel(S)
                if S(kk).fid > 0, fclose(S(kk).fid); S(kk).fid = -1; end
            end
            if ~isempty(outDir) && ishandle(fig), set(hStatus, 'String', ['CSV files saved in ' outDir]); end
            outDir = '';
            if ishandle(fig), set(hCsv, 'String', 'Record CSV', 'Value', 0); end
        end
    end

    function openCsv(kk)
        if isempty(outDir) || S(kk).fid > 0, return; end
        S(kk).fid = fopen(fullfile(outDir, sprintf('%s_%s.csv', S(kk).name, datestr(now, 'HHMMSS'))), 'w'); %#ok<TNOW1,DATST>
        fprintf(S(kk).fid, 'lsl_time,%s\n', strjoin(S(kk).cols, ','));
    end
end

% -------------------------------------------------------------------------------------------------
function [n, dt] = rateOf(s)
n = 0; dt = NaN;
if numel(s.t) < 2, return; end
recent = s.t(s.t > s.t(end) - 1);
n = numel(recent);
if n > 1, dt = (recent(end) - recent(1)) / (n - 1) * 1000; end
end

function out = ternary(c, a, b)
if c, out = a; else, out = b; end
end

function usePython()
pe = pyenv;
if strlength(pe.Executable) == 0 || ~contains(pe.Executable, 'Python311')
    cand = fullfile(getenv('LOCALAPPDATA'), 'Programs', 'Python', 'Python311', 'python.exe');
    if isfile(cand) && pe.Status ~= "Loaded"
        pyenv('Version', cand);
    end
end
try
    py.importlib.import_module('pylsl');
catch err
    error(['No liblsl-Matlab and no pylsl in MATLAB''s Python (%s).\n' ...
           'Install liblsl-Matlab (precompiled release) or run in a Command Prompt: python -m pip install pylsl'], err.message);
end
end

function found = findStreams(lib, mode)
found = struct('uid', {}, 'name', {}, 'info', {});
if strcmp(mode, 'liblsl-Matlab')
    r = lsl_resolve_all(lib, 0.3);
    for i = 1:numel(r)
        nm = r{i}.name();
        if startsWith(nm, 'AMS_'), found(end + 1) = struct('uid', r{i}.uid(), 'name', nm, 'info', r(i)); end %#ok<AGROW>
    end
else
    r = py.pylsl.resolve_streams(0.3);
    for i = 1:int64(py.len(r))
        info = r{i};
        nm = char(info.name());
        if startsWith(nm, 'AMS_'), found(end + 1) = struct('uid', char(info.uid()), 'name', nm, 'info', {{info}}); end %#ok<AGROW>
    end
end
end

function [inlet, cols] = openInlet(info, mode)
info = info{1};
if strcmp(mode, 'liblsl-Matlab')
    inlet = lsl_inlet(info); inlet.open_stream();
    ii = inlet.info(); n = ii.channel_count(); cols = cell(1, n);
    ch = ii.desc().child('channels').child('channel');
    for i = 1:n
        lab = ch.child_value('label'); if isempty(lab), lab = sprintf('ch%d', i); end
        cols{i} = lab; ch = ch.next_sibling();
    end
else
    inlet = py.pylsl.StreamInlet(info, pyargs('max_buflen', int32(10)));
    inlet.open_stream(5.0);
    ii = inlet.info(5.0); n = double(ii.channel_count()); cols = cell(1, n);
    ch = ii.desc().child('channels').child('channel');
    for i = 1:n
        lab = char(ch.child_value('label')); if isempty(lab), lab = sprintf('ch%d', i); end
        cols{i} = lab; ch = ch.next_sibling();
    end
end
end

function [x, t] = pullChunk(inlet, mode)
if strcmp(mode, 'liblsl-Matlab')
    [x, t] = inlet.pull_chunk(); x = double(x'); t = double(t(:));
else
    r = inlet.pull_chunk(0.0, int32(4096));
    b = r{2};
    if int64(py.len(b)) == 0, x = []; t = []; return; end
    t = double(py.numpy.array(b)); t = t(:);
    x = double(py.numpy.array(r{1}));
    if size(x, 1) ~= numel(t), x = x'; end
end
end
