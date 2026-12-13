export const services = {
  product: {
    slug: 'siteler',
    title: 'Siteler',
    headline: ['Kurumsal', 'web tasarımı'],
    description:
      'Ziyaretçilerinizin ürünleri karşılaştırabildiği, teknik belgelere ulaşabildiği ve doğrudan teklif isteyebildiği web siteleri tasarlayıp geliştiriyorum.',
    contact: 'Web sitenizin hedeflerini, ihtiyaç duyduğunuz özellikleri ve planladığınız yayın tarihini paylaşabilirsiniz.',
    returnLabel: 'Merdivene dön',
    captions: [
      'Arayüz tasarımı',
      'Kullanılabilirlik testleri',
      'Yayına geçiş',
    ],
  },
  growth: {
    slug: 'otomasyonlar',
    title: 'Otomasyonlar',
    headline: ['İş süreçleri', 'otomasyonu'],
    description:
      'Kullandığınız uygulamaları API üzerinden birbirine bağlıyorum. Teklif hazırlamadan stok takibine, faturalamadan raporlamaya kadar manuel işlerinizi otomatikleştiriyorum.',
    contact: 'Hangi işi otomatikleştirmek istiyorsunuz? Bugün nasıl yaptığınızı ve kullandığınız uygulamaları paylaşabilirsiniz.',
    returnLabel: 'Otomasyonlara dön',
    steps: [
      ['Yeni randevu talebi', 'Deniz yarın saat 13.00 için randevu istedi. Bilgileri müşteri listesine eklendi.'],
      ['E-posta taslağı hazır', '“Merhaba Deniz, yarın saat 13.00 için talebinizi aldık. Uygunluk durumunu gün içinde bildireceğiz.”'],
      ['Hatırlatma eklendi', 'Takvime bugün saat 17.00 için “Deniz’in randevu talebini yanıtla” görevi eklendi.'],
    ],
  },
};

// Also rendered in the initial HTML for direct visits.
export const details = {
  product: `<h2 id="detail-title">Kurumsal web tasarımı</h2>
    <p>Bir satın alma sorumlusu sitenize ürün koduyla geldiğinde teknik çizimi bulabilmeli. Teklif istediğinde de az önce incelediği modelin adını yeniden yazmak zorunda kalmamalı. Sayfa düzenini ve formları bu tür ziyaretler üzerinden tasarlıyorum.</p>
    <h3>Hangi sayfalar gerekli?</h3>
    <p>Satış ekibinize en sık gelen soruları topluyoruz. Bir ürünün ölçü tablosunu, uygulama örneklerini ve teslim koşullarını nerede göstereceğimizi belirliyoruz. Önce tek bir ürün veya hizmet sayfasını telefonda deneyip ardından diğer içeriklere geçiyoruz.</p>
    <h3>Mevcut site yenilenecekse</h3>
    <p>Eski sayfaların adreslerini ve içeriğini çıkarıyorum. Geçerli adresleri koruyor, taşınan sayfaları ilgili yeni adrese yönlendiriyorum. Yayından önce menüleri, formun doğru kişiye ulaşmasını ve mobil görünümü kontrol ediyorum.</p>
    <h3>İçerikleri kim güncelleyecek?</h3>
    <p>Ürünleri veya duyuruları kendiniz değiştirecekseniz yönetim ekranını buna göre hazırlıyorum. Teslim sırasında ekibinizle bir sayfayı birlikte güncelliyoruz. Online ödeme için <a href="/e-ticaret">e-ticaret</a>, bayi girişi ve özel fiyatlar için <a href="/ozel-yazilim">özel yazılım</a> kapsamını da inceleyebilirsiniz.</p>
    <p><a href="/iletisim">Web projenizi anlatın →</a></p>`,
  growth: `<h2 id="detail-title">İş süreçleri otomasyonu</h2>
    <p>Teklif hazırlama, stok takibi, faturalama ve raporlama gibi işleri mevcut programlarınıza bağlayarak otomatikleştiriyorum. Önce ekipten birinin son tamamladığı işlemi baştan sona izliyoruz.</p>
    <h3>Her pazartesi hazırlanan satış raporu</h3>
    <p>Haftalık rapor için üç tablodan satışlar toplanıyor, iadeler düşülüyor ve sonuçlar şubelere gönderiliyor. Otomasyon aynı verileri belirlenen saatte alabilir. Bir şubenin dosyası gelmediyse o şubeyi sıfır satışla göstermek yerine eksik dosyayı sorumluya bildirir.</p>
    <h3>Programların değişmesi gerekiyor mu?</h3>
    <p>Önce <a href="/api-entegrasyonu">API bağlantısı</a> veya dosya aktarımı seçeneklerine bakıyorum. Onay gerektiren adımları, hangi durumda işlemin duracağını ve hata kaydını kimin göreceğini birlikte belirliyoruz.</p>
    <h3>İlk sürümü nasıl deneriz?</h3>
    <p>Geçmiş bir haftanın verileriyle raporu tekrar oluşturup ekibin hazırladığı sonuçla karşılaştırıyoruz. Aradaki farkları bulduktan sonra gönderimi açıyoruz. Teslimde işlem geçmişini nerede göreceğinizi ve eksik kayıtları nasıl yeniden işleteceğinizi gösteriyorum.</p>
    <p><a href="/hangi-isler-otomatiklestirilebilir">Aylık iş yükünüzü hesaplayın</a> veya <a href="/iletisim">sürecinizi anlatın</a>.</p>`,
};
