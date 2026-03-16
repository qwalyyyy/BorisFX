import "../styles/menu.css";

export default function Menu({ navigate }) {
  return (
    <div className="menu">
      <div className="content">
        <h1 className="title">QuizHub</h1>

        <p className="subtitle">
          Викторина онлайн
        </p>

        <div className="buttons">
          <button
            className="btn primary"
            onClick={() => navigate("join", { host: true })}
          >
            Создать игру
          </button>

          <button
            className="btn secondary"
            onClick={() => navigate("join", { host: false })}
          >
            Присоединиться
          </button>
        </div>
      </div>
    </div>
  );
}