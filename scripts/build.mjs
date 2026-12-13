import { readFileSync, writeFileSync, readdirSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pages, origin, author, pageInfo } from '../site/pages.js';
import { reading } from './editorial.mjs';
import { reader, directory, menuButton, dismiss } from './reader.mjs';
import { services, details } from '../site/services.js';

const source = fileURLToPath(new URL('../site/', import.meta.url));
const template = readFileSync(resolve(source, 'index.html'), 'utf8');
const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function head(id, robots) {
  const { title, url, meta, schema } = pageInfo(id);
  const tags = { ...meta, author, robots, 'og:site_name': 'Miloruna',
    'og:locale': 'tr_TR', 'og:image:width': '1200', 'og:image:height': '630',
    'og:image:type': 'image/jpeg', 'twitter:card': 'summary_large_image' };
  const poster = pages[id].art;
  return [
    `<title>${escape(title)}</title>`,
    `<link rel="canonical" href="${url}">`,
    ...Object.entries(tags).map(([key, val]) =>
      `<meta ${key.startsWith('og:') ? 'property' : 'name'}="${key}" content="${escape(val)}">`),
    `<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>`,
    `<link rel="preload" href="/art/${poster}.webp" as="image" fetchpriority="high">`,
    '<link rel="stylesheet" href="/navigation.css?v=1">',
    '<script type="module" src="/navigation.js?v=1"></script>',
    `<noscript><style>
      html,body{height:auto!important;overflow:auto!important}
      #world,.directory form,.menu-toggle,.estimate{display:none!important}
      .site-guide{display:block!important;max-width:48rem;margin:auto;padding:6vw;line-height:1.6}
      #site-menu${details[id] ? ',#service-details' : ''}{position:static;display:block;max-height:none;margin:2rem auto}
    </style></noscript>`,
  ].join('\n  ');
}

const nav = `<nav aria-label="Hizmetler"><a href="/">Miloruna</a>
  <a href="/web-tasarim">Web tasarımı ve özel yazılım</a>
  <a href="/otomasyonlar">Otomasyon ve entegrasyon</a></nav>`;
const links = `<p><a href="mailto:bilgenberkay34@gmail.com">bilgenberkay34@gmail.com</a> ·
  <a href="https://www.instagram.com/kaannlab/">@kaannlab</a></p>`;

export function render(id, preview = false) {
  const page = pages[id], service = services[id];
  const robots = preview ? 'noindex,nofollow' : 'index,follow,max-image-preview:large';
  if (reading[id]) return reader(id, head(id, robots));
  const guide = `<section class="site-guide">${nav}
    <h2>${page.service ? page.label : '360° yazılım hizmetleri'}</h2>
    <p>${author} · Miloruna</p><p>${service?.description ?? page.description}</p>${links}</section>`;
  let html = template.replace('<!-- page metadata -->', head(id, robots))
    .replace('<!-- accessible alternative -->', guide)
    .replace('<!-- menu button -->', menuButton)
    .replace('<!-- directory -->', directory(id))
    .replace('<!-- dismiss -->', dismiss)
    .replace('<!-- service detail -->', details[id] ?? '');
  if (service) {
    const [first, second] = service.headline;
    html = html.replace('<h1 id="title">', '<h2 id="title">').replace('</h1>', '</h2>')
      .replace('id="world" class="world"', 'id="world" class="world is-crossed is-room"')
      .replace('aria-labelledby="service-title" hidden', `aria-labelledby="service-title" data-service="${id}"`)
      .replace('id="service-role"></span>', `id="service-role">${escape(service.title)}</span>`)
      .replace('<h2 id="service-title" tabindex="-1"></h2>',
        `<h1 id="service-title" tabindex="-1">${escape(first)} <em>${escape(second)}</em></h1>`)
      .replace('id="service-description" class="service-description"></p>',
        `id="service-description" class="service-description">${escape(service.description)}</p>`);
  }
  return html;
}

export function build(out, preview = false) {
  mkdirSync(out, {recursive: true});
  for (const file of readdirSync(source)) {
    if (/^[\w-]+\.(js|css|png|ico)$/.test(file) || ['art','vendor','share'].includes(file)) {
      cpSync(resolve(source, file), resolve(out, file), {recursive: true});
    }
  }
  for (const [id, page] of Object.entries(pages)) {
    writeFileSync(resolve(out,(page.path.slice(1) || 'index') + '.html'), render(id, preview));
  }
  const urls = Object.values(pages).map(page => `  <url><loc>${origin}${page.path}</loc></url>`);
  writeFileSync(resolve(out,'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>\n`);
  writeFileSync(resolve(out,'robots.txt'), preview ? 'User-agent: *\nDisallow: /\n' :
    `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
  writeFileSync(resolve(out,'404.html'), `<!doctype html><html lang="tr"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex"><title>Sayfa bulunamadı | Miloruna</title>
    <link rel="stylesheet" href="/styles.css"><link rel="icon" href="/favicon.png"></head>
    <body class="plain-mode"><main class="site-guide"><a class="brand" href="/" aria-label="Miloruna ana sayfa"><img src="/mark.png?v=emblem" width="56" height="56" alt=""></a>
    <h1>Bu sayfa artık yayında değil.</h1><p>Web tasarımı, özel yazılım ve otomasyon hizmetlerime aşağıdaki bağlantılardan ulaşabilirsiniz.</p>
    ${nav}${links}</main></body></html>`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = fileURLToPath(new URL('../dist/', import.meta.url));
  rmSync(out, {recursive: true, force: true});
  build(out, process.env.VERCEL_ENV === 'preview');
  console.log(`Miloruna · ${Object.keys(pages).length} sayfa, site haritası, robots.txt ve 404 sayfası hazır.`);
}
