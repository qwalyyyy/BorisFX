/**
 * Компонент переключения темы
 */
export function ThemeToggle({ theme, setTheme }) {
  const themes = [
    { id: "dark", label: "Dark" },
    { id: "cyber", label: "Cyber" },
    { id: "noir", label: "Noir" },
  ];

  return (
    <div className="theme-toggle">
      {themes.map((t) => (
        <button
          key={t.id}
          type="button"
          className={`theme-toggle-btn ${theme === t.id ? "active" : ""}`}
          onClick={() => setTheme(t.id)}
          title={`Переключить на тему ${t.label}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
