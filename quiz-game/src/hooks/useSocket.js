import { useEffect, useState } from "react";
import { socket } from "../socket/socket";

/**
 * Хук для подписки на события сокета
 * @param {string} eventName - Название события
 * @param {Function} handler - Обработчик события
 */
export function useSocketEvent(eventName, handler) {
  useEffect(() => {
    socket.on(eventName, handler);
    return () => {
      socket.off(eventName, handler);
    };
  }, [eventName, handler]);
}

/**
 * Хук для получения состояния комнаты
 * @param {string|null} roomId - ID комнаты
 * @returns {Object|null} Состояние комнаты
 */
export function useRoomState(roomId) {
  const [state, setState] = useState(null);

  useEffect(() => {
    if (!roomId) return;

    const handleState = (data) => {
      setState(data);
    };

    socket.emit("get-room-state");
    socket.on("room-state", handleState);

    return () => {
      socket.off("room-state", handleState);
    };
  }, [roomId]);

  return state;
}
