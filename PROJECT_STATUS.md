# Proje Durumu

Son güncelleme: 2026-12-19 (akşam)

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

## Aşama 2 – alt aşama 2.2: Takvim (kod yazıldı, henüz derlenmedi/canlıda denenmedi)
Yapılan: ay / hafta / gün görünümleri, etkinlik ekleme-düzenleme-silme (silmeden önce onay), tüm gün ve çok günlü etkinlikler, günlük/haftalık/aylık tekrar (duvar saati ve yaz saati geçişi korunur), saatli etkinlikler arası çakışma tespiti (kayıtta uyarı + gün listesinde "Çakışma" etiketi), vadesi olan görevlerin takvimde görünmesi, profil saat dilimine göre gösterim.
Doğrulama: saf mantık Node ile test edildi, geçti (saat dilimi dönüşümü, DST, tekrar açılımı, ay sonu kırpma, çok günlü etkinlik, çakışma, form doğrulama). Arayüz ve Supabase işlemleri çalıştırılmadı.
Bilinen eksikler: tekrarlayan etkinlikte tek bir tekrarı düzenleme/silme yok (tüm seri etkilenir); saat ızgaralı gün görünümü yok (liste biçiminde); hatırlatıcılar yok (Aşama 4, bildirim sistemi); sürükle-bırak yok.

## Sıradaki
2.3 Alışkanlıklar.
