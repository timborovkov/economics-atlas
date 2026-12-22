// Google Analytics: the live site only, with every advertising use denied. Hosting your own copy? Change the host name and ID, or delete this file.
if (location.hostname === 'economics-atlas.timb.dev') {
  window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
  gtag('js', new Date()); gtag('config', 'G-PFRXGGQGWT');
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=G-PFRXGGQGWT'; document.head.append(s);
  addEventListener('open-view', e => gtag('event', 'open_view', { view_name: e.detail })); // atlas.js sends this for each place, lesson and exam
}
