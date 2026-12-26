# Proje Durumu

Son güncelleme: 2026-12-25 (Aşama 3 modülleri tamamlandı)

## Altyapı
- Supabase `personal-os`: 30 tablo, RLS açık (4 migration). RLS davranış testi yalnızca `tasks`/`subtasks` için yapıldı ve geçti.
- GitHub deposu bağlı, Netlify projesi `personal-os-app-8ee8` (https://personal-os-app-8ee8.netlify.app). Netlify ziyaretçi koruması kapatıldı.
- Aşama 1 kodu Netlify'da derlendi ve yayında (derleme betiği `tsc` tür denetimini de içerir; deploy "ready").
- AI (Gemini) bilinçli olarak en sona bırakıldı.

## Aşama 1 (kabuk + kimlik doğrulama)
Derleme geçti. Canlıda giriş/kayıt/şifre sıfırlama akışı henüz doğrulanmadı (kullanıcı denemesi gerekir). Supabase Auth URL ayarları kullanıcı tarafından yapıldı.

## Aşama 2 – alt aşama 2.1: Görevler (Netlify derlemesi başarılı; canlıda elle denenmedi)
Not: Netlify'ın ilk denemesi GitHub'dan kod indirirken ağ zaman aşımıyla başarısız oldu (kod hatası değil), yeniden denenince derleme geçti.
Yapılan: görev ekleme/düzenleme/silme (silmeden önce onay), tamamlama, alt görevler, öncelik, kategori, etiketler, başlangıç/son tarih, tekrar (günlük/haftalık/aylık; tamamlanınca sonraki görev oluşur), arama, kategori/öncelik filtresi, sıralama, görünümler (Açık, Bugün, Geciken, Yaklaşan, Tamamlanan, Tümü).
Doğrulama: saf mantık (tarih hesapları, filtreler, sıralama, tekrar, form doğrulama) Node ile test edildi, geçti. Arayüz bileşenleri ve Supabase işlemleri henüz çalıştırılmadı.
Bilinen eksikler: tekrarlayan görevin alt görevleri sonraki kopyaya taşınmıyor; takvim entegrasyonu 2.2'de; testler otomatik test paketine (Vitest) henüz eklenmedi.

## Aşama 2 – alt aşama 2.2: Takvim (Netlify derlemesi başarılı, kullanıcı çalıştığını bildirdi; ayrıntılı elle test yapılmadı)
Yapılan: ay / hafta / gün görünümleri, etkinlik ekleme-düzenleme-silme (silmeden önce onay), tüm gün ve çok günlü etkinlikler, günlük/haftalık/aylık tekrar (duvar saati ve yaz saati geçişi korunur), saatli etkinlikler arası çakışma tespiti (kayıtta uyarı + gün listesinde "Çakışma" etiketi), vadesi olan görevlerin takvimde görünmesi, profil saat dilimine göre gösterim.
Doğrulama: saf mantık Node ile test edildi, geçti (saat dilimi dönüşümü, DST, tekrar açılımı, ay sonu kırpma, çok günlü etkinlik, çakışma, form doğrulama). Arayüz ve Supabase işlemleri çalıştırılmadı.
Bilinen eksikler: tekrarlayan etkinlikte tek bir tekrarı düzenleme/silme yok (tüm seri etkilenir); saat ızgaralı gün görünümü yok (liste biçiminde); hatırlatıcılar yok (Aşama 4, bildirim sistemi); sürükle-bırak yok.

## Aşama 2 – alt aşama 2.3: Alışkanlıklar (Netlify derlemesi başarılı, kullanıcı çalıştığını bildirdi)
Yapılan: alışkanlık ekleme/düzenleme, günlük / belirli günler / haftalık hedef (haftada N kez), bugünün listesi, son 7 gün şeridiyle işaretleme (geçmiş günler dahil, gelecek günler kapalı), aylık takvim (işaretleme), seri (mevcut ve en iyi), son 30 gün / son 4 hafta tamamlanma yüzdesi (veri yoksa "—"), son 7 günde eksik günler, son 8 hafta ilerleme grafiği (SVG), kategori, arşivleme (geçmiş korunur), kalıcı silme (kayıt sayısı gösterilerek onay).
Doğrulama: seri, en iyi seri, yüzde, eksik gün, haftalık seri, gün durumu ve form doğrulama mantığı Node ile test edildi, geçti. Arayüz ve Supabase işlemleri çalıştırılmadı.
Bilinen eksikler / kararlar: sıklık değiştirilirse geçmiş günler yeni sıklığa göre yeniden hesaplanır (kayıtlar silinmez); haftalık hedefte tam haftalar sayılır (başlangıç haftası dahil); hatırlatıcılar yok (Aşama 4; veritabanında `reminder_time` alanı hazır ama arayüzde gösterilmiyor çünkü henüz çalışmıyor); alt görevler listesi Supabase'in 1000 satır sınırına takılabilir (bkz. TODO).

## Aşama 3 – alt aşama 3.1a: Eğitim – dersler/konular ve çalışma takibi (kod yazıldı, henüz derlenmedi/canlıda denenmedi)
Veritabanı (Supabase'e uygulandı, test edildi): migration 005 (supabase/migrations/005_education_helpers.sql): konunun "son çalışma" zamanını çalışma oturumundan otomatik güncelleyen tetikleyici, atomik `save_exam` fonksiyonu (deneme + ders netleri tek işlemde), `user_settings.education_goals` sütunu.
Yapılan (arayüz): ders ekleme/düzenleme/silme (silmeden önce kaç konu ve kaydın silineceği gösterilir), isteğe bağlı "varsayılan dersleri ekle" düğmesi (kapsamlar düzenlenebilir), konu ekleme/düzenleme/silme (durum, zorluk, tekrar işareti, not), ders başına konu tamamlama, tekrar edilecek konular listesi, kronometre (duraklat/devam, sayfa yenilense de sürer), manuel çalışma kaydı, çalışma geçmişi (düzenle/sil), derslere göre süre/soru/doğru/yanlış/doğruluk tablosu, bugün ve bu hafta çalışma süresi.
Doğrulama: mantık Node ile test edildi (süre biçimi, bugün/hafta toplamları saat dilimiyle, ders istatistikleri, konu ilerlemesi, kronometre, form doğrulamaları). Veritabanı tarafı rollback'li testle doğrulandı (tetikleyici, kısıtlar, save_exam atomikliği, kullanıcı izolasyonu).
Ek düzeltme: görev ve alt görev listeleri artık sayfalamayla okunuyor (Supabase 1000 satır sınırı giderildi).
Net hesabı doğrulandı: doğru − yanlış/4 (ÖSYM, TYT/AYT/YDT).

## Aşama 3 – alt aşama 3.1b: Eğitim – denemeler, özet, hedefler (kod yazıldı, henüz derlenmedi/canlıda denenmedi)
Yapılan: TYT/AYT deneme ekleme/düzenleme/silme (ders başına doğru/yanlış/boş, canlı net hesabı, atomik kayıt `save_exam`), deneme geçmişi (toplam net, ders netleri, önceki denemeye göre fark), toplam net gelişim grafiği (SVG), ders bazlı gelişim tablosu (ortalama, en iyi, son, değişim), Özet sekmesi: eğitim hedefleri (günlük/haftalık çalışma dakikası, TYT/AYT hedef net; ilerleme çubukları), son 7 gün çalışma süresi grafiği, ders bazlı performans.
Doğrulama: net, gelişim, hedef ilerlemesi, günlük seri ve form doğrulama mantığı Node ile test edildi, geçti. Arayüz çalıştırılmadı.
Karar: ders başına üst soru sınırı uygulanmıyor (AYT ders başı soru sayıları doğrulanamadı); yalnızca 0-200 aralığı kontrol ediliyor.

## Aşama 3 – alt aşama 3.2: Finans (kod yazıldı, henüz derlenmedi/canlıda denenmedi)
Veritabanı (Supabase'e uygulandı, rollback'li testle doğrulandı): migration 006 (`transactions.recurrence_end`, tekrar kuralı ve bitiş tarihi kısıtları).
Yapılan: gelir/gider ekleme-düzenleme-silme, kategoriler (varsayılan kategorileri ekleme düğmesi), para birimi seçimi (TRY, USD, EUR, GBP; kur dönüşümü yok, her para birimi ayrı hesaplanır), tarih/tür/kategori/açıklama filtreleri, tekrarlayan işlemler (günlük/haftalık/aylık; tekrarlar saklanmaz, tarihe göre hesaplanır ve yalnızca bugüne kadar gerçekleşmiş sayılır; "Tekrarı bitir" geçmişi korur; tekrarlayan işlemde tutar/tarih kilitli), aylık bütçe (genel ve kategori bazlı, aşım uyarısı), aylık ve yıllık rapor (gelir, gider, net, kategori dağılımı, 6 aylık grafik, 12 aylık tablo), yaklaşan tekrarlayan işlemler (30 gün), birikim hedefleri (katkı ekleme ve çekim, ilerleme, kalan, hedef tarihe göre yaklaşık aylık tutar).
Para hesapları kuruş (tam sayı) üzerinden yapılır; tutar girişi "1234,50" biçiminde, binlik ayracı kabul edilmez.
Doğrulama: para ayrıştırma/biçimlendirme, tekrar açılımı (ay sonu kırpma, bitiş tarihi, gelecekteki başlangıç), özetler, kategori payları, bütçe durumu, birikim ilerlemesi, filtreler ve tüm form doğrulamaları Node ile test edildi, geçti. Arayüz çalıştırılmadı.
Bilinen sınırlar: kur dönüşümü yok; tekrarlayan serideki tek bir tekrar düzenlenemez/silinemez; tekrarlayan işlemde tutar değişikliği için seri bitirilip yenisi oluşturulur; dövizli toplam tek para biriminde birleştirilmez.

## Aşama 3 – alt aşama 3.3: Spor (kod yazıldı, henüz derlenmedi/canlıda denenmedi)
Veritabanı (Supabase'e uygulandı, rollback'li testle doğrulandı): migration 007, `save_workout` fonksiyonu (antrenman + setler tek işlemde, atomik; başka kullanıcının egzersizi/antrenmanı kullanılamaz).
Yapılan: egzersiz listesi (ekle/düzenle/sil, kas grubu, not), haftalık programlar (gün bazlı egzersizler, hedef set/tekrar, dinlenme günleri, arşivleme), antrenman kaydı (egzersiz blokları, set başına tekrar ve ağırlık, süre, not, tamamlandı/planlandı, düzenleme, silme), bugünün planı (programdan antrenman başlatma), egzersiz geçmişi ve kişisel rekorlar (en yüksek ağırlık, tekrar, hacim), egzersiz ilerleme grafiği, son 8 hafta antrenman sayısı grafiği.
Ağırlık yüzde bir kg (tam sayı) olarak hesaplanır. Kullanıcının hedeflerine göre kayıt tutulur; sağlık veya görünüm hakkında yargılayıcı öneri üretilmez.
Doğrulama: mantık ve form doğrulamaları Node ile test edildi, geçti. Arayüz çalıştırılmadı.

## Aşama 3 – alt aşama 3.4: Satranç (kod yazıldı, henüz derlenmedi/canlıda denenmedi)
Yapılan: elle maç kaydı (oyun türü rapid/blitz/bullet/klasik, sonuç, renk, rakip ve maç sonrası rating, açılış, analiz notu), rating gelişim grafiği (oyun türüne göre), mevcut rating (son girilen), maç başı rating değişimi, galibiyet/beraberlik/mağlubiyet ve oran, bugün ve bu hafta oynanan maçlar, son 7 gün grafiği, renge göre ve açılışa göre istatistik, açılış notları (repertuvar), hedefler (rating hedefi, ilerleme, ulaşıldı işareti).
Dış platform entegrasyonu yoktur ve gerçekleşmiş gibi gösterilmez; yalnızca resmi API ve izinler varsa eklenecek.
Doğrulama: mantık ve form doğrulamaları Node ile test edildi, geçti. Arayüz çalıştırılmadı.

## Aşama 3 – alt aşama 3.5: Notlar ve günlük (kod yazıldı, henüz derlenmedi/canlıda denenmedi)
Yapılan: not ekleme/düzenleme/silme, kategori, etiketler, sabitleme, arama (başlık/içerik/etiket/kategori), kategori/etiket/oluşturulma tarihi filtreleri, notları göreve ve projeye bağlama, günlük yazıları (tarihe göre gruplu, tarih aralığı/etiket/arama filtresi, düzenleme, silme).
Gizlilik: notlar ve günlük kullanıcıya aittir (RLS); yapay zekâ aşamasında varsayılan olarak yapay zekâya gönderilmeyecek (bkz. TECHNICAL_DOCUMENTATION).
Doğrulama: arama, sıralama, etiket/kategori, gruplama ve form doğrulama mantığı Node ile test edildi, geçti.

## Aşama 3 – alt aşama 3.6: Hedefler ve projeler (kod yazıldı, henüz derlenmedi/canlıda denenmedi)
Yapılan: kısa/uzun vadeli hedefler (kategori, tarihler, üst-alt hedef ağacı, projeye bağlama), ilerleme (bağlı görev veya alt hedef varsa otomatik; yoksa elle yüzde), tamamlama geçmişi, projeler (durum, öncelik, tarihler, notlar, görevlerden hesaplanan ilerleme, açık görevler), döngü engelleme (bir hedef kendi alt hedefinin altına taşınamaz).
Bağlantılar: görev formunda hedef ve proje seçimi (görev listesinde rozet olarak görünür; tekrarlayan görev kopyası bağlantıyı korur); notlar göreve/projeye bağlanır; bitiş tarihi olan hedefler takvimde "Hedef bitişi" olarak görünür.
Doğrulama: ilerleme, döngü, ağaç sıralaması (bozuk döngülü kayıtlar listeden kaybolmaz), form doğrulama ve takvim hedef öğeleri Node ile test edildi, geçti.

## Derleme güvenliği
Netlify kredisi korunmak için her modülden sonra deploy yapılmıyor. Birkaç modül birikince tam proje tek commit olarak yüklenecek. Derleyici bu sohbet ortamında çalışmadığı için `scripts/check_imports.py` ile import/export tutarlılığı denetleniyor (son tarama: 121 dosya, 0 bulgu). Gerçek `tsc` ve `vite build` kontrolü, internet erişimli yeni bir sohbette tam proje zip'i yüklenerek yapılabilir.

## Sıradaki
Aşama 3 tamam. Sıradaki: Aşama 4 (dashboard, global arama, raporlar, bildirimler, ayarlar). Aşama 4'ten önce tüm projenin tsc/build kontrolü önerilir.
