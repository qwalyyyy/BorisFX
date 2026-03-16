/**
 * Генерирует цвет на основе ID
 * @param {string} id - ID для генерации цвета
 * @returns {string} HSL цвет
 */
export function getAvatarColor(id = "") {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }
  return `hsl(${Math.abs(hash) % 360}, 70%, 60%)`;
}

/**
 * Получает инициалы из имени
 * @param {string} name - Имя
 * @returns {string} Инициалы (2 буквы)
 */
export function getInitials(name = "") {
  if (!name.trim()) return "?";
  return name
    .trim()
    .split(/[\s.-]+/)
    .map((word) => word[0]?.toUpperCase() || "")
    .join("")
    .slice(0, 2) || "?";
}

/**
 * Безопасное глубокое копирование объекта
 * @template T
 * @param {T} obj - Объект для копирования
 * @returns {T} Копия объекта
 */
export function safeClone(obj) {
  try {
    return structuredClone ? structuredClone(obj) : JSON.parse(JSON.stringify(obj));
  } catch {
    return JSON.parse(JSON.stringify(obj));
  }
}

/**
 * Форматирует время в MM:SS
 * @param {number} seconds - Секунды
 * @returns {string} Форматированное время
 */
export function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Озвучивает текст через SpeechSynthesis
 * @param {string} text - Текст для озвучивания
 * @param {string} lang - Язык (по умолчанию ru-RU)
 */
export function speakText(text, lang = "ru-RU") {
  if (typeof window === "undefined" || !text) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    window.speechSynthesis.speak(utterance);
  } catch {
    // ignore
  }
}
