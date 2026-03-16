export default function CountdownOverlay({ countdown }) {
  return (
    <div className="countdown-overlay">

      <div className={`countdown-number ${countdown === "GO" ? "go" : ""}`}>
        {countdown === "GO" ? "GO!" : countdown}
      </div>

      <p className="countdown-text">
        {countdown === "GO"
          ? "Игра начинается!"
          : "Приготовьтесь..."}
      </p>

    </div>
  );
}