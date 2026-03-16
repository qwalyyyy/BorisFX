import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";

const app = express();
app.use(cors());

const server = createServer(app);

const io = new Server(server, {
  cors: { origin: "*" },
  maxHttpBufferSize: 5_000_000,
});

const rooms = {}; // roomId → { host, players: [{id, name, avatar, ready}], game: null }

function createRoomCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

io.on("connection", (socket) => {
  console.log(`[connect] ${socket.id}`);

  // ─── ЧАТ ────────────────────────────────────────────────

  socket.on("chat-message", (data) => {
    const { roomId, text, ...rest } = data || {};
    if (!roomId || !rooms[roomId] || !text?.trim()) return;

    const message = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
      text: text.trim(),
      userId: socket.id,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      reactions: [],
      ...rest,
    };

    io.to(roomId).emit("chat-message", message);
  });

  socket.on("chat-reaction", ({ roomId, messageId, emoji }) => {
    const rid = roomId || socket.data?.roomId;
    if (!rid || !rooms[rid] || !messageId || !emoji) return;
    io.to(rid).emit("chat-reaction", { messageId, emoji, userId: socket.id });
  });

  // ─── Реакции на игроков ─────────────────────────────────

  socket.on("player-reaction", ({ roomId, playerId, emoji }) => {
    const rid = roomId || socket.data?.roomId;
    if (!rid || !rooms[rid]) return;

    // Если emoji === null, очищаем реакцию
    if (!emoji) {
      io.to(rid).emit("player-reaction-clear", { playerId });
      return;
    }

    // Рассылаем реакцию всем в комнате
    io.to(rid).emit("player-reaction", {
      userId: socket.id,
      playerId,
      emoji,
      timestamp: Date.now()
    });
  });

  // ─── Создание комнаты ───────────────────────────────────

  socket.on("create-room", ({ name, avatar }) => {
    const roomId = createRoomCode();

    rooms[roomId] = {
      host: socket.id,
      players: [],
      game: null, // можно будет сохранять состояние игры позже
    };

    const player = {
      id: socket.id,
      name: name?.trim() || `Игрок${socket.id.slice(0, 6)}`,
      avatar: avatar?.trim() || "",
      ready: false,
    };

    rooms[roomId].players.push(player);
    socket.data.roomId = roomId;
    socket.join(roomId);

    const payload = {
      roomId,
      host: socket.id,
      players: rooms[roomId].players,
    };
    socket.emit("room-created", payload);
    io.to(roomId).emit("players-update", payload);
  });

  // ─── Присоединение ──────────────────────────────────────

  socket.on("join-room", ({ roomId, name, avatar }) => {
    if (!roomId || !rooms[roomId]) {
      socket.emit("error-room");
      return;
    }

    let player = rooms[roomId].players.find((p) => p.id === socket.id);

    if (player) {
      player.name = name?.trim() || player.name;
      player.avatar = avatar?.trim() || player.avatar;
    } else {
      player = {
        id: socket.id,
        name: name?.trim() || `Игрок${socket.id.slice(0, 6)}`,
        avatar: avatar?.trim() || "",
        ready: false,
      };
      rooms[roomId].players.push(player);
    }

    socket.data.roomId = roomId;
    socket.join(roomId);

    io.to(roomId).emit("players-update", {
      roomId,
      host: rooms[roomId].host,
      players: rooms[roomId].players,
    });
  });

  // Запрос текущего состояния комнаты (при входе в лобби — чтобы список игроков не терялся)
  socket.on("get-room-state", () => {
    const roomId = socket.data?.roomId;
    if (!roomId || !rooms[roomId]) return;
    const room = rooms[roomId];
    socket.emit("players-update", {
      roomId,
      host: room.host,
      players: room.players,
    });
  });

  // ─── Игра: ведущий сохраняет игру и запускает её ─────────

  socket.on("set-game", (gameData) => {
    const roomId = socket.data?.roomId;
    if (!roomId || !rooms[roomId] || rooms[roomId].host !== socket.id) return;
    rooms[roomId].game = gameData && typeof gameData === "object" ? gameData : null;
  });

  socket.on("start-game", () => {
    const roomId = socket.data?.roomId;
    if (!roomId || !rooms[roomId]) return;
    const room = rooms[roomId];
    if (room.host !== socket.id) return;

    // Сохраняем состояние игры и рассылаем ВСЕМ включая хоста
    const gameState = {
      game: room.game || null,
      players: room.players,
      host: room.host,
      roomId,
    };

    // Отправляем всем в комнате включая хоста
    io.to(roomId).emit("game-started", gameState);
    console.log(`[start-game] Room ${roomId}, players: ${room.players.length}`);
  });

  // ─── Готовность ─────────────────────────────────────────

  socket.on("set-ready", ({ ready }) => {
    const roomId = socket.data?.roomId;
    if (!roomId || !rooms[roomId]) return;

    const player = rooms[roomId].players.find((p) => p.id === socket.id);
    if (!player) return;

    player.ready = !!ready;

    io.to(roomId).emit("players-update", {
      roomId,
      host: rooms[roomId].host,
      players: rooms[roomId].players,
    });
  });

  // ─── Отключение ─────────────────────────────────────────

  socket.on("disconnect", () => {
    console.log(`[disconnect] ${socket.id}`);

    const roomId = socket.data?.roomId;
    if (!roomId || !rooms[roomId]) return;

    const room = rooms[roomId];
    room.players = room.players.filter((p) => p.id !== socket.id);

    // Если хост вышел — передаём хост другому игроку
    if (room.host === socket.id && room.players.length > 0) {
      room.host = room.players[0].id;
    }

    if (room.players.length === 0) {
      delete rooms[roomId];
      return;
    }

    io.to(roomId).emit("players-update", {
      roomId,
      host: room.host,
      players: room.players,
    });

    delete socket.data.roomId;
  });
});

server.listen(3001, () => {
  console.log("Server running on http://localhost:3001");
});