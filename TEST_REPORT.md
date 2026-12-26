# Test Raporu

## Veritabanı (Supabase)
- RLS: `tasks` ve `subtasks` için iki kullanıcıyla test yapıldı, geçti (okuma/ekleme/güncelleme/silme ve çapraz alt görev engellendi).
- Kayıt tetikleyicisi: profil ve ayar satırı otomatik oluştu (2/2).
- Diğer 28 tablo için RLS davranışı test EDİLMEDİ (yalnızca RLS'in açık olduğu doğrulandı).

## Derleme
- Aşama 1 kodu: Netlify'da `tsc --noEmit && vite build` başarıyla çalıştı (deploy ready, 2026-12-18).
- Görev modülü (2.1): Netlify derlemesi başarılı (2026-12-19, ilk deneme ağ zaman aşımıyla düştü, yeniden deneme geçti). Derlemenin görev modülü dosyalarını içerdiği Netlify kaydından ayrıca doğrulanmadı.
- Takvim modülü (2.2): Netlify derlemesi başarılı (kullanıcı bildirdi). İlk deneme, dosyaların eksik/parça parça yüklenmesi nedeniyle `tsc` hatası verdi; tam proje yüklenince geçti.
- Alışkanlık modülü (2.3): Netlify derlemesi başarılı, kullanıcı çalıştığını bildirdi.
- Notlar/günlük (3.5) ve hedefler/projeler (3.6) modülleri: henüz derlenmedi.
- Spor (3.3) ve satranç (3.4) modülleri: henüz derlenmedi.
- Finans modülü (3.2): henüz derlenmedi.
- Eğitim modülü (3.1a, 3.1b): henüz derlenmedi. `scripts/check_imports.py` taraması: 121 dosya, 0 bulgu (bu denetim tür hatalarını yakalamaz, yalnızca eksik dosya/export'u).

## Mantık testleri (Node, geçici betik, repoda henüz yok)
Geçti (görevler): tarih toplama/çıkarma, ay sonu kırpma (31 Ocak + 1 ay), artık yıl, günler arası fark, görünüm filtreleri (bugün/geciken/yaklaşan/tamamlanan), arama (Türkçe büyük/küçük harf), sıralama, tekrarlayan görev sonraki tarih hesabı, etiket ayrıştırma, görev formu doğrulaması.

Geçti (takvim): saat dilimi dönüşümü (İstanbul sabit, New York yaz/kış saati), UTC -> yerel tarih/saat, tekrar açılımı (günlük/haftalık/aylık, uzak tarihlere atlama, 31'inde aylık tekrar şubatta 28'e kırpılır), New York'ta haftalık tekrarın yaz saati geçişinde 09:00'u koruması, tüm gün ve çok günlü etkinlik, görev öğeleri, çakışma tespiti ve yeni etkinlik çakışma kontrolü, etkinlik formu doğrulaması.

Geçti (alışkanlıklar): isoWeekday ve planlı gün, günlük/belirli gün/haftalık seri (bugün yapılmadıysa seri bozulmaz, dün kaçırılırsa bozulur, planlı olmayan günler atlanır, başlangıçtan önceki günler sayılmaz), en iyi seri, yüzde (bugün yalnızca yapıldıysa sayılır, veri yoksa null, haftalıkta tam haftalar), eksik günler, haftalık ilerleme, 8 haftalık seri, gün durumu ve aylık ızgara, form doğrulaması.

Geçti (eğitim): süre biçimi, bugün/hafta toplamları (İstanbul saat diliminde gece yarısı sınırı), ders istatistikleri ve doğruluk oranı, konu ilerlemesi, tekrar listesi, kronometre (duraklat/devam), ders/konu/çalışma formu doğrulamaları.

Geçti (denemeler): net hesabı (doğru − yanlış/4), net ve delta biçimi, deneme satırları ve toplamlar, aynı türdeki önceki deneme, net gelişim noktaları, ders bazlı analiz (ortalama/en iyi/son/değişim, verisi olmayan ders atlanır), 7 günlük çalışma serisi (saat dilimiyle), hedef ilerlemesi (deneme yoksa yüzde yok), deneme ve hedef formu doğrulamaları, hedef jsonb ayrıştırma.

Geçti (finans): para ayrıştırma (virgül/nokta, binlik ayracı reddi, eksi, üst sınır, güvenli tamsayı), kuruşla toplama, biçimlendirme, tekrar açılımı (günlük/haftalık/aylık, 31'inde aylık tekrarın kısa aylarda kırpılması, bitiş tarihi, gelecekteki başlangıç, bugünden sonrası sayılmaz, çok eski seri), yaklaşan tekrarlar, özet (para birimine göre), kategori payları, aylık/yıllık seri, bütçe durumu (genel ve kategori, aşım), birikim ilerlemesi (çekim dahil), filtreler, işlem/bütçe/hedef/katkı/kategori form doğrulamaları.

Geçti (spor): kg biçimi ve ayrıştırma (en fazla 9999,99; negatif/ binlik reddi), set hacmi, antrenman satırları, egzersiz geçmişi (yalnızca tamamlananlar), kişisel rekorlar, haftalık sayılar, program günü planı ve dinlenme günü, egzersiz/program/program öğesi/antrenman formu doğrulamaları (aynı egzersizin iki blokta olması, tamamlanan antrenmanda set zorunluluğu dahil).
Geçti (satranç): mevcut rating (aynı gün sonradan eklenen), rating serisi, maç başı rating değişimi, galibiyet oranı, bugün/hafta kayıtları, günlük sayılar, açılış istatistikleri (büyük/küçük harf ve boşluk duyarsız), hedef durumu, maç/hedef/açılış formu doğrulamaları.

Geçti (notlar/günlük): Türkçe büyük/küçük harf duyarsız arama, sabitlenenlerin önde sıralanması, etiket/kategori listeleri, özet, tarihe göre gruplama, not ve günlük form doğrulamaları (içerik boşlukları korunur).
Geçti (hedefler/projeler): hedef ilerlemesi (tamamlanmış %100, otomatik görev+alt hedef oranı, elle yüzde), proje ilerlemesi, alt hedef/döngü tespiti, hedef durumu (süresi geçen), ağaç düzleştirme (döngülü bozuk kayıtlar dahil), hedef ve proje form doğrulamaları, takvimde hedef öğeleri, görev formunda hedef/proje bağlantısı.

## Veritabanı testleri (spor, rollback'li)
Geçti: save_workout antrenmanı ve setlerini kaydediyor, düzenleme setleri değiştiriyor, tamamlandı durumu doğru, negatif ağırlıkta işlemin tamamı geri alınıyor (atomik), başka kullanıcının antrenmanı düzenlenemiyor, başka kullanıcının egzersizi kullanılamıyor, başka kullanıcının verisi görünmüyor.

## Veritabanı testleri (finans, rollback'li)
Geçti: işlem ekleme, bitiş tarihi başlangıçtan önce olamaz, geçersiz tekrar kuralı reddedilir, sıfır tutar reddedilir, aynı ay için ikinci genel bütçe reddedilir, ayın ilk günü olmayan bütçe tarihi reddedilir.

## Veritabanı testleri (eğitim, rollback'li)
Geçti: çalışma oturumu eklenince konunun son çalışma zamanı güncelleniyor, silinince geri alınıyor; doğru+yanlış>soru kısıtı engelliyor; save_exam deneme ve ders netlerini kaydediyor (net = doğru − yanlış/4: 28.50 + 9.25 = 37.75), düzenleme önceki kalemleri değiştiriyor, aynı ders iki kez gönderilirse işlemin tamamı geri alınıyor (atomik); başka kullanıcının denemesini düzenleyemiyor, başka kullanıcının dersini kullanamıyor, başka kullanıcının verisini göremiyor.

## Arayüz ve canlı akışlar
- Çalıştırılmadı: giriş/kayıt, görev ekleme/düzenleme/silme, alt görevler, mobil görünüm. Otomatik arayüz testi yok.
