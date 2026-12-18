import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface State { hasError: boolean }

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uygulama hatası:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="auth-wrap">
          <div className="card">
            <h1>Beklenmeyen bir hata oluştu</h1>
            <p>Sayfayı yenilemeyi dene. Sorun sürerse daha sonra tekrar dene.</p>
            <button className="btn btn-primary" onClick={() => window.location.reload()}>Sayfayı yenile</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
