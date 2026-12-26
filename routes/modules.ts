export interface ModuleDef {
  path: string;
  label: string;
  icon: string;
  phase: string;
  description: string;
  ready?: boolean;
}

// Henüz geliştirilmemiş modüller. Her biri ilgili aşamada gerçek ekranla değiştirilecek.
export const MODULES: ModuleDef[] = [
  { path: '/gorevler', label: 'Görevler', icon: '✅', phase: 'Aşama 2', description: 'Görev oluşturma, alt görevler, öncelik, son tarih ve filtreleme.', ready: true },
  { path: '/takvim', label: 'Takvim', icon: '📅', phase: 'Aşama 2', description: 'Günlük, haftalık ve aylık görünüm, etkinlikler ve çakışma tespiti.', ready: true },
  { path: '/aliskanliklar', label: 'Alışkanlıklar', icon: '🔁', phase: 'Aşama 2', description: 'Günlük takip, seriler ve tamamlanma oranları.', ready: true },
  { path: '/egitim', label: 'Eğitim (TYT/AYT)', icon: '📚', phase: 'Aşama 3', description: 'Dersler, konular, çalışma oturumları ve deneme netleri.', ready: true },
  { path: '/finans', label: 'Finans', icon: '💰', phase: 'Aşama 3', description: 'Gelir, gider, bütçe ve birikim hedefleri.', ready: true },
  { path: '/spor', label: 'Spor', icon: '🏋️', phase: 'Aşama 3', description: 'Antrenman programları, setler ve ilerleme.', ready: true },
  { path: '/satranc', label: 'Satranç', icon: '♟️', phase: 'Aşama 3', description: 'Rating takibi, maç kayıtları ve analiz notları.', ready: true },
  { path: '/notlar', label: 'Notlar ve günlük', icon: '📝', phase: 'Aşama 3', description: 'Notlar, günlük yazıları, etiketler ve arama.', ready: true },
  { path: '/hedefler', label: 'Hedefler ve projeler', icon: '🎯', phase: 'Aşama 3', description: 'Kısa ve uzun vadeli hedefler, proje takibi.', ready: true },
  { path: '/raporlar', label: 'Raporlar', icon: '📊', phase: 'Aşama 4', description: 'Tüm modüllerden gerçek verilerle günlük, haftalık, aylık raporlar.' },
];
