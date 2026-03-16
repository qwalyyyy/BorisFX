import { useState, useEffect, useCallback, useRef } from "react";
import { socket } from "../socket/socket";
import GameBoard from "../components/GameBoard";
import PlayerBar from "../components/PlayerBar";
import Sidebar from "../components/Sidebar";
import Constructor from "./Constructor";
import LoadGame from "./LoadGame";
import QuestionModal from "./lobby/QuestionModal";
import BoardContent from "./lobby/BoardContent";
import ModePanel from "./lobby/ModePanel";
import CountdownOverlay from "./lobby/CountdownOverlay";
import "../styles/lobby.css";

const Icons = {
  Gamepad: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="6" y1="12" x2="10" y2="12" />
      <line x1="8" y1="10" x2="8" y2="14" />
      <line x1="15" y1="13" x2="15.01" y2="13" />
      <line x1="18" y1="11" x2="18.01" y2="11" />
      <rect x="2" y="6" width="20" height="12" rx="2" />
    </svg>
  ),
  Users: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Target: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  ),
};

export default function Lobby({
  initialGame,
  initialIsHost,
  initialRoomId = null,
  initialPlayers = null,
  initialHost = null,
}) {
  const [players, setPlayers] = useState(Array.isArray(initialPlayers) ? initialPlayers : []);
  const [host, setHost] = useState(initialHost ?? null);
  const [roomId, setRoomId] = useState(initialRoomId);
  const [game, setGame] = useState(initialGame || null);
  const [usedQuestions, setUsedQuestions] = useState([]);
  const [screen, setScreen] = useState("menu");
  const [countdown, setCountdown] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);

  const [teamMode, setTeamMode] = useState("solo");
  const [gameMode, setGameMode] = useState("classic");
  const [teams, setTeams] = useState([]);
  const [currentTeamIndex, setCurrentTeamIndex] = useState(0);
  const [unlockedCategories, setUnlockedCategories] = useState([]);
  const [playerReactions, setPlayerReactions] = useState({});

  const countdownTimerRef = useRef(null);

  const runCountdownThenPlay = useCallback(() => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdown(3);
    countdownTimerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev === 3) return 2;
        if (prev === 2) return 1;
        if (prev === 1) {
          if (countdownTimerRef.current) {
            clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          setTimeout(() => {
            setCountdown("GO");
            setTimeout(() => {
              setScreen("playing");
              setCountdown(null);
            }, 900);
          }, 1000);
          return 1;
        }
        return prev;
      });
    }, 1000);
  }, []);

  useEffect(() => {
    const handlePlayersUpdate = (data) => {
      if (!data) return;
      setPlayers(Array.isArray(data.players) ? data.players : []);
      if (data.host != null) setHost(data.host);
      if (data.roomId != null) setRoomId(data.roomId);
    };

    socket.on("players-update", handlePlayersUpdate);

    if (roomId) {
      socket.emit("get-room-state");
    }

    socket.on("game-started", (data) => {
      if (data?.game) setGame(data.game);
      if (data?.players) setPlayers(Array.isArray(data.players) ? data.players : []);
      if (data?.host != null) setHost(data.host);
      runCountdownThenPlay();
    });

    const handlePlayerReaction = (payload) => {
      if (!payload.emoji) {
        setPlayerReactions((prev) => {
          const next = { ...prev };
          delete next[payload.playerId];
          return next;
        });
      } else {
        setPlayerReactions((prev) => ({
          ...prev,
          [payload.playerId]: payload.emoji,
        }));
        setTimeout(() => {
          setPlayerReactions((prev) => {
            const next = { ...prev };
            delete next[payload.playerId];
            return next;
          });
        }, 2000);
      }
    };

    socket.on("player-reaction", handlePlayerReaction);
    socket.on("player-reaction-clear", (payload) => {
      setPlayerReactions((prev) => {
        const next = { ...prev };
        delete next[payload.playerId];
        return next;
      });
    });

    return () => {
      socket.off("players-update", handlePlayersUpdate);
      socket.off("game-started");
      socket.off("player-reaction", handlePlayerReaction);
      socket.off("player-reaction-clear");
    };
  }, [runCountdownThenPlay, roomId]);

  const isHost = initialIsHost === true || socket.id === host;

  const buildTeams = useCallback((playersList, mode) => {
    if (!playersList || !playersList.length) return [];
    if (mode === "solo") {
      return playersList.map((p) => ({
        id: p.id,
        name: p.name || "Игрок",
        playerIds: [p.id],
        score: 0,
      }));
    }
    const teamCount = mode === "duo" ? 2 : 3;
    const baseNames = mode === "duo" ? ["Team A", "Team B"] : ["Team 1", "Team 2", "Team 3"];
    const result = Array.from({ length: teamCount }, (_, i) => ({
      id: `team-${i}`,
      name: baseNames[i],
      playerIds: [],
      score: 0,
    }));
    playersList.forEach((p, idx) => {
      const teamIdx = idx % teamCount;
      result[teamIdx].playerIds.push(p.id);
    });
    return result;
  }, []);

  useEffect(() => {
    const next = buildTeams(players, teamMode);
    setTeams(next);
    setCurrentTeamIndex(0);
  }, [players, teamMode, buildTeams]);

  const activeTeam = teams.length > 0 ? teams[currentTeamIndex % teams.length] : null;

  const scoresByPlayer = teams.reduce((acc, team) => {
    team.playerIds.forEach((playerId) => {
      acc[playerId] = (acc[playerId] || 0) + (team.score || 0);
    });
    return acc;
  }, {});

  const allReady = players.length > 0 && players.every((p) => p.ready || p.id === host);
  const isPlaying = screen === "playing";

  const copyLink = () => {
    if (!roomId) return;
    const link = `${window.location.origin}/?room=${roomId}`;
    navigator.clipboard.writeText(link).then(() => alert("Ссылка скопирована!")).catch(() => alert("Не удалось скопировать"));
  };

  const openQuestion = useCallback((question, globalIndex, catIndex, qIndex) => {
    setCurrentQuestion({ question, globalIndex, catIndex, qIndex });
  }, []);

  const closeQuestion = useCallback(() => {
    setCurrentQuestion(null);
  }, []);

  const startGameWithCountdown = (loadedGame = null) => {
    const gameToUse = loadedGame ?? game;
    if (!isHost || !gameToUse) { alert("Загрузите игру!"); return; }
    if (!allReady) { alert("Игроки не готовы!"); return; }
    if (roomId) socket.emit("start-game");
  };

  const handleQuestionResult = useCallback((correct, meta) => {
    if (!game || !meta) return;
    const { catIndex, qIndex } = meta;
    if (correct && teams.length) {
      const q = game.categories?.[catIndex]?.questions?.[qIndex] || {};
      const price = Number(q.price) || 100;
      setTeams((prev) => prev.map((t, idx) => idx === currentTeamIndex ? { ...t, score: t.score + price } : t));
    }
    if (correct && gameMode === "training") {
      const nextIndex = catIndex + 1;
      if (game.categories && game.categories[nextIndex] && !unlockedCategories.includes(nextIndex)) {
        setUnlockedCategories((prev) => [...prev, nextIndex]);
      }
    }
    if (teams.length) setCurrentTeamIndex((i) => (i + 1) % teams.length);
  }, [game, teams.length, currentTeamIndex, gameMode, unlockedCategories]);

  if (screen === "constructor") {
    return <Constructor goBack={() => setScreen("menu")} setGame={(newGame) => {
      setGame(newGame);
      if (roomId) socket.emit("set-game", newGame);
      setUnlockedCategories(gameMode === "training" && newGame?.categories?.length ? [0] : []);
      setScreen("ready-to-start");
    }} />;
  }

  if (screen === "load") {
    return <LoadGame goBack={() => setScreen("menu")} setGame={(newGame) => {
      setGame(newGame);
      if (roomId) socket.emit("set-game", newGame);
      setUnlockedCategories(gameMode === "training" && newGame?.categories?.length ? [0] : []);
      setScreen("ready-to-start");
    }} start={startGameWithCountdown} />;
  }

  return (
    <div className="lobby">
      {/* Фоновые эффекты */}
      <div className="lobby-bg-effect lobby-bg-1" />
      <div className="lobby-bg-effect lobby-bg-2" />

      {/* Верхняя панель */}
      {isHost && !isPlaying && countdown === null && (
        <div className="lobby-top-bar">
          <ModePanel
            gameMode={gameMode}
            setGameMode={setGameMode}
            teamMode={teamMode}
            setTeamMode={setTeamMode}
            game={game}
            setUnlockedCategories={setUnlockedCategories}
          />
          <div className="game-info-bar">
            <div className="info-item">
              <Icons.Gamepad />
              <span>{game?.title || "Нет игры"}</span>
            </div>
            <div className="info-item">
              <Icons.Users />
              <span>{players.length} игроков</span>
            </div>
            {gameMode === "training" && (
              <div className="info-item">
                <Icons.Target />
                <span>Тренировка</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Контент */}
      <div className="lobby-content">
        <div className="lobby-game-area">
          <div className="board-wrapper">
            <BoardContent
              game={game}
              screen={screen}
              setScreen={setScreen}
              countdown={countdown}
              openQuestion={openQuestion}
              usedQuestions={usedQuestions}
              unlockedCategories={unlockedCategories}
              gameMode={gameMode}
              isHost={isHost}
              startGameWithCountdown={startGameWithCountdown}
            />
          </div>
        </div>
        <Sidebar roomId={roomId} copyLink={copyLink} isHost={isHost} />
      </div>

      {/* Игроки */}
      <PlayerBar
        players={players}
        host={host}
        roomId={roomId}
        scoresByPlayer={scoresByPlayer}
        activeTeam={activeTeam}
        showScores={isPlaying}
        showActiveTeam={isPlaying}
        reactionsByPlayer={playerReactions}
        canToggleReady={!isPlaying}
      />

      {/* Вопрос */}
      {currentQuestion && (
        <QuestionModal
          question={currentQuestion.question}
          globalIndex={currentQuestion.globalIndex}
          catIndex={currentQuestion.catIndex}
          qIndex={currentQuestion.qIndex}
          onMarkUsed={(idx) => setUsedQuestions((prev) => [...prev, idx])}
          onResult={handleQuestionResult}
          onClose={() => setCurrentQuestion(null)}
        />
      )}

      {/* GO */}
      {countdown !== null && <CountdownOverlay countdown={countdown} />}
    </div>
  );
}
