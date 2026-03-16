import { useState, useEffect, useCallback } from "react";
import { ThemeToggle } from "./components/ThemeToggle";
import { ErrorBoundary, ErrorFallback } from "./components/ErrorBoundary";
import Menu from "./screens/Menu";
import Join from "./screens/Join";
import Lobby from "./screens/Lobby";

export default function App() {
  const [screen, setScreen] = useState("menu");
  const [screenData, setScreenData] = useState({});
  const [currentGame, setCurrentGame] = useState(null);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("quiz-theme") || "dark";
    } catch {
      return "dark";
    }
  });

  useEffect(() => {
    try {
      document.documentElement.setAttribute("data-theme", theme);
      localStorage.setItem("quiz-theme", theme);
    } catch {}
  }, [theme]);

  // авто-вход по ссылке ?room= — только при первой загрузке
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const roomFromLink = params.get("room");
      if (!roomFromLink) return;
      setScreen("join");
      setScreenData({
        host: false,
        roomCode: String(roomFromLink).toUpperCase().trim(),
      });
    } catch (err) {
      console.warn("URL parse error:", err);
    }
  }, []);

  const goBack = useCallback(() => {
    setScreen("menu");
    setScreenData({});
  }, []);

  const navigate = useCallback((page, data = {}) => {
    setScreen(page);
    setScreenData(typeof data === "object" && data !== null ? data : {});
    if (data?.game) {
      setCurrentGame(data.game);
    }
  }, []);

  let content = null;
  if (screen === "lobby") {
    content = (
      <Lobby
        initialGame={currentGame}
        initialIsHost={screenData?.isHost === true}
        initialRoomId={screenData?.roomId ?? null}
        initialPlayers={screenData?.players ?? null}
        initialHost={screenData?.host ?? null}
      />
    );
  } else if (screen === "join") {
    content = (
      <Join
        key="join"
        host={screenData?.host === true}
        initialRoom={screenData?.roomCode != null ? String(screenData.roomCode) : ""}
        goBack={goBack}
        start={(data) => navigate("lobby", data)}
      />
    );
  } else {
    content = <Menu key="menu" navigate={navigate} />;
  }

  return (
    <div className="app-shell">
      <ThemeToggle theme={theme} setTheme={setTheme} />
      <div className="app-content">
        <ErrorBoundary key={screen} fallback={ErrorFallback} onBack={goBack}>
          {content}
        </ErrorBoundary>
      </div>
    </div>
  );
}
