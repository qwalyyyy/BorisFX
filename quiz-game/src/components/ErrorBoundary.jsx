import { Component } from "react";

/**
 * Компонент отображения ошибки
 */
export function ErrorFallback({ error, onBack }) {
  return (
    <div className="screen" style={{ padding: 24, textAlign: "center" }}>
      <div className="join-card" style={{ maxWidth: 420 }}>
        <h2>Что-то пошло не так</h2>
        <p style={{ color: "var(--text-dim)", marginBottom: 20 }}>
          {error?.message || "Неизвестная ошибка"}
        </p>
        <button type="button" className="btn-primary" onClick={onBack}>
          Вернуться в меню
        </button>
      </div>
    </div>
  );
}

/**
 * Error Boundary для перехвата ошибок рендеринга
 */
export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(err, info) {
    console.error("ErrorBoundary:", err, info);
  }

  render() {
    if (this.state.error) {
      const Fallback = this.props.fallback;
      return Fallback ? (
        <Fallback error={this.state.error} onBack={this.props.onBack} />
      ) : null;
    }
    return this.props.children;
  }
}
