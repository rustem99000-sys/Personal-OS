# Proje Durumu

Son güncelleme: 2026-12-18

## Genel
- Supabase projesi `personal-os` oluşturuldu; 30 tablo, RLS açık (4 migration uygulandı).
- RLS testi yalnızca `tasks`/`subtasks` için yapıldı ve geçti. Diğer tablolar henüz tek tek test edilmedi.
- AI (Gemini) ve yayın/manuel işlemler bilinçli olarak en sona bırakıldı.

## Aşama 1 (kabuk + kimlik doğrulama): kod yazıldı, DERLENMEDİ, TEST EDİLMEDİ
Yazılanlar: Vite/React/TS iskeleti, router, korumalı rotalar, kayıt/giriş/çıkış/şifre sıfırlama, ayarlar (profil, tema), uygulama kabuğu (mobil çekmece menü + masaüstü yan menü), ortak UI bileşenleri, 404 ve hata sınırı, yer tutucu modül sayfaları.
Not: Kod, internetsiz bir ortamda yazıldı. `npm install`, tür denetimi (`tsc`) ve derleme henüz hiç çalıştırılmadı. İlk gerçek derleme Netlify'da yapılacak; hata çıkması olasıdır.

## Henüz yapılmayanlar (Aşama 1)
- Otomatik testler (Vitest) yok.
- Mobil/masaüstü elle kontrolü yapılmadı.
- Giriş/kayıt akışı gerçek Supabase ile denenmedi.
- Supabase'de Site URL / Redirect URL ayarı yapılmadı (manuel).
- GitHub deposu ve Netlify bağlantısı yok (manuel).
