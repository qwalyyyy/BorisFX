import Chat from "./Chat";

export default function Sidebar({ roomId, copyLink }) {
  return (
    <div className="sidebar">
      {roomId && (
        <div className="sidebar-section invite-section">
          <h4 className="invite-title">Пригласить игроков</h4>
          <div className="room-code-display">
            <span className="room-code-label">Код комнаты</span>
            <span className="room-code-value">{roomId}</span>
          </div>
          <button className="copy-link-btn" onClick={copyLink}>
            Скопировать ссылку
          </button>
        </div>
      )}
      <div className="sidebar-section chat-section">
        <Chat roomId={roomId} />
      </div>
    </div>
  );
}
