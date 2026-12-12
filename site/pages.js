export const origin = 'https://www.miloruna.com';
export const author = 'Kaan Berkay Bilgen';

export const pages = {
  home: {
    path: '/',
    title: 'Kaan Berkay Bilgen | 360° Yazılım Hizmetleri · Miloruna',
    description: 'Miloruna’da Kaan Berkay Bilgen ile web tasarımı, özel yazılım geliştirme, e-ticaret, API entegrasyonu ve iş süreçleri otomasyonu hizmetlerini keşfedin.',
    image: 'miloruna',
    alt: 'Kaan Berkay Bilgen ve Miloruna’nın 360° yazılım hizmetleri',
  },
  product: {
    path: '/web-tasarim',
    title: 'Web Tasarımı ve Özel Yazılım Geliştirme | Miloruna',
    description: 'Kaan Berkay Bilgen ile kurumsal web siteleri, e-ticaret platformları ve özel web uygulamaları için kullanıcı deneyimi, arayüz ve altyapı geliştirme.',
    image: 'web-tasarim',
    alt: 'Miloruna web tasarımı ve özel yazılım geliştirme hizmetleri',
    service: 'Web tasarımı ve özel yazılım geliştirme',
  },
  growth: {
    path: '/otomasyonlar',
    title: 'İş Süreçleri Otomasyonu ve API Entegrasyonu | Miloruna',
    description: 'Teklif hazırlama, müşteri takibi, stok ve fatura işlemlerini otomatikleştirin. Kaan Berkay Bilgen ile uygulamalarınızı API entegrasyonlarıyla birbirine bağlayın.',
    image: 'otomasyonlar',
    alt: 'Miloruna iş süreçleri otomasyonu ve API entegrasyonu hizmetleri',
    service: 'İş süreçleri otomasyonu ve API entegrasyonu',
  },
};

// The static HTML and transitions inside the site use the same descriptions and URLs.
export function pageInfo(id = 'home') {
  const page = pages[id];
  const { title, description } = page;
  const url = origin + page.path;
  const image = origin + '/share/' + page.image + '.jpg';
  const person = {
    '@type': 'Person', '@id': origin + '/#kaan-berkay-bilgen', name: author,
    url: origin + '/', sameAs: ['https://www.instagram.com/kaannlab/'],
    jobTitle: 'Yazılım geliştirici',
    knowsAbout: ['Web tasarımı', 'Kullanıcı deneyimi', 'Özel yazılım geliştirme', 'E-ticaret', 'İş süreçleri otomasyonu', 'API entegrasyonu'],
  };
  const owner = { '@id': person['@id'] };
  const site = {
    '@type': 'WebSite', '@id': origin + '/#website', name: 'Miloruna', url: origin + '/',
    inLanguage: 'tr-TR', publisher: owner,
  };
  const offers = [pages.product, pages.growth].map(item => ({
    '@type': 'Service', '@id': origin + item.path + '#service',
    name: item.service, serviceType: item.service, url: origin + item.path,
    description: item.description, provider: owner,
  }));
  const entities = page.service ? offers.filter(item => item.url === url) : offers;
  const webPage = {
    '@type': 'WebPage', '@id': url + '#page', name: title, description, url, image,
    inLanguage: 'tr-TR', author: owner, isPartOf: { '@id': site['@id'] },
    mainEntity: entities.map(item => ({ '@id': item['@id'] })),
  };
  return {
    title, url,
    meta: {
      description,
      'og:title': title, 'og:description': description, 'og:url': url,
      'og:image': image, 'og:image:alt': page.alt,
      'twitter:title': title, 'twitter:description': description,
      'twitter:image': image, 'twitter:image:alt': page.alt,
    },
    schema: { '@context': 'https://schema.org', '@graph': [person, site, webPage, ...entities] },
  };
}

export function updatePage(id) {
  const info = pageInfo(id);
  document.title = info.title;
  document.querySelector('link[rel="canonical"]').href = info.url;
  for (const [key, value] of Object.entries(info.meta)) {
    const attribute = key.startsWith('og:') ? 'property' : 'name';
    document.querySelector('meta[' + attribute + '="' + key + '"]').content = value;
  }
  document.querySelector('script[type="application/ld+json"]').textContent = JSON.stringify(info.schema);
}
