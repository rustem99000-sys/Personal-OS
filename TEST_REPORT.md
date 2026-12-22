# Test Raporu

## Veritabanı (Supabase)
- RLS: `tasks` ve `subtasks` için iki kullanıcıyla test yapıldı, geçti (okuma/ekleme/güncelleme/silme ve çapraz alt görev engellendi).
- Kayıt tetikleyicisi: profil ve ayar satırı otomatik oluştu (2/2).
- Diğer 28 tablo için RLS davranışı test EDİLMEDİ (yalnızca RLS'in açık olduğu doğrulandı).

## Derleme
- Aşama 1 kodu: Netlify'da `tsc --noEmit && vite build` başarıyla çalıştı (deploy ready, 2026-12-18).
- Görev modülü (2.1): Netlify derlemesi başarılı (2026-12-19, ilk deneme ağ zaman aşımıyla düştü, yeniden deneme geçti). Derlemenin görev modülü dosyalarını içerdiği Netlify kaydından ayrıca doğrulanmadı.
- Takvim modülü (2.2): Netlify derlemesi başarılı (kullanıcı bildirdi). İlk deneme, dosyaların eksik/parça parça yüklenmesi nedeniyle `tsc` hatası verdi; tam proje yüklenince geçti.
- Alışkanlık modülü (2.3): henüz derlenmedi.

## Mantık testleri (Node, geçici betik, repoda henüz yok)
Geçti (görevler): tarih toplama/çıkarma, ay sonu kırpma (31 Ocak + 1 ay), artık yıl, günler arası fark, görünüm filtreleri (bugün/geciken/yaklaşan/tamamlanan), arama (Türkçe büyük/küçük harf), sıralama, tekrarlayan görev sonraki tarih hesabı, etiket ayrıştırma, görev formu doğrulaması.

Geçti (takvim): saat dilimi dönüşümü (İstanbul sabit, New York yaz/kış saati), UTC -> yerel tarih/saat, tekrar açılımı (günlük/haftalık/aylık, uzak tarihlere atlama, 31'inde aylık tekrar şubatta 28'e kırpılır), New York'ta haftalık tekrarın yaz saati geçişinde 09:00'u koruması, tüm gün ve çok günlü etkinlik, görev öğeleri, çakışma tespiti ve yeni etkinlik çakışma kontrolü, etkinlik formu doğrulaması.

Geçti (alışkanlıklar): isoWeekday ve planlı gün, günlük/belirli gün/haftalık seri (bugün yapılmadıysa seri bozulmaz, dün kaçırılırsa bozulur, planlı olmayan günler atlanır, başlangıçtan önceki günler sayılmaz), en iyi seri, yüzde (bugün yalnızca yapıldıysa sayılır, veri yoksa null, haftalıkta tam haftalar), eksik günler, haftalık ilerleme, 8 haftalık seri, gün durumu ve aylık ızgara, form doğrulaması.

## Arayüz ve canlı akışlar
- Çalıştırılmadı: giriş/kayıt, görev ekleme/düzenleme/silme, alt görevler, mobil görünüm. Otomatik arayüz testi yok.
