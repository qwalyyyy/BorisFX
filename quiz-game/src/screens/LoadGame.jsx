import { useRef, useState } from "react";
import { readyGames } from "../data/readyGames";
import "../styles/load.css";

function migrateGame(data) {
  if (!data || typeof data !== "object") return { title: "Новая игра", categories: [] };
  return {
    title: data.title || "Новая игра",
    categories: (Array.isArray(data.categories) ? data.categories : []).map((cat) => ({
      name: cat?.name || "Раздел",
      questions: (Array.isArray(cat?.questions) ? cat.questions : []).map((q) => ({
        situation: q?.situation || { title: "", description: "", image: "" },
        question: q?.question || "",
        answer: q?.answer || "",
        explanation: q?.explanation || { title: "", text: "", image: "" },
        time: Number(q?.time) || 30,
        price: Number(q?.price) || 100,
      })),
    })),
  };
}

export default function LoadGame({ setGame, start, goBack }) {
  const fileInputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const startGame = (data) => {
    const game = migrateGame(data);
    setGame(game);
    if (typeof start === "function") start(game);
  };

  const load = (e) => {
    const file = e?.target?.files?.[0] || e?.dataTransfer?.files?.[0];

    if (!file || !file.name.endsWith(".json")) {
      if (file) alert("Выберите файл .json");
      return;
    }

    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);

        if (!data || !Array.isArray(data.categories)) {
          alert("Неверный формат файла игры");
          return;
        }
        startGame(data);
      } catch (err) {
        alert("Ошибка чтения JSON файла");
      }

      if (fileInputRef.current) fileInputRef.current.value = "";
      setDragOver(false);
    };

    reader.readAsText(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => setDragOver(false);

  const handleDrop = (e) => {
    e.preventDefault();
    load({ target: { files: e.dataTransfer.files } });
  };

  return (
    <div className="load-game-screen">
      <div className="load-game-card">
        <h2>Загрузить игру</h2>

        {readyGames.length > 0 && (
          <div className="ready-games-section">
            <h3>Готовые игры</h3>
            <div className="ready-games-grid">
              {readyGames.map((game, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="ready-game-btn"
                  onClick={() => startGame(game)}
                >
                  <span className="ready-game-title">{game.title}</span>
                  <span className="ready-game-meta">
                    {game.categories?.length || 0} тем · {game.categories?.reduce((acc, c) => acc + (c.questions?.length || 0), 0)} вопросов
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="load-divider">или загрузить свой файл</div>

        <p className="load-hint">Выберите файл игры в формате JSON</p>

        <label
          className={`load-upload-zone ${dragOver ? "dragover" : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={load}
          />
          <span className="load-upload-icon">📂</span>
          <span className="load-upload-text">Выбрать файл</span>
          <span className="load-upload-hint">или перетащите сюда .json</span>
        </label>

        <button type="button" className="btn-back" onClick={goBack}>
          Назад
        </button>
      </div>
    </div>
  );
}