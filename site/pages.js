export const origin = 'https://www.miloruna.com';
export const author = 'Kaan Berkay Bilgen';

export const pages = {
  home: {
    path: '/', label: 'Ana sayfa', art: 'entrance', image: 'miloruna',
    title: 'Kaan Berkay Bilgen | 360° Yazılım Hizmetleri · Miloruna',
    description: 'Kaan Berkay Bilgen’in web tasarımı, özel yazılım ve otomasyon çalışmaları. Miloruna’nın yapımını inceleyin, randevu otomasyonunu deneyin.',
  },
  product: {
    path: '/web-tasarim', label: 'Kurumsal web tasarımı', art: 'gallery', service: true,
    title: 'Kurumsal Web Tasarımı ve Geliştirme | Miloruna',
    description: 'Kurumsal web sitenizi tasarlayıp kodluyorum. Mobil menüden ürün kataloğuna, teklif formundan yönetim ekranına kadar projenin kapsamını inceleyin.',
  },
  shop: {
    path: '/e-ticaret', label: 'E-ticaret sitesi geliştirme', art: 'gallery', service: true,
    title: 'E-ticaret Sitesi Geliştirme | Miloruna',
    description: 'Ürün seçenekleri, stok, ödeme, kargo ve iade işlemlerini bir arada ele alıyorum. Mağazanızın kapsamını örnek bir sipariş üzerinden belirleyin.',
  },
  software: {
    path: '/ozel-yazilim', label: 'Özel yazılım geliştirme', art: 'entrance', service: true,
    title: 'Özel Yazılım Geliştirme ve Web Uygulamaları | Miloruna',
    description: 'Ekibinizin işleyişine göre müşteri portalları ve yönetim panelleri geliştiriyorum. Bir teklifin ilk kayıttan onaya kadar nasıl izlenebileceğine bakın.',
  },
  growth: {
    path: '/otomasyonlar', label: 'İş süreçleri otomasyonu', art: 'cistern', service: true,
    title: 'İş Süreçleri Otomasyonu ve Randevu Demosu | Miloruna',
    description: 'Elle yapılan kayıt, raporlama ve takip işlerini otomatikleştiriyorum. Bir randevu talebinin müşteri kaydına ve hatırlatmaya dönüşmesini deneyin.',
  },
  ai: {
    path: '/yapay-zeka-entegrasyonlari', label: 'Yapay zekâ entegrasyonları', art: 'moon', service: true,
    title: 'İşletmeler için Yapay Zekâ Entegrasyonları | Miloruna',
    description: 'Gelen e-postaları sınıflandıran, talep bilgilerini çıkaran ve ekibinizin onayına yanıt taslakları sunan yapay zekâ özellikleri geliştiriyorum.',
  },
  api: {
    path: '/api-entegrasyonu', label: 'API entegrasyonu', art: 'cistern', service: true,
    title: 'API Entegrasyonu ve Sistemler Arası Veri Aktarımı | Miloruna',
    description: 'Mağaza, stok ve kargo yazılımlarını API üzerinden bağlıyorum. Ürün kodu eşleştirme, çift kayıt ve kesilen aktarımlar için nasıl önlem aldığımı okuyun.',
  },
  about: {
    path: '/hakkimda', label: 'Hakkımda', art: 'entrance', type: 'ProfilePage',
    title: 'Kaan Berkay Bilgen Hakkında | Miloruna',
    description: 'Ben Kaan Berkay Bilgen. Miloruna’da web arayüzleri tasarlıyor, yazılım geliştiriyor ve işletmelerin günlük işlerini otomatikleştiriyorum.',
  },
  projects: {
    path: '/projelerim', label: 'Projelerim', art: 'gallery', type: 'CollectionPage',
    title: 'Projelerim · Miloruna ve Randevu Otomasyonu Demosu',
    description: 'Etkileşimli Miloruna sitesinin merdiven ve su sahnelerini inceleyin. Randevu demosunda kayıt, yanıt taslağı ve takip adımlarını deneyin.',
  },
  contact: {
    path: '/iletisim', label: 'İletişim', art: 'moon', type: 'ContactPage',
    title: 'İletişim · Kaan Berkay Bilgen | Miloruna',
    description: 'Web sitesi, özel yazılım veya otomasyon projenizi görüşmek için Kaan Berkay Bilgen’e e-posta ya da Instagram üzerinden doğrudan ulaşın.',
  },
  story: {
    path: '/miloruna-nasil-gelistirildi', label: 'Miloruna’yı nasıl geliştirdim?', art: 'entrance', article: true,
    title: 'Miloruna’yı Nasıl Geliştirdim? 3B Web Tasarımı ve Mobil Performans',
    description: 'Merdiven, su ve ay ışığı sahnelerini nasıl kurdum? Miloruna’nın ilk açılışında telefonun yüklediği dosyaları nasıl azalttığımı ölçümlerle anlatıyorum.',
  },
  guide: {
    path: '/hangi-isler-otomatiklestirilebilir', label: 'Hangi işler otomatikleştirilebilir?', art: 'cistern', article: true,
    title: 'İşletmelerde Hangi İşler Otomatikleştirilebilir? | Miloruna',
    description: 'Tekrar eden işleri sıklık, süre ve karar ihtiyacına göre sıralayın. Hesaplama aracıyla aylık iş yükünüzü bulun ve ilk otomasyonunuzu seçin.',
  },
};

