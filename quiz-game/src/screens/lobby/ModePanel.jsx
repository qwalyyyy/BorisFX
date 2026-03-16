/**
 * Панель выбора режима игры и команд
 */
export default function ModePanel({
  gameMode,
  setGameMode,
  teamMode,
  setTeamMode,
  game,
  setUnlockedCategories,
}) {
  return (
    <div className="mode-panel">
      <div className="mode-group">
        <span className="mode-label">Режим игры:</span>
        <button
          type="button"
          className={`mode-btn ${gameMode === "classic" ? "active" : ""}`}
          onClick={() => {
            setGameMode("classic");
            setUnlockedCategories([]);
          }}
        >
          Викторина
        </button>
        <button
          type="button"
          className={`mode-btn ${gameMode === "training" ? "active" : ""}`}
          onClick={() => {
            setGameMode("training");
            if (game?.categories?.length) {
              setUnlockedCategories([0]);
            }
          }}
        >
          Обучалка
        </button>
      </div>

      <div className="mode-group">
        <span className="mode-label">Команды:</span>
        <button
          type="button"
          className={`mode-btn ${teamMode === "solo" ? "active" : ""}`}
          onClick={() => setTeamMode("solo")}
        >
          Solo
        </button>
        <button
          type="button"
          className={`mode-btn ${teamMode === "duo" ? "active" : ""}`}
          onClick={() => setTeamMode("duo")}
        >
          Duo
        </button>
        <button
          type="button"
          className={`mode-btn ${teamMode === "squad" ? "active" : ""}`}
          onClick={() => setTeamMode("squad")}
        >
          Squad
        </button>
      </div>
    </div>
  );
}
