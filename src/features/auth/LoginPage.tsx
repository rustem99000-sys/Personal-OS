import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { authErrorMessage } from '../../lib/errors';
import { validateEmail } from '../../lib/validators';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { useAuth } from './AuthContext';
import { AuthLayout } from './AuthLayout';

interface Errors { email?: string; password?: string; form?: string }

export default function LoginPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to={from} replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: Errors = { email: validateEmail(email), password: password ? undefined : 'Şifre gerekli.' };
    if (next.email || next.password) {
      setErrors(next);
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        setErrors({ form: authErrorMessage(error) });
        return;
      }
      navigate(from, { replace: true });
    } catch (err) {
      setErrors({ form: authErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Giriş yap" subtitle="Hesabınla devam et.">
      <form onSubmit={onSubmit} noValidate>
        {errors.form && <p className="form-error" role="alert">{errors.form}</p>}
        <Field label="E-posta" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <Field label="Şifre" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        <Button type="submit" loading={busy} className="btn-block">Giriş yap</Button>
      </form>
      <p className="auth-links">
        <Link to="/sifre-sifirla">Şifremi unuttum</Link>
        <Link to="/kayit">Hesap oluştur</Link>
      </p>
    </AuthLayout>
  );
}
