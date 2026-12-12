// Keep local tests and preview deployments out of production reporting.
if (location.hostname === 'www.miloruna.com' || location.hostname === 'miloruna.com') {
  const id = 'G-EYYC3E3TMG';
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('js', new Date());
  gtag('config', id);
  document.head.append(tag);
}
