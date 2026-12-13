import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { build, render } from '../scripts/build.mjs';
import { pages, origin } from '../site/pages.js';
const temp=mkdtempSync(join(tmpdir(), 'miloruna-'));
after(() => rmSync(temp,{recursive:true,force:true}));
build(temp);
const read = path => readFileSync(join(temp,path),'utf8');

for (const [id,page] of Object.entries(pages)) {
  test('Metadata and crawlable content '+page.path, () => {
    const text=read((page.path.slice(1)||'index')+'.html');
    for (const pattern of [/<title>/g, /<h1\b/g, /rel="canonical"/g, /name="description"/g,
      /name="robots"/g, /property="og:title"/g, /property="og:url"/g, /name="twitter:card"/g]) {
      assert.equal(text.match(pattern)?.length,1,String(pattern));
    }
    assert.ok(text.includes('<title>'+page.title+'</title>'));
    assert.ok(text.includes('rel="canonical" href="'+origin+page.path+'"'));
    assert.ok(text.includes('property="og:url" content="'+origin+page.path+'"'));
    assert.ok(text.includes('property="og:image" content="'+origin+'/share/'+page.image+'.jpg"'));
    assert.match(text,/content="index,follow/);
    assert.match(render(id,true),/content="noindex,nofollow"/);
    assert.doesNotMatch(text,/tarot|\.vercel\.app|localhost|127\.0\.0\.1/i);
    assert.match(text,/Kaan Berkay Bilgen/);
    assert.match(text,/<a class="brand" id="home-link" href="\/" aria-label="Miloruna ana sayfa"><img/);
    if (['home','product','growth'].includes(id)) {
      assert.match(text,/<button id="share"[^>]+aria-haspopup="dialog"/);
      if (page.service) assert.ok(text.includes('<h2 id="detail-title">'+page.label+'</h2>'));
    } else {
      assert.doesNotMatch(text, /src="\/main.js/);
      assert.match(text, /<article>[\s\S]+<section id=/);
      for (const [,fragment] of text.matchAll(/href="#([^"]+)"/g)) assert.ok(text.includes('id="'+fragment+'"'));
    }
    const menu=text.match(/<dialog [^>]*id="site-menu"[\s\S]*?<\/dialog>/)[0];
    assert.equal(menu.match(/aria-current="page"/g)?.length,1);
    assert.ok(menu.includes('href="'+page.path+'" aria-current="page"'));
    for (const {path} of Object.values(pages)) assert.ok(menu.includes('href="'+path+'"'),path);
    assert.match(text,/mailto:bilgenberkay34@gmail\.com/);
    assert.match(text,/instagram\.com\/kaannlab/);
    const data=JSON.parse(text.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
    const graph=data['@graph'];
    const find=type=>graph.find(item=>item['@type']===type);
    const webPage=find(page.type || 'WebPage');
    assert.equal(webPage.url,origin+page.path);
    assert.equal(webPage.author['@id'],find('Person')['@id']);
    if (page.service || page.article) {
      const entity=find(page.service ? 'Service' : 'Article');
      assert.equal(webPage.mainEntity['@id'],entity['@id']);
      assert.equal(entity.name || entity.headline,page.label);
    }
    if (id!=='home') assert.equal(find('BreadcrumbList').itemListElement.at(-1).item,webPage.url);
    assert.ok(text.includes('property="og:type" content="'+(page.article?'article':'website')+'"'));
    assert.ok(text.includes('name="description" content="'+page.description+'"'));
    assert.ok(read('sitemap.xml').includes('<loc>'+origin+page.path+'</loc>'));
    for (const [,path] of text.matchAll(/(?:href|src)="(\/[^"?#]+)(?:[?#][^"]*)?"/g)) {
      if(!Object.values(pages).some(p=>p.path===path)) assert.ok(existsSync(join(temp,path)), path);
    }
    const jpeg=readFileSync(join(temp,'share',page.image+'.jpg'));
    const marker=jpeg.indexOf(Buffer.from([255,192]));
    assert.ok(marker>=0);
    assert.equal(jpeg.readUInt16BE(marker+5),630);
    assert.equal(jpeg.readUInt16BE(marker+7),1200);
  });
}
test('Build publishes only the public site', () => {
  assert.match(read('robots.txt'), /Sitemap: https:\/\/www\.miloruna\.com\/sitemap.xml/);
  assert.match(read('404.html'), /noindex/);
  assert.equal(Object.keys(pages).length,12);
  for (const field of ['title','description','path','image']) {
    assert.equal(new Set(Object.values(pages).map(page=>page[field])).size,12,field);
  }
  assert.equal(read('sitemap.xml').match(/<loc>/g)?.length,12);
  assert.match(read('projelerim.html'),/href="\/otomasyonlar#randevu"/);
  for (const name of ['.env','.git','api','server','tests','scripts','tarot.js']) assert.ok(!existsSync(join(temp,name)));
  for (const name of ['art/valve.glb','art/moon.jpg','art/gallery.jpg','art/entrance.jpg','art/cistern.jpg','vendor/THREE-LICENSE','wet-lens.js','water-surface.js','stair-renderer.js']) assert.ok(existsSync(join(temp,name)));
});

test('Build includes every lazy-loaded or preloaded image', () => {
  const portraits = ['entrance','gallery','cistern','moon','valve'];
  const textures = ['limestone','limestone-normal','limestone-arm','sundown','clouds'];
  for (const name of [...portraits, ...textures.map(texture => texture + '-compact')]) {
    assert.ok(existsSync(join(temp, 'art', name + '.webp')), name);
  }
});
