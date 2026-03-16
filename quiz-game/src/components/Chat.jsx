import { useState, useRef, useEffect, useCallback } from "react";
import { socket } from "../socket/socket";
import { getUserProfile } from "../userProfile";
import { getAvatarColor } from "../utils/helpers";
import "../styles/chat.css";

export default function Chat({ roomId }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    });
  }, []);

  useEffect(() => {
    const handleMessage = (msg) => {
      setMessages((prev) => {
        if (prev.find((m) => m.id === msg.id)) return prev;
        return [...prev, { ...msg, reactions: msg.reactions || [] }];
      });
    };

    const handleReaction = ({ messageId, emoji }) => {
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== messageId) return m;
          const existingReactions = m.reactions || [];
          // Проверяем, есть ли уже такая реакция
          if (existingReactions.includes(emoji)) return m;
          return { ...m, reactions: [...existingReactions, emoji] };
        })
      );
    };

    socket.off("chat-message", handleMessage);
    socket.off("chat-reaction", handleReaction);

    socket.on("chat-message", handleMessage);
    socket.on("chat-reaction", handleReaction);

    return () => {
      socket.off("chat-message", handleMessage);
      socket.off("chat-reaction", handleReaction);
    };
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
  }, [text]);

  const sendMessage = () => {
    const trimmed = text.trim();
    if (!trimmed || !roomId) return;

    const profile = getUserProfile();

    const message = {
      id: crypto.randomUUID(),
      text: trimmed,
      userId: socket.id,
      username: profile.name || `User${socket.id.slice(0, 4)}`,
      avatar: profile.avatar || "",
      avatarColor: getAvatarColor(socket.id),
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      reactions: [],
    };

    socket.emit("chat-message", { ...message, roomId });

    setText("");
  };

  const sendReaction = (messageId, emoji) => {
    if (!roomId) return;
    socket.emit("chat-reaction", { roomId, messageId, emoji });
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const getInitials = (name = "User") =>
    name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  // Группировка реакций по типу
  const groupReactions = (reactions) => {
    if (!reactions || reactions.length === 0) return [];
    
    const grouped = {};
    reactions.forEach((emoji) => {
      grouped[emoji] = (grouped[emoji] || 0) + 1;
    });
    
    return Object.entries(grouped).map(([emoji, count]) => ({
      emoji,
      count,
    }));
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <h3>Чат комнаты {roomId || "?"}</h3>
      </div>

      <div className="chat-messages">
        {messages.map((msg) => {
          const isOwn = msg.userId === socket.id;
          const groupedReactions = groupReactions(msg.reactions);

          return (
            <div
              key={msg.id}
              className={`message-wrapper ${isOwn ? "own" : "other"}`}
            >
              <div className="message-bubble">
                {!isOwn && (
                  <div className="message-username">{msg.username}</div>
                )}

                <div className="message-content">{msg.text}</div>

                {groupedReactions.length > 0 && (
                  <div className="message-reactions">
                    {groupedReactions.map(({ emoji, count }) => (
                      <span key={emoji} className="message-reaction-pill">
                        {emoji}
                        {count > 1 && (
                          <span className="message-reaction-count">{count}</span>
                        )}
                      </span>
                    ))}
                  </div>
                )}

                <div className="message-footer-row">
                  <div className="message-time">{msg.time}</div>

                  <div className="message-reaction-buttons">
                    {["👍", "❤️", "😂", "😮", "😢"].map((emoji) => (
                      <button
                        key={emoji}
                        onClick={() => sendReaction(msg.id, emoji)}
                        className="reaction-btn"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-area">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Напишите сообщение..."
          rows={1}
        />

        <button
          className="send-btn"
          onClick={sendMessage}
          disabled={!text.trim()}
        >
          →
        </button>
      </div>
    </div>
  );
}