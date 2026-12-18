import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { authErrorMessage } from '../../lib/errors';
import { validateNewPassword } from '../../lib/validators';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { Spinner } from '../../ui/Spinner';
import { useToast } from '../../ui/Toast';
import { useAuth } from './AuthContext';
import { AuthLayout } from './AuthLayout';

export default function ResetPasswordPage() {
  const { session, loading, clearRecovery } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  if (loading) return <Spinner fullPage />;

  if (!session) {
    return (
      <AuthLayout title="Bağlantı geçersiz">
        <p>Şifre sıfırlama bağlantısı geçersiz veya süresi dolmuş. Yeni bir bağlantı iste.</p>
        <Link to="/sifre-sifirla" className="btn btn-primary btn-block">Yeni bağlantı iste</Link>
      </AuthLayout>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next = {
      password: validateNewPassword(password),
      confirm: confirm !== password ? 'Şifreler eşleşmiyor.' : undefined,
    };
    if (next.password || next.confirm) {
      setErrors(next);
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrors({ form: authErrorMessage(error) });
        return;
      }
      clearRecovery();
      toast.push('success', 'Şifren güncellendi.');
      navigate('/', { replace: true });
    } catch (err) {
      setErrors({ form: authErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Yeni şifre belirle">
      <form onSubmit={onSubmit} noValidate>
        {errors.form && <p className="form-error" role="alert">{errors.form}</p>}
        <Field label="Yeni şifre" type="password" autoComplete="new-password" hint="En az 8 karakter." value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        <Field label="Yeni şifre (tekrar)" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
        <Button type="submit" loading={busy} className="btn-block">Şifreyi güncelle</Button>
      </form>
    </AuthLayout>
  );
}
