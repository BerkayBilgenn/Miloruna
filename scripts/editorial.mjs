// The long-form copy is only used at build time. Keep it out of the scene bundle.
const demo = '<a href="/otomasyonlar#randevu">Randevu örneğini çalıştır</a>';
const email = 'bilgenberkay34@gmail.com';
export const channels = `<div class="channels">
  <a href="mailto:${email}"><span>E-posta</span>${email}</a>
  <a href="https://www.instagram.com/kaannlab/" target="_blank" rel="noopener noreferrer"><span>Instagram</span>@kaannlab</a>
</div>`;

export const reading = {
  about: {
    heading: ['Kaan Berkay', 'Bilgen'],
    intro: 'Miloruna, web tasarımı ve yazılım işlerimi bir araya getirdiğim yer. Bir müşterinin teklif isterken gördüğü ekranı da o teklifin ekibinize nasıl ulaşacağını da ben tasarlıyorum.',
    sections: [
      ['baslangic', 'Bir projeye nasıl başlıyorum?', `<p>İlk görüşmede genellikle son aldığınız işi anlatmanızı istiyorum. Müşteri sizi nereden buldu? İlk mesajında ne sordu? Ona cevap verebilmek için hangi dosyayı açtınız, kime danıştınız?</p>
      <p>Bir üretici için bu konuşma bazen ürün sayfasında ölçü çizimlerinin eksik olduğunu gösteriyor. Bazen de çizimler yerinde, fakat satış ekibi her fiyat sorusunda depodan stok bilgisi bekliyor. Bu iki durumda yapacağım iş birbirinden çok farklı.</p>`],
      ['tasarim', 'Tasarım kararlarım', `<p>Bu sitede bir kapının açılışına ve suyun altında geçen birkaç saniyeye özellikle zaman ayırdım. Bir işletmenin her sabah kullandığı sipariş ekranında ise ilk baktığım şey, dün bıraktığı kaydı bugün kaç adımda bulabildiği.</p>
      <p>İkisini de tasarlarken önce çalışan bir örnek gösteriyorum. Bu örneği kendi telefonunuzda deneyip “Şu bilgiyi burada görmem gerekiyor” diyebilmeniz, sayfa listesi üzerinden konuşmaktan çok daha verimli.</p>`],
      ['birlikte', 'Birlikte çalışırken', `<p>Arayüzü, veri yapısını ve kullandığınız araçlarla bağlantıları aynı proje içinde ele alıyorum. İlk sürümde hangi işlemin baştan sona çalışacağını birlikte belirliyoruz. Sonraki kararları o sürümü kullanan kişilerin geri bildirimlerine göre veriyoruz.</p>
      <p>Çalışma biçimimi görmek isterseniz <a href="/projelerim">Miloruna’yı ve randevu demosunu</a> inceleyebilirsiniz.</p>`],
    ],
    related: ['story', 'software'],
  },
  projects: {
    heading: ['Projelerim', ''],
    intro: 'Miloruna’da ziyaretçinin hareketlerine tepki veren iki sahne tasarladım. Randevu demosunda ise bir formu gönderdikten sonra işin ekibe nasıl ulaştığını gösteriyorum.',
    sections: [
      ['miloruna', 'Miloruna', `<p>Web tasarımı ve otomasyon çalışmalarımı aynı sitede anlatmak istedim. Ziyaretçi girişteki kâğıdı kaydırarak açıyor. Bir tarafta basamakları çıktıkça kapısı açılan bir yapı, diğer tarafta yukarı doğru akan bir su sütunu var.</p>
      <figure><img src="/art/miloruna-secim.webp" width="1200" height="740" alt="Miloruna’da web siteleri ile otomasyonları ayıran, ortası dikişli iki sahne" loading="lazy"><figcaption>Hizmet seçimi · Masaüstü görünümü</figcaption></figure>
      <p>Buradaki işim sahneleri birbirine bağlamak, kamera hareketini programlamak ve telefonlarda ilk açılışı hafifletmekti. İlk sürümde telefon, merdivene hiç girmeseniz bile taş dokularını indiriyordu. Şimdi bu dosyaları ilgili sahne açılınca yüklüyorum.</p>
      <p><a href="/">Miloruna’yı gez</a> · <a href="/miloruna-nasil-gelistirildi">Tasarım kararlarını ve ölçümleri oku</a></p>`],
      ['randevu', 'Randevu otomasyonu demosu', `<p>Deniz, yarın saat 13.00 için randevu istiyor. Demo, talebi müşteri listesine kaydediyor, Deniz’e bir yanıt taslağı hazırlıyor ve takvimi kontrol edecek kişiye hatırlatma bırakıyor.</p>
      <figure><img src="/art/randevu-demo.webp" width="1200" height="740" alt="Örnek randevu talebinden oluşturulan yanıt taslağı ve vana animasyonu" loading="lazy"><figcaption>Randevu örneği · Yanıt taslağı</figcaption></figure>
      <p>Takvim henüz kontrol edilmediği için taslakta randevu sözü verilmiyor. Her adımı seçip o anda hangi bilginin hazır olduğunu görebilirsiniz. Örnek veriler tarayıcınızda çalışır. Gerçek bir randevu oluşmaz ve e-posta gönderilmez.</p>
      <p>${demo}</p>`],
    ],
    related: ['about', 'guide'],
  },
  contact: {
    heading: ['Bana', 'ulaşın'],
    intro: 'Ben Kaan Berkay Bilgen. Yeni bir proje için ya da mevcut sitenizde çözemediğiniz bir konuyu konuşmak için bana doğrudan yazabilirsiniz.',
    heroExtra: channels,
    sections: [
      ['site', 'Web sitesi için', `<p>Varsa sitenizin adresini ve ziyaretçinin hangi adımda zorlandığını yazın. İlk kez bir site kuracaksanız işinizi anlatan kısa bir mesaj ve sitenizden beklediğiniz bir sonuç yeterli.</p>
      <blockquote>“Özel ölçü mobilya üretiyoruz. Müşterilerimiz beğendikleri modeli seçip oda ölçülerini ve bir fotoğrafı bize gönderebilsin.”</blockquote>
      <p><a href="mailto:${email}?subject=Web%20sitesi%20projesi">Web sitesi için e-posta yaz</a></p>`],
      ['surec', 'Yazılım ve otomasyon için', `<p>İşin nerede başladığını, hangi uygulamalardan geçtiğini ve en çok vakit alan adımı anlatın. Şu kadar ayrıntı yeterli.</p>
      <blockquote>“Bayi siparişleri e-postayla geliyor. Her sabah ürün kodlarını tek tek stok programına giriyoruz. Aynı sipariş bazen iki kez açılıyor.”</blockquote>
      <p>Kullandığınız programların adlarını ekleyebilirsiniz. İlk görüşme için müşteri verisi veya hesap şifresi paylaşmanız gerekmez.</p>
      <p><a href="mailto:${email}?subject=Yaz%C4%B1l%C4%B1m%20ve%20otomasyon">Otomasyon için e-posta yaz</a></p>`],
    ],
    related: ['projects', 'about'],
  },
  shop: {
    heading: ['E-ticaret sitesi', 'geliştirme'],
    intro: 'Ürün sayfasından ödeme ekranına, depodaki stoktan iade kaydına kadar mağazanızın satış sürecini tasarlıyor ve kodluyorum.',
    sections: [
      ['urun', 'Aynı gömlek, altı ayrı stok kaydı', `<p>İki renkte ve üç bedende satılan bir gömleğin tek bir ürün sayfası olabilir. Depoda ise altı ayrı seçenek izlenir. Müşteri laciverti seçtiğinde hangi bedenlerin kaldığını o anda görmeli. Sepete eklediği ürünün kodu depoya kadar aynı kalmalı.</p>
      <p>Bu yüzden işe kataloğunuzdaki en çok seçeneği olan ürünle başlıyorum. Fotoğrafın ne zaman değişeceğini, hangi seçeneklerin fiyatı etkilediğini ve stokta olmayan bir bedenin nasıl gösterileceğini o ürün üzerinden tasarlıyorum.</p>`],
      ['siparis', 'Ödemeden teslimata', `<p>Ödeme başarılı oldu ama müşteri mağazaya dönmeden sekmeyi kapattı. Siparişin durumu bu durumda da belli olmalı. Ödeme sağlayıcısından gelen sonucu sipariş kaydıyla eşleştiriyor, tekrarlanan bildirimin ikinci bir sipariş açmasını önlüyorum.</p>
      <p>Kargo etiketinin hangi aşamada çıkacağını ve takip numarasının müşteriye nasıl ulaşacağını belirliyoruz. İadede ise depoya dönen ürünün yeniden satılabilir olduğuna kimin karar vereceğini konuşuyoruz.</p>`],
      ['altyapi', 'Hazır mağaza mı, özel geliştirme mi?', `<p>Ürün seçenekleri, indirimler ve kargo kuralları kullandığınız altyapıya uyuyorsa mevcut mağazayı düzenlemek yeterli olabilir. Bayi bazında fiyat, ölçüye göre hesaplama veya birden çok depodan sevkiyat varsa önce bu kuralları örnek siparişlerle sınarım.</p>
      <p>Stok bilgisini başka bir programda tutuyorsanız <a href="/api-entegrasyonu">iki sistemin nasıl haberleşeceği</a> de bu seçimi etkiler.</p>`],
      ['kapsam', 'Teklif için hangi bilgiler gerekli?', `<p>Yaklaşık ürün ve seçenek sayısını, mevcut mağazanızı, ödeme ve kargo sağlayıcılarınızı paylaşın. Eski siparişleri ve müşteri hesaplarını taşıyacak mıyız? Teslim süresini ve maliyeti en çok etkileyen işlerden biri bu verilerin yeni yapıya uyarlanması.</p>
      <p>Yayına geçmeden önce birlikte deneme siparişi veriyor, başarısız ödemeyi ve kısmi iadeyi kontrol ediyoruz. Teslimde ekibinizin ürün ekleme, sipariş hazırlama ve iade işlemlerini uygulayabileceği bir yönetim ekranı ve kullanım notları hazırlıyorum.</p>`],
    ],
    related: ['api', 'product'],
  },
  software: {
    heading: ['Özel yazılım', 'geliştirme'],
    intro: 'Müşteri portalları, bayi ekranları ve şirket içi yönetim panelleri geliştiriyorum. İşin hangi aşamada olduğunu ve sıradaki kararı kimin vereceğini tek kayıtta topluyorum.',
    sections: [
      ['teklif', 'Hangi teklif onaylandı?', `<p>Bir müşteri pazartesi üç ürün için fiyat istiyor. Salı miktarı değiştiriyor, çarşamba satış ekibi indirim yapıyor. Perşembe “uygundur” yanıtı geldiğinde ekibin bilmesi gereken ilk şey, müşterinin hangi sürümü gördüğü.</p>
      <p>Böyle bir teklif ekranında her değişikliğe sürüm numarası veririm. Gönderilen fiyatı, indirim onayını ve müşterinin yanıtını aynı sürüme bağlarım. Depo sevkiyat için kaydı açtığında karşısına onaylanan miktar çıkar.</p>`],
      ['yetki', 'Kim neyi görebilir?', `<p>Bir bayi kendi siparişlerini ve fiyatlarını görür. Satış temsilcisi sorumlu olduğu bayilerin tekliflerini düzenler. Belirli bir tutarın üzerindeki indirimi ise yönetici onaylar. Bu kuralları önce örnek kayıtlarla yazıp sonra farklı kullanıcı hesaplarıyla denerim.</p>
      <p>Bu sırada iki kişi aynı kaydı değiştirirse ne olacağını da belirleriz. Eski bir ekranı açık bırakan kişinin daha yeni bir fiyatı yanlışlıkla silmesini önlemek gerekir.</p>`],
      ['secim', 'Mevcut araçlarla devam edebilir miyiz?', `<p>Sorun iki program arasında aynı bilgiyi tekrar yazmaksa <a href="/api-entegrasyonu">bir entegrasyon</a> yeterli olabilir. Birden çok kişi aynı dosyada sırayla işlem yapıyor, onay alıyor ve değişiklik geçmişine ihtiyaç duyuyorsa ortak bir uygulama daha uygun olabilir.</p>`],
      ['teslim', 'İlk sürümün sınırı', `<p>Teklif örneğinde ilk teslimi kayıt açma, fiyatlandırma, onay ve müşteriye gönderme adımlarıyla sınırlandırabiliriz. Bir yıllık raporlar ve eski dosyaların taşınması ayrı işlerdir. Teklifte bu ayrımı, kullanıcı rollerini ve bağlanılacak sistemleri açıkça yazarım.</p>
      <p>Görüşmeye sık kullandığınız bir tabloyu, içindeki gerçek verileri örneklerle değiştirerek getirebilirsiniz. Hangi sütunun kim tarafından doldurulduğunu bilmek iyi bir başlangıç.</p>`],
    ],
    related: ['growth', 'api'],
  },
  api: {
    heading: ['API', 'entegrasyonu'],
    intro: 'Mağazanızın, stok programınızın ve kargo sisteminizin birbiriyle veri alışverişi yapmasını sağlıyorum. Önce hangi bilginin nerede güncel tutulduğunu belirliyoruz.',
    sections: [
      ['esleme', 'İki program, tek ürün', `<p>Mağazada “Keten gömlek / Lacivert / M” diye gördüğünüz ürünün stok kodu depoda KG-024 olabilir. Başlık sezon değişince yenilenir. İki kaydı ürün adı yerine kalıcı bir kodla eşleştirmek bu yüzden önemli.</p>
      <p>Bir API, uygulamaların hangi bilgileri birbirinden nasıl alabileceğini tanımlar. İşe, her sistemin sunduğu işlemleri kontrol ederek başlarım. Örneğin bir uygulama siparişi okumaya izin verirken iptal işlemini yalnızca kendi ekranında sunabilir.</p>`],
      ['akis', 'Sipariş kaydının izlediği yol', `<dl>
        <dt>Mağaza</dt><dd>Ödeme onaylandığında sipariş numarası, ürün kodu ve miktar aktarılır.</dd>
        <dt>Depo</dt><dd>Ürün kodu eşleşirse stok ayrılır. Tanımsız bir kod gelirse sipariş incelenecekler listesine düşer.</dd>
        <dt>Kargo</dt><dd>Paket hazır olduğunda etiket oluşturulur. Takip numarası aynı siparişe geri yazılır.</dd>
      </dl><p>Bu akışta siparişin kaynağı mağaza, stok bilgisinin kaynağı depodur. Birbirlerinin yaptığı değişikliği sürekli geri yazmalarını bu ayrımla önlerim.</p>`],
      ['kesinti', 'Kargo sistemi yanıt vermediğinde', `<p>Etiket oluşturulmuş ama yanıt yolda kaybolmuş olabilir. İkinci bir etiket istemeden önce ilk işlemin sonucunu sipariş numarasıyla sorgularım. Sağlayıcı buna izin vermiyorsa belirsiz kaydı ekibin kontrolüne ayırırım.</p>
      <p>Yayına çıkmadan önce aynı bildirimi iki kez gönderir, bağlantıyı keser ve eksik ürün koduyla denerim. Ekibin ekranda hangi kaydın neden beklediğini görebilmesi de teslimin bir parçası.</p>`],
      ['hazirlik', 'İlk görüşmeye hazırlık', `<p>Uygulamaların adları, varsa teknik doküman bağlantıları ve aktarılacak örnek bir kayıt yeterli. Verinin anında mı, gün sonunda mı gerekli olduğu ve eski kayıtların taşınıp taşınmayacağı teklifin kapsamını değiştirir.</p>`],
    ],
    related: ['shop', 'growth'],
  },
  ai: {
    heading: ['Yapay zekâ', 'entegrasyonları'],
    intro: 'Gelen mesajları sınıflandıran, belgelerden bilgi çıkaran ve ekibiniz için yanıt taslağı hazırlayan özellikleri mevcut yazılımınıza ekliyorum.',
    sections: [
      ['mesaj', 'Bir e-postadan ne çıkarılabilir?', `<blockquote>“Geçen ay aldığımız sandalyeden 12 tane daha istiyoruz. Bu kez İzmir’e gidecek. Cumaya yetişir mi?”</blockquote>
      <p>Mesajda adet ve teslimat şehri açık. Sandalyenin modeli yazmıyor. Böyle bir uygulamada modelin görevi miktarı, şehri ve teslimat sorusunu ayırmak. Hangi sandalyenin istendiğini bulmak için müşterinin sipariş geçmişine bakmak gerekir.</p>
      <p>Geçen ay iki farklı model alındıysa ekran iki seçeneği de gösterir. Taslak, müşteriden model bilgisini ister. Stok ve sevkiyat tarihi doğrulanana kadar teslim sözü verilmez.</p>`],
      ['onay', 'Hangi karar ekipte kalır?', `<p>Mesajları ilgili departmana ayırmakla müşteriye fiyat göndermek farklı riskler taşır. İlk sürümde fiyat, iade ve teslim tarihi gibi konularda hazırlanan yanıtı, dayandığı kayıtla birlikte ekibinizin onayına sunarım.</p>
      <p>Hangi alanların uygulamadan çıkabileceğini baştan belirliyoruz. Örneğin yalnızca konu sınıflandırması yapılacaksa telefon numarası ve teslimat adresini modele göndermeye ihtiyaç olmayabilir.</p>`],
      ['deneme', 'İşe yaradığını nasıl ölçeriz?', `<p>Başlangıç için kişisel bilgileri temizlenmiş mesajlardan küçük bir deneme kümesi seçeriz. İçine yazım hatalarını, eksik sipariş numaralarını ve aynı anda iki şey isteyen müşterileri de katarız.</p>
      <p>Her örnekte doğru yönlendirmeyi, atlanan bilgiyi ve taslağı düzeltmek için harcanan süreyi ayrı ayrı izlerim. Yanlış bir teslim tarihi, yanlış bir selamlamadan çok daha ciddi bir sonuçtur. Testte bu hataları ayrı sayarız.</p>`],
      ['maliyet', 'Maliyeti hangi işler belirler?', `<p>Aylık mesaj sayısı, belge uzunluğu, bağlanılacak uygulamalar ve inceleme ekranı ihtiyacı hem geliştirme hem kullanım maliyetini etkiler. Bilgi her seferinde aynı alanda geliyorsa önce <a href="/otomasyonlar">sabit bir kuralla otomasyonu</a> değerlendiririm.</p>`],
    ],
    related: ['api', 'guide'],
  },
  story: {
    heading: ['Miloruna’yı nasıl', 'geliştirdim?'],
    intro: 'Miloruna’yı telefonumda açtığımda ilk sorun merdivendeydi. Daha ilk basamağı görmeden tarayıcı taşın yüzeyindeki pürüzlere kadar her şeyi yüklüyordu.',
    sections: [
      ['iki-yol', 'İki hizmet, iki ayrı yol', `<p>Bir web sitesinde ziyaretçi ekranı görür. Bir otomasyonda asıl iş, o ekranı kapattıktan sonra da devam eder. Miloruna’nın girişinde bu iki tarafı aynı kâğıdın ortasından geçen bir dikişle ayırdım.</p>
      <p>İlk denemede ortadaki parçayı tutup çekmek gerekiyordu. Telefonda bunun için parmağınızı tam doğru yere koymanız zordu. Şimdi aşağı kaydırınca kâğıt açılıyor. Dikişi sürükleyebilir ya da doğrudan istediğiniz resme dokunabilirsiniz.</p>`],
      ['kamera', 'Kamera kapıdan nasıl geçiyor?', `<p><a href="/web-tasarim">Web tasarımı sahnesinde</a> basamakları ve kapıyı Three.js ile üç boyutlu bir alana yerleştirdim. Kameranın izlediği yol basamaklarla birlikte kıvrılıyor. Yaklaştıkça öndeki sütunlar kadrajdan çıkıyor, uzaktaki kapı görüş alanını dolduruyor. Kanatlar açılırken kamerayı yavaşlatıyorum.</p>
      <p><a href="/otomasyonlar">Otomasyonlarda</a> aynı yolculuk suyun içinde geçiyor. Su yüzeyindeki kırılmayla ekranda kalan damlaları ayrı ayrı çizdim. Böylece ay ışığı göründüğünde görüntü duruluyor ama damlalar bir süre daha aşağı süzülüyor.</p>
      <p>Her iki yolu da “Projenizi anlatın” düğmesiyle deneyebilirsiniz. Cihazınızda hareketi azaltma ayarı açıksa doğrudan iletişim sahnesine geçersiniz.</p>`],
      ['dosyalar', 'Taşın dokusu kaç kilobayt?', `<p>Önce dosyaların ne zaman yüklendiğini değiştirdim. Otomasyonla ilgilenen birinin merdiven için beklemesi gerekmiyor. Sonra merdivenin taş yüzeyi ve gökyüzü için kullanılan beş görselin küçük ekranlara uygun WebP sürümlerini hazırladım.</p>
      <table><caption>Merdiven sahnesindeki beş görselin toplam boyutu</caption><tbody>
        <tr><th scope="row">Orijinal JPEG dosyaları</th><td>3.105 KiB</td></tr>
        <tr><th scope="row">Mobil WebP dosyaları</th><td>288 KiB</td></tr>
      </tbody></table>
      <p>Bu karşılaştırmada yalnızca üç taş dokusunun, bulutların ve gün batımı görselinin dosya boyutlarını topladım. Açılış süresini ayrıca ölçmek gerekiyor. Telefonun her karede kaç piksel çizdiği de kaydırırken hissedilen akıcılığı etkiliyor.</p>`],
      ['kisayol', 'Sahneyi atlamak isteyenler', `<p>Bu tasarımı her projede kullanmam. İkinci kez gelen biri yalnızca e-posta adresimi arıyor olabilir. Bu yüzden “Bana ulaş” düğmesi bütün sahnelerde aynı yerde duruyor. Menüden de <a href="/iletisim">iletişim sayfasına</a> doğrudan gidilebiliyor.</p>`],
    ],
    related: ['projects', 'product'],
  },
  guide: {
    heading: ['Hangi işler', 'otomatikleştirilebilir?'],
    intro: 'Bir sipariş numarasını iki programa da yazıyorsanız ilk adayınız belli. Formdan müşteri kaydı açmak ve yanıt bekleyen teklifleri listelemek de kuralları net, tekrarlanan işler.',
    sections: [
      ['secim', 'Son on kayda bakın', `<p>Son on siparişi açın. Her birinde neyi kopyaladınız, hangi bilgiye bakarak karar verdiniz, nerede birini aramanız gerekti? “Siparişi işliyoruz” cümlesini bu küçük adımlara ayırın.</p>
      <p>Örneğin sekiz siparişte ürün kodu depodaki kayıtla birebir eşleşiyor, ikisinde müşteri kod yerine fotoğraf göndermiş. İlk sekizinin stok bilgisi otomatik alınabilir. Diğer ikisi ürün seçmesi için satış ekibine gider. Artık ilk denemenin sınırları belli.</p>`],
      ['sure', 'Ayda kaç saat harcıyorsunuz?', `<p>Bir kaydı açtığınız andan işiniz bittiği ana kadar geçen süreyi ölçün. Birkaç farklı kaydın ortalamasını alın. Başkasından cevap beklerken geçen zamanı hesaba katmayın.</p>
      <fieldset class="estimate"><legend>Aylık iş yükü</legend>
        <label>Aylık işlem sayısı<input id="count" type="number" inputmode="numeric" min="1" max="1000000" required value="120"></label>
        <label>İşlem başına dakika<input id="minutes" type="number" inputmode="decimal" min="0.1" max="1440" step="0.1" required value="4"></label>
        <output for="count minutes">Ayda 8 saat</output>
      </fieldset>
      <p>120 işlem × 4 dakika, ayda 8 saat eder. Bu, bugün harcadığınız toplam süre. Otomasyondan sonra hâlâ kontrol edeceğiniz kayıtlar ve hataları düzeltmek için ayıracağınız süre gerçek kazancı belirler.</p>`],
      ['karar', 'Hangi adım kimin elinde kalmalı?', `<p><strong>Randevu talebi.</strong> Form geldiğinde müşteri kaydı açılır ve yanıt taslağı hazırlanır. Takvimi birden fazla kişi kullanıyorsa saati ekipten biri teyit eder. ${demo}.</p>
      <p><strong>Sipariş takibi.</strong> Kargo numarası geldiğinde sipariş güncellenir. Aynı numara ikinci kez geldiğinde müşteriye yeniden mesaj gitmemeli. Burada <a href="/api-entegrasyonu">sistemler arasındaki eşleştirme</a> önem kazanır.</p>
      <p><strong>Müşteri mesajları.</strong> Bir e-postada hem iade hem yeni sipariş varsa iki istek ayrı ayrı işaretlenebilir. <a href="/yapay-zeka-entegrasyonlari">Yapay zekâ</a> bunları ayırmaya yardımcı olabilir. İade kararı yetkili kişide kalır.</p>`],
      ['deneme', 'İlk denemeyi nasıl değerlendirirsiniz?', `<p>Önce geçmiş kayıtlardan bir grup seçin. Eksik bir formu, iki kere gelen siparişi ve sonradan iptal edilen işlemi de ekleyin. Gerçek mesaj göndermeden sistemin ürettiği sonuçları ekibin verdiği kararlarla karşılaştırın.</p>
      <p>Kaç kayıt doğru tamamlandı? Kaçını birinin düzeltmesi gerekti? En önemlisi, yanlış giden bir işlem ekibin önüne düştü mü? İlk sürümün kapsamını bu üç cevaba göre belirleyin.</p>`],
    ],
    related: ['growth', 'software'],
  },
};