for (const page of Object.values(pages)) {
  page.image ??= page.path.slice(1);
  page.alt = page.label === 'Ana sayfa' ? 'Kaan Berkay Bilgen · 360° yazılım hizmetleri' : page.label + ' · Kaan Berkay Bilgen';
}

export function pageInfo(id = 'home') {
  const page = pages[id];
  const { title, description } = page;
  const url = origin + page.path;
  const image = origin + '/share/' + page.image + '.jpg';
  const person = {
    '@type': 'Person', '@id': origin + '/#kaan-berkay-bilgen', name: author,
    url: origin + pages.about.path, sameAs: ['https://www.instagram.com/kaannlab/'],
    jobTitle: 'Yazılım geliştirici', email: 'bilgenberkay34@gmail.com',
    knowsAbout: Object.values(pages).filter(item => item.service).map(item => item.label),
  };
  const owner = { '@id': person['@id'] };
  const site = {
    '@type': 'WebSite', '@id': origin + '/#website', name: 'Miloruna', url: origin + '/',
    inLanguage: 'tr-TR', publisher: owner,
  };
  const webPage = {
    '@type': page.type || 'WebPage', '@id': url + '#page', name: title, description, url, image,
    inLanguage: 'tr-TR', author: owner, isPartOf: { '@id': site['@id'] },
  };
  const graph = [person, site, webPage];
  if (page.service) {
    webPage.mainEntity = { '@id': url + '#service' };
    graph.push({ '@type': 'Service', ...webPage.mainEntity, name: page.label, serviceType: page.label,
      url, description, provider: owner });
  } else if (page.article) {
    webPage.mainEntity = { '@id': url + '#article' };
    graph.push({ '@type': 'Article', ...webPage.mainEntity, headline: page.label, description, image,
      author: owner, publisher: owner, inLanguage: 'tr-TR', mainEntityOfPage: { '@id': webPage['@id'] } });
  } else if (id === 'about') webPage.mainEntity = owner;
  else if (id === 'contact') webPage.about = owner;
  if (id !== 'home') {
    webPage.breadcrumb = { '@id': url + '#breadcrumb' };
    graph.push({ '@type': 'BreadcrumbList', ...webPage.breadcrumb,
      itemListElement: [pages.home, page].map((item, index) => ({
        '@type': 'ListItem', position: index + 1, name: item.label, item: origin + item.path,
      })) });
  }
  return {
    title, url,
    meta: {
      description, 'og:type': page.article ? 'article' : 'website',
      'og:title': title, 'og:description': description, 'og:url': url,
      'og:image': image, 'og:image:alt': page.alt,
      'twitter:title': title, 'twitter:description': description,
      'twitter:image': image, 'twitter:image:alt': page.alt,
    },
    schema: { '@context': 'https://schema.org', '@graph': graph },
  };
}

export function updatePage(id = 'home') {
  const info = pageInfo(id);
  document.title = info.title;
  document.querySelector('link[rel="canonical"]').href = info.url;
  for (const [key, value] of Object.entries(info.meta)) {
    const attribute = key.startsWith('og:') ? 'property' : 'name';
    document.querySelector('meta[' + attribute + '="' + key + '"]').content = value;
  }
  document.querySelector('script[type="application/ld+json"]').textContent = JSON.stringify(info.schema);
  for (const link of document.querySelectorAll('#site-menu a')) {
    if (link.pathname === pages[id].path) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}
