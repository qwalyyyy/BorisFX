import { useState } from "react";

/**
 * Компонент формы профиля (имя + аватар)
 */
export function ProfileForm({ initialName, initialAvatar, onProfileChange, error }) {
  const [name, setName] = useState(initialName || "");
  const [avatar, setAvatar] = useState(initialAvatar || "");

  const handleNameChange = (value) => {
    setName(value);
    onProfileChange?.({ name: value, avatar });
  };

  const handleAvatarChange = (file) => {
    if (!file || !file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const newAvatar = ev.target.result;
      setAvatar(newAvatar);
      onProfileChange?.({ name, avatar: newAvatar });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="profile-block">
      <div className="avatar-preview">
        {avatar ? (
          <img src={avatar} alt="Аватар" />
        ) : (
          <span className="avatar-placeholder">
            {name.trim() ? name.trim()[0].toUpperCase() : "?"}
          </span>
        )}
      </div>

      <div className="profile-fields">
        <input
          type="text"
          placeholder="Ваше имя"
          value={name}
          onChange={(e) => handleNameChange(e.target.value)}
        />

        {error && <p className="field-error">{error}</p>}

        <label className="avatar-upload-btn">
          <span className="avatar-upload-icon">📷</span>
          Выбрать фото
          <input
            type="file"
            accept="image/*"
            onChange={(e) => handleAvatarChange(e.target.files?.[0])}
          />
        </label>
      </div>
    </div>
  );
}
