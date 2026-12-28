import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './features/auth/AuthContext';
import { ProtectedRoute } from './features/auth/ProtectedRoute';
import { ThemeProvider } from './features/theme/ThemeContext';
import { isSupabaseConfigured } from './lib/supabase';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { Spinner } from './ui/Spinner';
import { ToastProvider } from './ui/Toast';
import AppLayout from './routes/AppLayout';
import DashboardPage from './routes/DashboardPage';
import NotFoundPage from './routes/NotFoundPage';
import PlaceholderPage from './routes/PlaceholderPage';
import { MODULES } from './routes/modules';

const LoginPage = lazy(() => import('./features/auth/LoginPage'));
const RegisterPage = lazy(() => import('./features/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./features/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./features/auth/ResetPasswordPage'));
const SettingsPage = lazy(() => import('./routes/SettingsPage'));
const TasksPage = lazy(() => import('./features/tasks/TasksPage'));
const CalendarPage = lazy(() => import('./features/calendar/CalendarPage'));
const HabitsPage = lazy(() => import('./features/habits/HabitsPage'));
const EducationPage = lazy(() => import('./features/education/EducationPage'));
const FinancePage = lazy(() => import('./features/finance/FinancePage'));
const SportPage = lazy(() => import('./features/sport/SportPage'));
const ChessPage = lazy(() => import('./features/chess/ChessPage'));
const GoalsPage = lazy(() => import('./features/goals/GoalsPage'));
const NotesPage = lazy(() => import('./features/notes/NotesPage'));

function ConfigError() {
  return (
    <main className="auth-wrap" id="main">
      <div className="card">
        <h1>Yapılandırma eksik</h1>
        <p>
          <code>VITE_SUPABASE_URL</code> ve <code>VITE_SUPABASE_ANON_KEY</code> ortam değişkenleri tanımlı değil. Kurulum
          için SETUP_GUIDE.md dosyasına bak.
        </p>
      </div>
    </main>
  );
}

export default function App() {
  if (!isSupabaseConfigured) return <ConfigError />;

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <ThemeProvider>
              <Suspense fallback={<Spinner fullPage />}>
                <Routes>
                  <Route path="/giris" element={<LoginPage />} />
                  <Route path="/kayit" element={<RegisterPage />} />
                  <Route path="/sifre-sifirla" element={<ForgotPasswordPage />} />
                  <Route path="/yeni-sifre" element={<ResetPasswordPage />} />
                  <Route element={<ProtectedRoute />}>
                    <Route element={<AppLayout />}>
                      <Route index element={<DashboardPage />} />
                      {MODULES.filter((m) => !m.ready).map((m) => (
                        <Route key={m.path} path={m.path} element={<PlaceholderPage module={m} />} />
                      ))}
                      <Route path="/gorevler" element={<TasksPage />} />
                      <Route path="/takvim" element={<CalendarPage />} />
                      <Route path="/aliskanliklar" element={<HabitsPage />} />
                      <Route path="/egitim" element={<EducationPage />} />
                      <Route path="/finans" element={<FinancePage />} />
                      <Route path="/spor" element={<SportPage />} />
                      <Route path="/satranc" element={<ChessPage />} />
                      <Route path="/hedefler" element={<GoalsPage />} />
                      <Route path="/notlar" element={<NotesPage />} />
                      <Route path="/ayarlar" element={<SettingsPage />} />
                    </Route>
                  </Route>
                  <Route path="/profil" element={<Navigate to="/ayarlar" replace />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </ThemeProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
