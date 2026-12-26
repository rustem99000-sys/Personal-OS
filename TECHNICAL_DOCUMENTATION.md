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

## Veritabanı fonksiyonları ve tetikleyiciler (migration 005)
- `sync_topic_last_studied()` tetikleyicisi: `study_sessions` ekleme/güncelleme/silmede `topics.last_studied_at` yeniden hesaplanır.
- `save_exam(...)`: deneme ve ders netlerini tek işlemde kaydeder (security invoker, RLS geçerli). Net sütunu `exam_result_items.net` veritabanında üretilir: doğru − yanlış/4.
- Büyük listeler `lib/paging.ts` ile sayfa sayfa okunur (Supabase 1000 satır sınırı).
- Migration 001-004 Supabase'e doğrudan uygulandı; yalnızca 005 repoda kayıtlıdır (`supabase/migrations`).

## Finans tasarım kararları
- Tutarlar veritabanında numeric(14,2); uygulamada kuruş (tam sayı) olarak okunur ve hesaplanır (`lib/money.ts`). Ondalık kayması olmaz.
- Para birimleri ayrı hesaplanır; kur dönüşümü yoktur (güvenilir bir kur kaynağı olmadan uydurma değer üretilmez).
- Tekrarlayan işlemler saklanmaz, `expandTransactions` ile tarihe göre açılır; yalnızca bugüne (ve varsa `recurrence_end`'e) kadar gerçekleşmiş sayılır. Tek seferlik işlemler girildiği tarihte sayılır (gelecek tarihliler dahil).
- Tekrarlayan işlemde tutar/tarih değiştirilemez; seri `recurrence_end` ile bitirilir, geçmiş korunur.

## Spor ve satranç notları
- `save_workout(...)`: antrenman ve setleri tek işlemde kaydeder (security invoker, RLS geçerli). Migration 007.
- Ağırlıklar yüzde bir kg (tam sayı) olarak işlenir; veritabanında numeric(6,2).
- Satranç: mevcut rating, `rating_after` girilmiş en son maçtan alınır; dış platformlarla bağlantı yoktur.

## Notlar, hedefler ve bağlantılar
- Notlar ve günlük düz metindir. Uzun metin sınırı 50.000 karakterdir.
- Hedef ilerlemesi: tamamlanmışsa %100; bağlı görev veya alt hedef varsa onların tamamlanma oranı (otomatik); yoksa elle girilen yüzde. Hesap `features/goals/goalLogic.ts` içindedir.
- Hedef ve proje silinince görevlerdeki bağlantı veritabanında boşa çevrilir (`on delete set null`); bir hedef silinince alt hedefleri de silinir (`on delete cascade`).
- Yapay zekâ aşaması için kural: `notes` ve `journal_entries` içeriği, kullanıcı açıkça izin vermedikçe yapay zekâ sağlayıcısına gönderilmeyecek; bunun için ayrı bir izin bayrağı/ayarı eklenecek ve Edge Function bu bayrağı sunucu tarafında zorunlu kılacak.
