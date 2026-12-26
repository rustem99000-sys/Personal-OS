# Değişiklik Günlüğü

## 2026-12-18
- Supabase şeması (30 tablo, RLS) uygulandı.
- Aşama 1 frontend iskeleti yazıldı (derlenmedi, test edilmedi).

## 2026-12-19
- Aşama 1 Netlify'da derlendi ve yayınlandı.
- Görev modülü eklendi (alt görevler, filtreler, tekrar, arama, sıralama).
- Ortak `TextAreaField` bileşeni, `lib/dates.ts` tarih yardımcıları eklendi.
- Takvim modülü eklendi (ay/hafta/gün, etkinlikler, tekrar, çakışma tespiti, görevlerin takvimde görünmesi).
- `lib/zoned.ts` saat dilimi yardımcıları eklendi.

## 2026-12-22
- Alışkanlık modülü eklendi (günlük/belirli gün/haftalık hedef, seriler, yüzdeler, aylık takvim, grafik, arşivleme).

## 2026-12-23
- Eğitim modülü (dersler, konular, kronometre, çalışma geçmişi) eklendi.
- Migration 005: konu son çalışma tetikleyicisi, save_exam fonksiyonu, education_goals sütunu.
- Görev ve alt görev listeleri sayfalamaya geçirildi.
- Hata mesajlarında benzersizlik (23505) ve yabancı anahtar (23503) hataları Türkçeleştirildi.

## 2026-12-24
- Eğitim: denemeler (TYT/AYT), net grafiği, ders bazlı gelişim analizi, Özet sekmesi, eğitim hedefleri, 7 günlük çalışma grafiği.
- `scripts/check_imports.py` eklendi (derleyici olmadan import/export tutarlılık denetimi).
- Finans modülü eklendi (işlemler, kategoriler, tekrarlayan işlemler, bütçe, aylık/yıllık rapor, birikim hedefleri). Migration 006.
- Spor modülü eklendi (egzersizler, programlar, antrenman kaydı, ilerleme). Migration 007 (`save_workout`).
- Satranç modülü eklendi (maçlar, rating grafiği, açılışlar, hedefler).

## 2026-12-25
- Notlar ve günlük modülü eklendi.
- Hedefler ve projeler modülü eklendi; görevlere hedef/proje bağlantısı, takvimde hedef bitiş tarihleri.
