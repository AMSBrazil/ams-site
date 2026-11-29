/* Google Analytics 4 — carrega SOMENTE após consentimento (ver consent1.js).
   ID de medição abaixo; só funciona no domínio publicado. */
const AMS_GA_ID = 'G-P8ZS7RXRH4';
(() => {
  let loaded = false;
  window.amsLoadGA = function () {
    const id = AMS_GA_ID;
    if (loaded || !id || !/(^|\.)amsbrazil\.com$/i.test(location.hostname)) return;
    loaded = true;
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', id);
  };
})();
