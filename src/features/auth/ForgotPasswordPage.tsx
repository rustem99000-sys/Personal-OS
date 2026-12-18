import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { authErrorMessage } from '../../lib/errors';
import { validateEmail } from '../../lib/validators';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { AuthLayout } from './AuthLayout';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const v = validateEmail(email);
    setError(v);
    setFormError(undefined);
    if (v) return;
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/yeni-sifre`,
      });
      if (err) {
        setFormError(authErrorMessage(err));
        return;
      }
      setSent(true);
    } catch (err) {
      setFormError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <AuthLayout title="E-postanı kontrol et">
        <p>Bu adresle kayıtlı bir hesap varsa şifre sıfırlama bağlantısı gönderdik.</p>
        <Link to="/giris" className="btn btn-primary btn-block">Giriş sayfasına dön</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Şifreni sıfırla" subtitle="E-posta adresini gir, sıfırlama bağlantısı gönderelim.">
      <form onSubmit={onSubmit} noValidate>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <Field label="E-posta" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
        <Button type="submit" loading={busy} className="btn-block">Bağlantı gönder</Button>
      </form>
      <p className="auth-links"><Link to="/giris">Girişe dön</Link></p>
    </AuthLayout>
  );
}
