const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-posta veya şifre hatalı.',
  email_not_confirmed: 'E-posta adresin henüz doğrulanmamış. Gelen kutunu kontrol et.',
  user_already_exists: 'Bu e-posta adresiyle zaten bir hesap var.',
  weak_password: 'Şifre çok zayıf. Daha uzun ve tahmin edilmesi zor bir şifre seç.',
  same_password: 'Yeni şifre eskisiyle aynı olamaz.',
  over_request_rate_limit: 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.',
  over_email_send_rate_limit: 'Kısa sürede çok fazla e-posta istendi. Biraz bekleyip tekrar dene.',
  signup_disabled: 'Yeni kayıtlar şu an kapalı.',
};

export function authErrorMessage(error: unknown): string {
  const code = (error as { code?: string } | null)?.code;
  if (code && AUTH_MESSAGES[code]) return AUTH_MESSAGES[code];
  const status = (error as { status?: number } | null)?.status;
  if (status === 0 || (error instanceof TypeError)) return 'Sunucuya bağlanılamadı. İnternet bağlantını kontrol et.';
  return 'Bir hata oluştu. Lütfen tekrar dene.';
}

export function dataErrorMessage(error: unknown): string {
  const code = (error as { code?: string } | null)?.code;
  if (code === '23505') return 'Bu adla zaten bir kayıt var.';
  if (code === '23503') return 'Bağlı bir kayıt bulunamadı. Sayfayı yenileyip tekrar dene.';
  if (error instanceof TypeError) return 'Sunucuya bağlanılamadı. İnternet bağlantını kontrol et.';
  return 'İşlem tamamlanamadı. Lütfen tekrar dene.';
}
