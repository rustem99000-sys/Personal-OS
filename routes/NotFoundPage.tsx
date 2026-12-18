import { Link } from 'react-router-dom';
import { EmptyState } from '../ui/EmptyState';

export default function NotFoundPage() {
  return (
    <main className="auth-wrap" id="main">
      <div className="card">
        <EmptyState
          title="Sayfa bulunamadı"
          description="Aradığın sayfa yok veya taşınmış olabilir."
          action={<Link to="/" className="btn btn-primary">Ana sayfaya dön</Link>}
        />
      </div>
    </main>
  );
}
