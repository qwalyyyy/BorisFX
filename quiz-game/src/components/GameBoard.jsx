import "../styles/game.css";

export default function GameBoard({
  game,
  openQuestion,
  used = [],
  unlockedCategories = [],
  isHost = false,
}) {
  if (!game?.categories) {
    return (
      <div className="game-board-empty">
        <h2>Игра не загружена</h2>
      </div>
    );
  }

  const getGlobalIndex = (catIndex, qIndex) => {
    let index = 0;

    for (let i = 0; i < catIndex; i++) {
      index += game.categories[i]?.questions?.length || 0;
    }

    return index + qIndex;
  };

  const isCategoryUnlocked = (catIndex) => {
    if (!unlockedCategories?.length) return true;
    return unlockedCategories.includes(catIndex);
  };

  return (
    <div className="game-board">
      {game.categories.map((category, catIndex) => {
        const unlocked = isCategoryUnlocked(catIndex);

        return (
          <div
            key={catIndex}
            className={`category-card ${!unlocked ? "category-locked" : ""}`}
          >
            <div className="category-title">
              {category.name || `Раздел ${catIndex + 1}`}
            </div>

            <div className="questions-grid">
              {(category.questions || []).map((q, qIndex) => {
                const globalIndex = getGlobalIndex(catIndex, qIndex);
                const usedQuestion = used.includes(globalIndex);

                const price =
                  q.price !== undefined
                    ? Number(q.price)
                    : (qIndex + 1) * 100;

                return (
                  <button
                    key={qIndex}
                    disabled={!isHost || usedQuestion || !unlocked}
                    className={`question-card ${
                      usedQuestion ? "used" : ""
                    } ${!isHost ? "disabled-by-host" : ""}`}
                    onClick={() =>
                      openQuestion(q, globalIndex, catIndex, qIndex)
                    }
                    title={!isHost ? "Только ведущий может выбирать вопросы" : undefined}
                  >
                    <span className="question-value">{price}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}