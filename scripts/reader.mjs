import { pages, author } from '../site/pages.js';
import { reading, channels } from './editorial.mjs';

export const menuButton = `<button type="button" class="menu-toggle" aria-haspopup="dialog" aria-controls="site-menu" aria-label="Menüyü aç">
  <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h12"/></svg></button>`;
export const dismiss = `<form method="dialog"><button type="submit" aria-label="Kapat" autofocus>×</button></form>`;
const groups = [
  ['Miloruna', ['home', 'about', 'projects', 'contact']],
  ['Hizmetler', ['product', 'shop', 'software', 'growth', 'ai', 'api']],
  ['Yazılar', ['story', 'guide']],
];

export function directory(id) {
  return `<dialog class="directory" id="site-menu" aria-label="Site menüsü">
    ${dismiss}
    <nav aria-label="Tüm sayfalar">${groups.map(([title, keys]) => `<section>
      <h2>${title}</h2>
      ${keys.map(key => `<a href="${pages[key].path}"${id === key ? ' aria-current="page"' : ''}>${pages[key].label}</a>`).join('\n      ')}
    </section>`).join('\n    ')}</nav>
  </dialog>`;
}

export function reader(id, metadata) {
  const page = pages[id];
  const { heading, intro, heroExtra = '', sections, related } = reading[id];
  const category = page.article ? 'Yazılar' : page.service ? 'Hizmetler' : page.label;
  const contact = id === 'contact' ? '<a class="contact" href="/projelerim">Projelerim ↗</a>' :
    '<a class="contact" href="/iletisim">Bana ulaş <span aria-hidden="true">↗</span></a>';
  return `<!doctype html>
<html lang="tr"><head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#f7eedc">
  ${metadata}
  <link rel="icon" href="/favicon.png?v=emblem" type="image/png" sizes="96x96">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=emblem" sizes="180x180">
  <link rel="stylesheet" href="/reader.css?v=1">
  <script defer src="/analytics.js"></script>
</head>
<body class="reader">
  <a class="skip" href="#icerik">İçeriğe geç</a>
  <header class="masthead">
    <a class="brand" id="home-link" href="/" aria-label="Miloruna ana sayfa"><img src="/mark.png?v=emblem" width="56" height="56" alt=""></a>
    ${menuButton}
    ${contact}
  </header>
  <main>
    <article>
      <header class="cover ${page.art} ${page.article ? 'story' : ''}">
        <img src="/art/${page.art}.webp" fetchpriority="high" alt="">
        <div class="cover-copy">
          <p class="category"><a href="/">Miloruna</a> <span>${category}</span></p>
          <h1>${heading[0]}${heading[1] ? ` <em>${heading[1]}</em>` : ''}</h1>
          <p class="summary">${intro}</p>
          ${heroExtra}
          ${page.article ? `<a class="byline" rel="author" href="/hakkimda">${author}</a>` : ''}
        </div>
      </header>
      <div class="spread" id="icerik">
        <nav class="contents" aria-label="Bu sayfada">
          <p>Bu sayfada</p>
          ${sections.map(([slug, title]) => `<a href="#${slug}">${title}</a>`).join('\n          ')}
        </nav>
        <div class="prose">
          ${sections.map(([slug, title, body]) => `<section id="${slug}"><h2>${title}</h2>${body}</section>`).join('\n          ')}
        </div>
      </div>
    </article>
    <nav class="related" aria-label="İlgili sayfalar">
      ${related.map(key => `<a href="${pages[key].path}">${pages[key].label} <span aria-hidden="true">↗</span></a>`).join('\n      ')}
    </nav>
  </main>
  <footer><a href="/">Miloruna</a>${channels}</footer>
  ${directory(id)}
</body></html>`;
}
