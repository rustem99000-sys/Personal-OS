import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';
import { MODULES } from './modules';

export default function AppLayout() {
  const { user, signOut } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  async function handleSignOut() {
    try {
      await signOut();
    } catch {
      toast.push('error', 'Çıkış yapılamadı. Tekrar dene.');
    }
  }

  return (
    <div className="app">
      <a href="#main" className="skip-link">İçeriğe geç</a>
      <header className="topbar">
        <button
          type="button"
          className="icon-btn"
          aria-label={open ? 'Menüyü kapat' : 'Menüyü aç'}
          aria-expanded={open}
          aria-controls="sidebar"
          onClick={() => setOpen((o) => !o)}
        >
          ☰
        </button>
        <span className="brand">Personal OS</span>
      </header>
      {open && <div className="backdrop" onClick={() => setOpen(false)} aria-hidden="true" />}
      <nav id="sidebar" className={open ? 'sidebar open' : 'sidebar'} aria-label="Ana menü">
        <div className="sidebar-brand">Personal OS</div>
        <ul className="nav-list">
          <li>
            <NavLink to="/" end><span aria-hidden="true">🏠</span> Ana sayfa</NavLink>
          </li>
          {MODULES.map((m) => (
            <li key={m.path}>
              <NavLink to={m.path}><span aria-hidden="true">{m.icon}</span> {m.label}</NavLink>
            </li>
          ))}
          <li>
            <NavLink to="/ayarlar"><span aria-hidden="true">⚙️</span> Ayarlar</NavLink>
          </li>
        </ul>
        <div className="sidebar-foot">
          <span className="user-email" title={user?.email ?? ''}>{user?.email}</span>
          <Button variant="secondary" onClick={handleSignOut}>Çıkış yap</Button>
        </div>
      </nav>
      <main id="main" className="main" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
