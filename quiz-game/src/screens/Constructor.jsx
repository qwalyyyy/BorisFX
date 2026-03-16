import { useState, useEffect } from "react";
import "../styles/constructor.css";

// Безопасное глубокое копирование
const safeClone = (obj) => {
  try {
    return structuredClone ? structuredClone(obj) : JSON.parse(JSON.stringify(obj));
  } catch {
    return JSON.parse(JSON.stringify(obj));
  }
};

// Миграция старой структуры
const migrateGame = (data) => {
  if (!data || typeof data !== "object") {
    return { title: "Новая игра", categories: [] };
  }

  return {
    title: data.title || "Новая игра",
    categories: (Array.isArray(data.categories) ? data.categories : []).map((cat) => ({
      name: cat?.name || "Новый раздел",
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
};

export default function Constructor({ goBack, setGame: onUseGame }) {
  const [game, setGame] = useState(() => {
    try {
      const saved = localStorage.getItem("quiz-draft");
      if (saved) return migrateGame(JSON.parse(saved));
    } catch (e) {
      console.error("Ошибка загрузки черновика:", e);
    }
    return { title: "Новая игра", categories: [] };
  });

  const [selected, setSelected] = useState(null); // { cat: number, q: number }

  // Автосохранение в localStorage
  useEffect(() => {
    try {
      localStorage.setItem("quiz-draft", JSON.stringify(game));
    } catch (e) {
      console.warn("Ошибка сохранения черновика:", e);
    }
  }, [game]);

  // ─── Разделы ───
  const addSection = () => {
    setGame((prev) => ({
      ...prev,
      categories: [...prev.categories, { name: "Новый раздел", questions: [] }],
    }));
  };

  const updateSectionName = (catIndex, name) => {
    setGame((prev) => {
      const copy = safeClone(prev);
      copy.categories[catIndex].name = name.trim();
      return copy;
    });
  };

  const removeSection = (catIndex) => {
    if (!window.confirm("Удалить раздел и все вопросы в нём?")) return;
    setGame((prev) => {
      const copy = safeClone(prev);
      copy.categories.splice(catIndex, 1);
      return copy;
    });
    setSelected(null);
  };

  // ─── Вопросы ───
  const addQuestion = (catIndex) => {
    setGame((prev) => {
      const copy = safeClone(prev);
      copy.categories[catIndex].questions.push({
        situation: { title: "", description: "", image: "" },
        question: "",
        answer: "",
        explanation: { title: "", text: "", image: "" },
        time: 30,
        price: 100,
      });
      return copy;
    });
  };

  const removeQuestion = (catIndex, qIndex) => {
    if (!window.confirm("Удалить вопрос?")) return;
    setGame((prev) => {
      const copy = safeClone(prev);
      copy.categories[catIndex].questions.splice(qIndex, 1);
      return copy;
    });
    if (selected?.cat === catIndex && selected?.q === qIndex) {
      setSelected(null);
    }
  };

  const selectQuestion = (cat, q) => setSelected({ cat, q });

  // ─── Обновление полей ───
  const updateField = (section, field, value) => {
    if (!selected) return;

    setGame((prev) => {
      const copy = safeClone(prev);
      const q = copy.categories?.[selected.cat]?.questions?.[selected.q];
      if (!q) return prev;

      if (section === "situation") {
        q.situation[field] = value;
      } else if (section === "explanation") {
        q.explanation[field] = value;
      } else if (field === "time") {
        q[field] = Math.max(5, Math.min(180, Number(value) || 30));
      } else if (field === "price") {
        q[field] = Math.max(10, Number(value) || 100);
      } else {
        q[field] = value;
      }

      return copy;
    });
  };

  // ─── Скачивание / Загрузка ───
  const download = () => {
    const blob = new Blob([JSON.stringify(game, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(game.title.trim().replace(/\s+/g, "_") || "quiz")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileLoad = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        const migrated = migrateGame(data);
        setGame(migrated);
        setSelected(null);
      } catch (err) {
        alert(`Ошибка загрузки JSON:\n${err.message}\n\nПроверьте структуру на jsonformatter.org`);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const currentQuestion =
    selected && game.categories?.[selected.cat]?.questions?.[selected.q];

  return (
    <div className="constructor">
      <header className="top-bar glass">
        <input
          className="title-input"
          value={game.title}
          onChange={(e) => setGame((p) => ({ ...p, title: e.target.value }))}
          placeholder="Название игры..."
        />

        <div className="actions">
          <button className="btn primary" onClick={addSection}>
            + Раздел
          </button>
          <button className="btn" onClick={download}>
            Скачать JSON
          </button>
          <label className="btn load-btn">
            Загрузить
            <input type="file" accept=".json" onChange={handleFileLoad} />
          </label>
          {typeof onUseGame === "function" && game.categories?.length > 0 && (
            <button
              className="btn primary"
              onClick={() => onUseGame(migrateGame(game))}
            >
              Использовать игру
            </button>
          )}
          <button className="btn back" onClick={goBack}>
            Назад
          </button>
        </div>
      </header>

      <div className="workspace">
        {/* Левая панель — список разделов и вопросов */}
        <aside className="sidebar glass">
          {game.categories.length === 0 ? (
            <div className="empty-state">
              <p>Добавьте первый раздел</p>
              <button className="btn primary small" onClick={addSection}>
                + Создать раздел
              </button>
            </div>
          ) : (
            game.categories.map((cat, catIdx) => (
              <div key={catIdx} className="category-block">
                <div className="cat-header">
                  <input
                    value={cat.name}
                    onChange={(e) => updateSectionName(catIdx, e.target.value)}
                    placeholder="Название раздела..."
                  />
                  <button
                    className="del-btn"
                    onClick={() => removeSection(catIdx)}
                    title="Удалить раздел"
                  >
                    ×
                  </button>
                </div>

                <button
                  className="add-q-btn"
                  onClick={() => addQuestion(catIdx)}
                >
                  + Добавить вопрос
                </button>

                <div className="questions">
                  {cat.questions.length === 0 ? (
                    <div className="no-q">Пока нет вопросов</div>
                  ) : (
                    cat.questions.map((q, qIdx) => {
                      const isActive = selected?.cat === catIdx && selected?.q === qIdx;
                      const preview = q.question?.trim()
                        ? q.question.substring(0, 45) + (q.question.length > 45 ? "…" : "")
                        : "Без текста вопроса";

                      return (
                        <div
                          key={qIdx}
                          className={`question-item ${isActive ? "active" : ""}`}
                          onClick={() => selectQuestion(catIdx, qIdx)}
                        >
                          <span className="q-preview">{preview}</span>
                          <button
                            className="del-btn tiny"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeQuestion(catIdx, qIdx);
                            }}
                            title="Удалить вопрос"
                          >
                            ×
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ))
          )}
        </aside>

        {/* Правая панель — редактор выбранного вопроса */}
        <main className="editor glass">
          {currentQuestion ? (
            <div className="question-form">
              <h2 className="form-title">Редактирование вопроса</h2>

              {/* Ситуация / Картинка */}
              <section className="form-group">
                <h3>Ситуация / Контекст</h3>
                <input
                  placeholder="Заголовок ситуации"
                  value={currentQuestion.situation.title}
                  onChange={(e) => updateField("situation", "title", e.target.value)}
                />
                <textarea
                  placeholder="Описание ситуации"
                  value={currentQuestion.situation.description}
                  onChange={(e) => updateField("situation", "description", e.target.value)}
                  rows={3}
                />
                <input
                  placeholder="URL картинки (опционально)"
                  value={currentQuestion.situation.image}
                  onChange={(e) => updateField("situation", "image", e.target.value)}
                />
              </section>

              {/* Основной вопрос */}
              <section className="form-group">
                <h3>Вопрос</h3>
                <textarea
                  placeholder="Текст вопроса..."
                  value={currentQuestion.question}
                  onChange={(e) => updateField(null, "question", e.target.value)}
                  rows={4}
                  required
                />
              </section>

              {/* Ответ */}
              <section className="form-group">
                <h3>Правильный ответ</h3>
                <textarea
                  placeholder="Ответ..."
                  value={currentQuestion.answer}
                  onChange={(e) => updateField(null, "answer", e.target.value)}
                  rows={3}
                  required
                />
              </section>

              {/* Пояснение */}
              <section className="form-group">
                <h3>Пояснение / Комментарий</h3>
                <input
                  placeholder="Заголовок пояснения"
                  value={currentQuestion.explanation.title}
                  onChange={(e) => updateField("explanation", "title", e.target.value)}
                />
                <textarea
                  placeholder="Текст пояснения..."
                  value={currentQuestion.explanation.text}
                  onChange={(e) => updateField("explanation", "text", e.target.value)}
                  rows={4}
                />
                <input
                  placeholder="URL картинки пояснения"
                  value={currentQuestion.explanation.image}
                  onChange={(e) => updateField("explanation", "image", e.target.value)}
                />
              </section>

              {/* Настройки */}
              <section className="form-group settings">
                <div>
                  <label>Время на ответ (сек):</label>
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={currentQuestion.time}
                    onChange={(e) => updateField(null, "time", e.target.value)}
                  />
                </div>
                <div>
                  <label>Стоимость (очки):</label>
                  <input
                    type="number"
                    min={10}
                    value={currentQuestion.price}
                    onChange={(e) => updateField(null, "price", e.target.value)}
                  />
                </div>
              </section>
            </div>
          ) : (
            <div className="empty-editor">
              <div className="center-content">
                <h3>Выберите вопрос</h3>
                <p>или создайте новый раздел и добавьте вопрос слева</p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}