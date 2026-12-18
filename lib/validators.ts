const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: string): string | undefined {
  const v = value.trim();
  if (!v) return 'E-posta gerekli.';
  if (!EMAIL_RE.test(v)) return 'Geçerli bir e-posta adresi gir.';
  return undefined;
}

export function validateNewPassword(value: string): string | undefined {
  if (!value) return 'Şifre gerekli.';
  if (value.length < 8) return 'Şifre en az 8 karakter olmalı.';
  return undefined;
}

export function validateDisplayName(value: string): string | undefined {
  if (value.trim().length > 80) return 'Ad en fazla 80 karakter olabilir.';
  return undefined;
}
