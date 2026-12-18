# Kurulum Rehberi

## 1. Supabase (hazır olan kısım)
Proje: `personal-os` (ref `clncqxfjfuanszpxwnpl`, eu-central-1). Şema ve RLS uygulandı.

Frontend için gereken değerler (publishable anahtar frontend'de olabilir, gizli değildir; service role anahtarını ASLA kullanma):

- `VITE_SUPABASE_URL` = `https://clncqxfjfuanszpxwnpl.supabase.co`
- `VITE_SUPABASE_ANON_KEY` = `sb_publishable_myDhm6-KrDdiEYgwcy3ztw_U1U22_cG`

### Supabase panelinde yapman gerekenler (MANUEL)
Authentication > URL Configuration:
- **Site URL**: Netlify sitenin adresi (ör. `https://SITE-ADIN.netlify.app`). Netlify adresi belli olmadan geçici olarak `http://localhost:5173` kalabilir.
- **Redirect URLs**: `https://SITE-ADIN.netlify.app/**` ve yerelde çalışacaksan `http://localhost:5173/**`.

Authentication > Providers > Email: e-posta doğrulaması açıksa kayıt sonrası doğrulama e-postası gider. Not: Supabase'in ücretsiz yerleşik e-posta servisi saatte çok az e-posta gönderebilir; test ederken bu sınıra takılabilirsin. Geliştirme sırasında "Confirm email" seçeneğini kapatabilirsin (yayında açık tut).

## 2. GitHub'a yükleme (MANUEL)
1. github.com'da yeni bir depo oluştur (ör. `personal-os`), özel (private) olması önerilir.
2. Zip dosyasını aç, içindeki dosyaları (klasörün kendisini değil, içindekileri) depoya yükle: depo sayfasında **Add file > Upload files**. `src` ve `public` klasörleri dahil hepsi yüklenmeli. `.gitignore` ve `.env.example` gibi nokta ile başlayan dosyalar gizli görünebilir, onları da yükle.
3. **Commit changes** de.

## 3. Netlify (MANUEL)
1. app.netlify.com > Add new site > Import an existing project > GitHub > `personal-os` deposunu seç.
2. Build ayarları `netlify.toml` içinde hazır (komut `npm run build`, klasör `dist`). Değiştirme.
3. Deploy etmeden önce **Site configuration > Environment variables** kısmına yukarıdaki iki `VITE_...` değişkenini ekle.
4. Deploy et. Derleme hatası olursa Netlify'ın "Deploy log" metnini kopyalayıp bana gönder.
5. Site adresini Supabase'deki Site URL / Redirect URLs alanlarına ekle (1. adım).

## 4. Yerelde çalıştırma (isteğe bağlı, bilgisayar gerekir)
```
npm install
cp .env.example .env.local   # değerleri doldur
npm run dev
```
