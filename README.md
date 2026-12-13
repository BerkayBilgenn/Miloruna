# Miloruna · Kaan Berkay Bilgen

[![Miloruna, 360° yazılım hizmetleri](site/share/miloruna.jpg)](https://www.miloruna.com/)

Müşterilerinizin gördüğü web sitesini tasarlayıp kodluyorum. Ekibinizin her gün elle yaptığı işleri özel yazılımlarla otomatikleştiriyorum.

- [Web tasarımı ve özel yazılım](https://www.miloruna.com/web-tasarim) · Kurumsal siteler, e-ticaret platformları, kullanıcı arayüzleri ve özel web uygulamaları
- [İş süreçleri otomasyonu](https://www.miloruna.com/otomasyonlar) · API entegrasyonları, müşteri takibi, teklif, stok ve fatura işlemleri

[bilgenberkay34@gmail.com](mailto:bilgenberkay34@gmail.com) · [Instagram @kaannlab](https://www.instagram.com/kaannlab/)

[Projelerim](https://www.miloruna.com/projelerim) · [Miloruna’yı nasıl geliştirdim?](https://www.miloruna.com/miloruna-nasil-gelistirildi) · [Hangi işler otomatikleştirilebilir?](https://www.miloruna.com/hangi-isler-otomatiklestirilebilir)

## Yerel önizleme

Node.js 24 ile aşağıdaki komutları çalıştırın. Paket kurulumu gerekmez.

```sh
git clone https://github.com/BerkayBilgenn/Miloruna.git
cd Miloruna
npm test
npm run build
npm start
```

[Önizlemeyi açın](http://127.0.0.1:8769). Aşağı kaydırarak iki hizmetten birini seçin. “Projenizi anlatın” düğmesi merdiven veya su sahnesinden iletişim bağlantılarına geçer. Hareketi azaltma tercihi açıksa bağlantılar doğrudan görünür. Randevu örneği tarayıcı içinde çalışır ve gerçek müşteri kaydı oluşturmaz.

## Kaynaklar ve yayın

- `site/index.html` giriş metnini ve arayüzü, `site/services.js` hizmet açıklamalarını, `site/pages.js` sayfa adreslerini ve arama bilgilerini içerir.
- `scripts/editorial.mjs` portföy, iletişim, hizmet ve rehber metinlerini içerir. `scripts/reader.mjs` ortak menüyü ve dokuz yeni sayfanın HTML yapısını üretir. Bu sayfalar sahne motorunu yüklemez.
- `scripts/build.mjs` 12 statik HTML sayfasını, tarayıcı simgelerini, paylaşım görsellerini, site haritasını ve 404 sayfasını `dist/` altında toplar.
- Vercel ana dalı `npm run build` ile derler. [GitHub Actions](https://github.com/BerkayBilgenn/Miloruna/actions/workflows/ci.yml) testleri ve derlemeyi doğrular. Google Analytics yalnızca Miloruna alan adında yüklenir.

## Görseller ve lisanslar

Sahneler Canvas, WebGL ve [Three.js](site/vendor/THREE-LICENSE) kullanır. Taş yüzeylerde ve gökyüzünde Poly Haven’ın [Worn Rock Natural 01](https://polyhaven.com/a/worn_rock_natural_01), [Cloud Layers](https://polyhaven.com/a/cloud_layers) ve [Qwantani Sunset](https://polyhaven.com/a/qwantani_sunset_puresky) kaynakları kullanıldı.
