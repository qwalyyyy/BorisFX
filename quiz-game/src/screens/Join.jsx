import { useState, useEffect } from "react";
import { socket } from "../socket/socket";
import { getUserProfile, saveUserProfile } from "../userProfile";
import "../styles/join.css";

export default function Join({ host, initialRoom, goBack, start }) {

  const initialProfile = getUserProfile();
  const [name, setName] = useState(initialProfile.name || "");
  const [avatar, setAvatar] = useState(initialProfile.avatar || "");
  const [room, setRoom] = useState(
    typeof initialRoom === "string" ? initialRoom.toUpperCase() : ""
  );
  const [errors, setErrors] = useState({ name: "", room: "", global: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {

    /* когда комната создана — создатель всегда хост (игроки придут отдельно в players-update) */
    socket.on("room-created", (data) => {
      setIsSubmitting(false);
      start({
        roomId: data.roomId,
        isHost: true,
        players: data.players || [],
        host: data.host ?? null,
      });
    });

    /* когда игрок успешно вошёл — не хост; передаём список игроков и хоста в лобби */
    socket.on("players-update", (data) => {
      setIsSubmitting(false);
      const isCreator = data.roomId && data.host === socket.id;
      start({
        roomId: data.roomId,
        isHost: !!isCreator,
        players: data.players || [],
        host: data.host ?? null,
      });
    });

    /* если комнаты нет */
    socket.on("error-room", () => {
      setIsSubmitting(false);
      setErrors((prev) => ({
        ...prev,
        room: "Комната с таким кодом не найдена",
      }));
    });

    return () => {
      socket.off("room-created");
      socket.off("players-update");
      socket.off("error-room");
    };

  }, [start]);

  const compressAvatar = (dataUrl) => {
    return new Promise((resolve) => {
      if (!dataUrl || !dataUrl.startsWith("data:image")) {
        resolve(dataUrl || "");
        return;
      }
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const max = 120;
        let w = img.width, h = img.height;
        if (w > max || h > max) {
          if (w > h) { h = (h * max) / w; w = max; }
          else { w = (w * max) / h; h = max; }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        try {
          resolve(canvas.toDataURL("image/jpeg", 0.65));
        } catch {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  };

  // Если в ссылке есть код комнаты и уже сохранён профиль — авто-вход
  useEffect(() => {
    if (host) return;
    if (!initialRoom) return;

    const roomCode = String(initialRoom).toUpperCase().trim();
    if (!roomCode) return;

    const trimmedName = (initialProfile.name || "").trim();
    if (!trimmedName) return;

    (async () => {
      let finalAvatar = initialProfile.avatar || "";
      if (finalAvatar && String(finalAvatar).startsWith("data:image")) {
        finalAvatar = await compressAvatar(finalAvatar);
      }

      saveUserProfile({ name: trimmedName, avatar: finalAvatar });

      setIsSubmitting(true);
      socket.emit("join-room", {
        roomId: roomCode,
        name: trimmedName,
        avatar: finalAvatar
      });
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host, initialRoom]);

  const join = async () => {
    const trimmedName = name.trim();
    const roomCode = room.trim().toUpperCase();

    const nextErrors = { name: "", room: "", global: "" };

    if (!trimmedName) {
      nextErrors.name = "Введите имя";
    } else if (trimmedName.length < 2) {
      nextErrors.name = "Имя должно быть не короче 2 символов";
    } else if (trimmedName.length > 32) {
      nextErrors.name = "Имя должно быть не длиннее 32 символов";
    }

    if (!host) {
      if (!roomCode) {
        nextErrors.room = "Введите код комнаты";
      } else if (!/^[A-Z0-9]{4}$/.test(roomCode)) {
        nextErrors.room = "Код должен состоять из 4 латинских букв/цифр";
      }
    }

    if (nextErrors.name || nextErrors.room) {
      setErrors(nextErrors);
      return;
    }

    setErrors({ name: "", room: "", global: "" });
    setIsSubmitting(true);

    let finalAvatar = avatar;
    if (avatar && avatar.startsWith("data:image")) {
      finalAvatar = await compressAvatar(avatar);
    }

    saveUserProfile({ name: trimmedName, avatar: finalAvatar });

    if (host) {
      socket.emit("create-room", {
        name: trimmedName,
        avatar: finalAvatar
      });
    } else {
      socket.emit("join-room", {
        roomId: roomCode,
        name: trimmedName,
        avatar: finalAvatar
      });
    }
  };

  return (
    <div className="screen join-screen">
      <div className="join-card">
        <h2>{host ? "Создать игру" : "Присоединиться"}</h2>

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
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) {
                  setErrors((prev) => ({ ...prev, name: "" }));
                }
              }}
            />
            {errors.name && <p className="field-error">{errors.name}</p>}
            <label className="avatar-upload-btn">
              <span className="avatar-upload-icon">📷</span>
              Выбрать фото
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file || !file.type.startsWith("image/")) return;
                  const reader = new FileReader();
                  reader.onload = (ev) => {
                    setAvatar(ev.target.result);
                  };
                  reader.readAsDataURL(file);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </div>

        {!host && (
          <div className="room-code-wrap">
            <input
              type="text"
              placeholder="Код комнаты"
              value={room}
              onChange={(e) => {
                const value = e.target.value.toUpperCase();
                setRoom(value);
                if (errors.room) {
                  setErrors((prev) => ({ ...prev, room: "" }));
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") join();
              }}
            />
            {errors.room && <p className="field-error">{errors.room}</p>}
          </div>
        )}

        <button className="btn-primary" onClick={join}>
          {isSubmitting
            ? host
              ? "Создаём комнату..."
              : "Подключаемся..."
            : host
            ? "Создать комнату"
            : "Войти"}
        </button>
        <button className="btn-back" type="button" onClick={goBack}>
          Назад
        </button>
      </div>
    </div>
  );

}