import GameBoard from "../../components/GameBoard";
import CountdownOverlay from "./CountdownOverlay";

/**
 * Контент игровой доски
 */
export default function BoardContent({
  game,
  screen,
  countdown,
  openQuestion,
  usedQuestions,
  unlockedCategories,
  gameMode,
  isHost,
  startGameWithCountdown,
  setScreen,
}) {
  if (countdown !== null) {
    return <CountdownOverlay countdown={countdown} />;
  }

  if (!game) {
    return (
      <div className="empty-board">
        <h2>Игра не выбрана</h2>
        <p>Ведущий должен выбрать игру</p>
        {isHost && (
          <div className="host-actions">
            <button className="main-button" onClick={() => setScreen("load")}>
              Загрузить игру
            </button>
            <button className="main-button" onClick={() => setScreen("constructor")}>
              Конструктор
            </button>
          </div>
        )}
      </div>
    );
  }

  if (screen === "ready-to-start") {
    return (
      <div className="empty-board">
        <h2>Игра готова</h2>
        <p>Нажмите «Запустить игру», чтобы начать</p>
        {isHost ? (
          <div className="host-actions">
            <button className="main-button large" onClick={startGameWithCountdown}>
              Запустить игру
            </button>
            <button className="main-button secondary" onClick={() => setScreen("menu")}>
              Вернуться
            </button>
          </div>
        ) : (
          <p className="waiting-text">Ожидаем, пока ведущий запустит игру...</p>
        )}
      </div>
    );
  }

  if (screen === "playing") {
    return (
      <GameBoard
        game={game}
        openQuestion={openQuestion}
        used={usedQuestions}
        unlockedCategories={gameMode === "training" ? unlockedCategories : []}
        isHost={isHost}
      />
    );
  }

  return null;
}
