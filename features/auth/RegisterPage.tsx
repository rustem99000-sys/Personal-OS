import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { authErrorMessage } from '../../lib/errors';
import { validateEmail, validateNewPassword } from '../../lib/validators';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { useAuth } from './AuthContext';
import { AuthLayout } from './AuthLayout';

interface Errors { email?: string; password?: string; confirm?: string; form?: string }

export default function RegisterPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  if (session) return <Navigate to="/" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {
      email: validateEmail(email),
      password: validateNewPassword(password),
      confirm: confirm !== password ? 'Şifreler eşleşmiyor.' : undefined,
    };
    if (next.email || next.password || next.confirm) {
      setErrors(next);
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: `${window.location.origin}/giris` },
      });
      if (error) {
        setErrors({ form: authErrorMessage(error) });
        return;
      }
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        setErrors({ form: 'Bu e-posta adresiyle zaten bir hesap var.' });
        return;
      }
      if (data.session) {
        navigate('/', { replace: true });
        return;
      }
      setSent(true);
    } catch (err) {
      setErrors({ form: authErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <AuthLayout title="E-postanı kontrol et">
        <p>
          <strong>{email.trim()}</strong> adresine bir doğrulama bağlantısı gönderdik. Bağlantıya tıkladıktan sonra giriş yapabilirsin.
        </p>
        <p className="muted">E-posta gelmediyse spam klasörüne bak.</p>
        <Link to="/giris" className="btn btn-primary btn-block">Giriş sayfasına git</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Hesap oluştur" subtitle="Verilerin yalnızca sana ait olur.">
      <form onSubmit={onSubmit} noValidate>
        {errors.form && <p className="form-error" role="alert">{errors.form}</p>}
        <Field label="E-posta" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <Field label="Şifre" type="password" autoComplete="new-password" hint="En az 8 karakter." value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        <Field label="Şifre (tekrar)" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
        <Button type="submit" loading={busy} className="btn-block">Hesap oluştur</Button>
      </form>
      <p className="auth-links">
        <Link to="/giris">Zaten hesabım var</Link>
      </p>
    </AuthLayout>
  );
}
