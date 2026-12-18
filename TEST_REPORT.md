# Test Raporu

## Veritabanı (Supabase)
- RLS: `tasks` ve `subtasks` için iki kullanıcıyla test yapıldı, geçti (okuma/ekleme/güncelleme/silme ve çapraz alt görev engellendi).
- Kayıt tetikleyicisi: profil ve ayar satırı otomatik oluştu (2/2).
- Diğer 28 tablo için RLS davranışı test EDİLMEDİ (yalnızca RLS'in açık olduğu doğrulandı).

## Frontend
- Hiçbir test çalıştırılmadı. Derleme ve tür denetimi yapılmadı. Otomatik test yok.
