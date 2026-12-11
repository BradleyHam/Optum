// Keep one browser out of the analytics, so testing the site doesn't add to its figures.
// Open any page with ?analytics=off once in each browser you test on (laptop, phone);
// ?analytics=on undoes it. The choice is saved in that browser (localStorage
// "no_analytics"), so it lasts until the site data is cleared. The same switch is on
// every Rank Higher site. It runs before the tag below, which checks window.__noAnalytics,
// and forms send internal: true so /api/enquiry skips its GA4 event too.
(function () {
  var off = false;
  try {
    var url = new URL(window.location.href);
    var choice = url.searchParams.get('analytics');
    if (choice === 'off') localStorage.setItem('no_analytics', '1');
    if (choice === 'on') localStorage.removeItem('no_analytics');
    off = localStorage.getItem('no_analytics') === '1';
    if (choice === 'off' || choice === 'on') {
      // Take ?analytics= off the address bar so a copied link doesn't pass it on. Done again
      // after a moment because Next.js can put the original URL back while it starts up.
      var cleanUrl = function () {
        var now = new URL(window.location.href);
        if (!now.searchParams.has('analytics')) return;
        now.searchParams.delete('analytics');
        history.replaceState(history.state, '', now.pathname + now.search + now.hash);
      };
      var showNote = function () {
        cleanUrl();
        setTimeout(cleanUrl, 1000);
        setTimeout(cleanUrl, 3000);
        var note = document.createElement('div');
        note.textContent = off
          ? "Analytics is off in this browser. Your visits and clicks won't be counted."
          : 'Analytics is back on in this browser.';
        note.setAttribute('role', 'status');
        note.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:2147483647;max-width:calc(100vw - 32px);padding:10px 14px;border-radius:8px;background:#111;color:#fff;font:500 14px/1.4 system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.3)';
        document.body.appendChild(note);
        setTimeout(function () { note.remove(); }, 6000);
      };
      if (document.readyState === 'complete') showNote();
      else window.addEventListener('load', showNote);
    }
  } catch (e) {}
  window.__noAnalytics = off;
  if (off && "G-55X3P0MF8P") window['ga-disable-' + "G-55X3P0MF8P"] = true;
})();

// The visitor's GA4 IDs, read from Google's own cookies. Enquiry forms send these to
// /api/enquiry so the server-confirmed enquiry_received event joins the visitor's
// session in GA4 and keeps its traffic source (e.g. organic search).
window.optumAnalyticsContext = function () {
  const cookie = name => document.cookie.split('; ').find(row => row.startsWith(name + '='))?.split('=')[1] || '';
  const clientId = cookie('_ga').split('.').slice(-2).join('.');
  // Session cookie formats: GS1.1.<session>.<count>... or GS2.1.s<session>$o<count>...
  const session = cookie('_ga_55X3P0MF8P').match(/^GS\d\.\d\.s?(\d+)/)?.[1] || '';
  return {client_id: /^\d+\.\d+$/.test(clientId) ? clientId : '', session_id: session, page_location: window.location.href, ...(window.__noAnalytics ? {internal: true} : {})};
};

// Keep local development and Vercel previews out of the production GA4 property.
(function () {
  if (!['optum.co.nz', 'www.optum.co.nz'].includes(window.location.hostname)) return;
  // This browser opted out with ?analytics=off (top of this file).
  if (window.__noAnalytics) return;
  if (window.optumAnalyticsLoaded) return;
  window.optumAnalyticsLoaded = true;

  const measurementId = 'G-55X3P0MF8P';
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  // GA4 sends one page_view automatically for each full page load.
  window.gtag('config', measurementId);

  document.addEventListener('optum-enquiry-sent', event => {
    window.gtag('event', 'generate_lead', event.detail);
  });

  // Where on the page a link or button sits, e.g. "header", "footer", "emergency-callout".
  const placeOf = element => {
    if (element.closest('.mobile-action-dock')) return 'mobile_bar';
    if (element.closest('#drawer')) return 'menu';
    if (element.closest('header')) return 'header';
    if (element.closest('footer')) return 'footer';
    if (element.closest('.plumb-modal, #enquire')) return 'enquiry_form';
    const section = element.closest('section');
    return (section?.className || '').split(/\s+/)[0] || 'page';
  };

  // Enquiry buttons that open a form (e.g. "Request a plumber" on the plumbing page).
  document.addEventListener('optum-enquiry-open', event => {
    window.gtag('event', 'enquiry_open', event.detail);
  });

  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (link?.protocol === 'tel:') window.gtag('event', 'phone_click', {link_location: placeOf(link)});
    if (link?.protocol === 'mailto:') window.gtag('event', 'email_click', {link_location: placeOf(link)});
  }, true);

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  document.head.appendChild(script);
})();
