# Teknik Dokümantasyon

## Yığın
React 18, TypeScript (strict), Vite, react-router-dom 6, @supabase/supabase-js 2. Yayın: Netlify (SPA yönlendirmesi `netlify.toml`).

## Klasörler
- `src/features/<modül>/`: modüle ait bileşenler, repository ve hook'lar (auth, profile, theme)
- `src/ui/`: ortak bileşenler
- `src/lib/`: Supabase istemcisi, doğrulayıcılar, hata mesajı eşleme
- `src/routes/`: yerleşim, sayfalar, modül listesi

## Kararlar
- Veri erişimi repository dosyalarında; bileşenler Supabase'i doğrudan çağırmaz (Auth işlemleri sayfalarda `supabase.auth` ile yapılır).
- Hata mesajları kullanıcıya Türkçe ve güvenli gösterilir (`src/lib/errors.ts`).
- Yapılandırma eksikse uygulama bunu ekranda belirtir.
- Tema: yerelde `localStorage` (anında uygulama için) + `user_settings.theme` (kalıcı). Kayıt başarısız olursa tema eski haline döner.
- Profil ve ayar satırları kayıtta veritabanı tetikleyicisiyle oluşur; frontend bunları oluşturmaz.
- Rotalar Türkçe: /giris, /kayit, /sifre-sifirla, /yeni-sifre, /ayarlar ve modül yolları.
- Veritabanı tipleri henüz üretilmedi (`supabase gen types`); repository'lerde elle tip tanımlandı.

## Veritabanı
30 tablo, hepsinde RLS (`user_id = auth.uid()`). Alt tablolar `(parent_id, user_id)` bileşik yabancı anahtar kullanır. Ayrıntı için Supabase panelindeki migration'lara bak.
