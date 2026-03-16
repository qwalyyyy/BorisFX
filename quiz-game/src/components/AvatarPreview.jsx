/**
 * Компонент предпросмотра аватара
 */
export function AvatarPreview({ avatar, name }) {
  const displayName = name?.trim() || "?";
  const initial = displayName[0].toUpperCase();

  return (
    <div className="avatar-preview">
      {avatar ? (
        <img src={avatar} alt="Аватар" />
      ) : (
        <span className="avatar-placeholder">{initial}</span>
      )}
    </div>
  );
}
