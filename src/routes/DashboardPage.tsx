import { Link } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { useProfile } from '../features/profile/useProfile';
import { Card } from '../ui/Card';
import { MODULES } from './modules';

function formatToday(timeZone: string | undefined): string {
  const opts: Intl.DateTimeFormatOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  try {
    return new Date().toLocaleDateString('tr-TR', { ...opts, timeZone });
  } catch {
    return new Date().toLocaleDateString('tr-TR', opts);
  }
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const name = profile?.display_name?.trim() || user?.email?.split('@')[0] || '';

  return (
    <>
      <p className="muted">{formatToday(profile?.timezone)}</p>
      <h1>Merhaba{name ? `, ${name}` : ''}</h1>
      <Card title="Genel durum">
        <p>
          Henüz görüntülenecek veri yok. Dashboard kartları (görevler, alışkanlıklar, çalışma süresi, hedefler) ilgili modüller
          geliştirildikçe gerçek verilerle burada görünecek. Gerçek olmayan istatistik gösterilmeyecek.
        </p>
      </Card>
      <h2 className="section-title">Modüller</h2>
      <div className="grid">
        {MODULES.map((m) => (
          <Link key={m.path} to={m.path} className="card module-card">
            <span className="module-icon" aria-hidden="true">{m.icon}</span>
            <strong>{m.label}</strong>
            <span className="muted">{m.ready ? 'Kullanıma hazır' : `Henüz geliştirilmedi · ${m.phase}`}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
