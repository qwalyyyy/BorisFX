import { useState, useEffect } from "react";
import { socket } from "../socket/socket";
import { getAvatarColor, getInitials } from "../utils/helpers";
import "../styles/playerbar.css";

const AVAILABLE_REACTIONS = ["👍", "🔥", "😂", "👏", "😮", "❤️", "🎉", "👎"];

/**
 * Компонент анимации реакции (улетает вверх волной)
 */
function ReactionAnimation({ emoji, onComplete }) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 2000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="reaction-floating">
      {emoji}
    </div>
  );
}

/**
 * Карточка игрока
 */
function PlayerCard({
  player,
  isHost,
  isSelf,
  roomId,
  scoresByPlayer,
  activeTeam,
  showScores,
  showActiveTeam,
  canToggleReady,
  currentReaction,
  onTriggerReaction,
}) {
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [showAnimation, setShowAnimation] = useState(false);
  const [animationEmoji, setAnimationEmoji] = useState(null);

  const displayName = player.name?.trim() || `Игрок ${String(player.id).slice(0, 6)}`;
  const initials = getInitials(displayName);
  const avatarUrl = player.avatar?.trim() || "";
  const hasAvatar = avatarUrl.length > 0;
  const score = scoresByPlayer[player.id] ?? 0;
  const isReady = !!player.ready;
  const isActive = showActiveTeam && activeTeam?.playerIds?.includes?.(player.id);

  // Запуск анимации при новой реакции
  useEffect(() => {
    if (currentReaction) {
      setAnimationEmoji(currentReaction);
      setShowAnimation(true);
      
      // Автоматически скрываем анимацию через 2 секунды
      const timer = setTimeout(() => {
        setShowAnimation(false);
        setAnimationEmoji(null);
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [currentReaction]);

  const handleReactionSelect = (emoji) => {
    if (emoji) {
      onTriggerReaction(emoji);
    }
    setShowReactionPicker(false);
  };

  const handleAnimationComplete = () => {
    setShowAnimation(false);
    setAnimationEmoji(null);
  };

  return (
    <div
      className={`player-card
        ${isHost ? "is-host" : ""}
        ${isActive ? "is-active" : ""}
        ${isSelf ? "is-self" : ""}`}
      title={isSelf ? "Это вы" : displayName}
    >
      <div className="player-avatar-container">
        {/* Анимация улетающей реакции */}
        {showAnimation && animationEmoji && (
          <ReactionAnimation
            emoji={animationEmoji}
            onComplete={handleAnimationComplete}
          />
        )}

        <div
          className="player-avatar"
          style={!hasAvatar ? { backgroundColor: getAvatarColor(player.id) } : undefined}
        >
          {hasAvatar ? (
            <img
              src={avatarUrl}
              alt={`Аватар ${displayName}`}
              onError={(e) => {
                e.target.style.display = "none";
                e.target.nextSibling.style.display = "flex";
              }}
              loading="lazy"
            />
          ) : null}

          <span className="avatar-fallback" style={{ display: hasAvatar ? "none" : "flex" }}>
            {initials}
          </span>

          {isHost && <span className="host-badge" title="Ведущий">Host</span>}
        </div>

        {/* Кнопка выбора реакции */}
        {isSelf && (
          <div className="reaction-picker-wrapper">
            <button
              type="button"
              className="reaction-picker-toggle"
              onClick={() => setShowReactionPicker(!showReactionPicker)}
              title="Выбрать эмоцию"
            >
              😊
            </button>

            {showReactionPicker && (
              <div className="reaction-picker-dropdown">
                {AVAILABLE_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className="reaction-picker-option"
                    onClick={() => handleReactionSelect(emoji)}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="player-info">
        <div className="player-name" title={displayName}>
          {displayName}
          {isSelf && <span className="you-badge">(вы)</span>}
        </div>

        {showScores && (
          <div className="player-score">
            <span className="score-label">Очки:</span>
            <strong>{score}</strong>
          </div>
        )}

        {!isHost && (
          <div className="player-ready-status">
            {canToggleReady && isSelf ? (
              <button
                type="button"
                className={`ready-button ${isReady ? "ready" : "waiting"}`}
                onClick={() =>
                  socket.emit("set-ready", { roomId, ready: !isReady })
                }
              >
                {isReady ? "Готов ✓" : "Не готов"}
              </button>
            ) : (
              <span className={`ready-indicator ${isReady ? "ready" : "waiting"}`}>
                {isReady ? "Готов" : "Ожидание"}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Панель хоста (отдельно вверху слева)
 */
function HostPanel({ hostPlayer, currentUserId, roomId, reactionsByPlayer, onTriggerReaction }) {
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [showAnimation, setShowAnimation] = useState(false);
  const [animationEmoji, setAnimationEmoji] = useState(null);

  const currentReaction = reactionsByPlayer[hostPlayer.id];

  // Запуск анимации при новой реакции
  useEffect(() => {
    if (currentReaction) {
      setAnimationEmoji(currentReaction);
      setShowAnimation(true);
      
      const timer = setTimeout(() => {
        setShowAnimation(false);
        setAnimationEmoji(null);
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [currentReaction]);

  const sendReaction = (emoji) => {
    if (emoji) {
      onTriggerReaction(emoji);
    }
    setShowReactionPicker(false);
  };

  const handleAnimationComplete = () => {
    setShowAnimation(false);
    setAnimationEmoji(null);
  };

  return (
    <div className="host-panel">
      <div className="host-panel-header">
        <span className="host-panel-title">🎮 Ведущий</span>
      </div>
      <div className="host-panel-content">
        <div className="host-player-wrapper">
          <div className="player-card is-host">
            <div className="player-avatar-container">
              {/* Анимация улетающей реакции */}
              {showAnimation && animationEmoji && (
                <ReactionAnimation
                  emoji={animationEmoji}
                  onComplete={handleAnimationComplete}
                />
              )}

              <div
                className="player-avatar"
                style={!hostPlayer.avatar ? { backgroundColor: getAvatarColor(hostPlayer.id) } : undefined}
              >
                {hostPlayer.avatar ? (
                  <img
                    src={hostPlayer.avatar}
                    alt={`Аватар ${hostPlayer.name}`}
                    onError={(e) => {
                      e.target.style.display = "none";
                      e.target.nextSibling.style.display = "flex";
                    }}
                    loading="lazy"
                  />
                ) : null}

                <span className="avatar-fallback" style={{ display: hostPlayer.avatar ? "none" : "flex" }}>
                  {getInitials(hostPlayer.name)}
                </span>

                <span className="host-badge" title="Ведущий">Host</span>
              </div>

              {currentUserId === hostPlayer.id && (
                <div className="reaction-picker-wrapper host">
                  <button
                    type="button"
                    className="reaction-picker-toggle"
                    onClick={() => setShowReactionPicker(!showReactionPicker)}
                    title="Выбрать эмоцию"
                  >
                    😊
                  </button>

                  {showReactionPicker && (
                    <div className="reaction-picker-dropdown">
                      {AVAILABLE_REACTIONS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          className="reaction-picker-option"
                          onClick={() => sendReaction(emoji)}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="player-info">
              <div className="player-name">
                {hostPlayer.name?.trim() || `Игрок ${String(hostPlayer.id).slice(0, 6)}`}
                {currentUserId === hostPlayer.id && <span className="you-badge">(вы)</span>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Панель игроков
 */
function PlayersPanel({
  players,
  host,
  currentUserId,
  roomId,
  scoresByPlayer,
  activeTeam,
  showScores,
  showActiveTeam,
  canToggleReady,
  reactionsByPlayer,
  onTriggerReaction,
}) {
  const otherPlayers = players.filter((p) => p?.id && p.id !== host);

  return (
    <div className="players-panel">
      <div className="players-panel-header">
        <span className="players-panel-title">👥 Игроки</span>
        <span className="players-count">{otherPlayers.length}</span>
      </div>
      <div className="players-grid">
        {otherPlayers.map((player) => (
          <PlayerCard
            key={player.id}
            player={player}
            isHost={false}
            isSelf={currentUserId === player.id}
            roomId={roomId}
            scoresByPlayer={scoresByPlayer}
            activeTeam={activeTeam}
            showScores={showScores}
            showActiveTeam={showActiveTeam}
            canToggleReady={canToggleReady}
            currentReaction={reactionsByPlayer[player.id]}
            onTriggerReaction={(emoji) => onTriggerReaction(player.id, emoji)}
          />
        ))}
        {otherPlayers.length === 0 && (
          <div className="no-players-message">
            В комнате пока нет игроков
          </div>
        )}
      </div>
    </div>
  );
}

export default function PlayerBar({
  players = [],
  host,
  roomId,
  scoresByPlayer = {},
  activeTeam = null,
  showScores = false,
  showActiveTeam = false,
  reactionsByPlayer = {},
  canToggleReady = true,
}) {
  const currentUserId = socket.id;
  const hostPlayer = players.find((p) => p?.id === host) || null;

  // Триггер реакции (отправка на сервер)
  const triggerReaction = (playerId, emoji) => {
    if (!roomId) return;
    socket.emit("player-reaction", { roomId, playerId, emoji });
  };

  if (!players || players.length === 0) {
    return (
      <div className="players-bar">
        <div className="no-players">В комнате пока никого нет</div>
      </div>
    );
  }

  return (
    <div className="players-bar-layout">
      {/* Хост отдельно вверху слева */}
      {hostPlayer && (
        <HostPanel
          hostPlayer={hostPlayer}
          currentUserId={currentUserId}
          roomId={roomId}
          reactionsByPlayer={reactionsByPlayer}
          onTriggerReaction={triggerReaction}
        />
      )}

      {/* Остальные игроки */}
      <PlayersPanel
        players={players}
        host={host}
        currentUserId={currentUserId}
        roomId={roomId}
        scoresByPlayer={scoresByPlayer}
        activeTeam={activeTeam}
        showScores={showScores}
        showActiveTeam={showActiveTeam}
        canToggleReady={canToggleReady}
        reactionsByPlayer={reactionsByPlayer}
        onTriggerReaction={triggerReaction}
      />
    </div>
  );
}
