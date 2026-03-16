import { useState, useEffect } from "react";
import "../styles/question-view.css";

export default function QuestionView({ question, close, timeLimit = 30 }) {

  const [showAnswer, setShowAnswer] = useState(false);
  const [timeLeft, setTimeLeft] = useState(timeLimit);
  const [isLowTime, setIsLowTime] = useState(false);

  // сброс состояния при новом вопросе
  useEffect(() => {
    setShowAnswer(false);
    setTimeLeft(timeLimit);
    setIsLowTime(false);
  }, [question, timeLimit]);

  // таймер
  useEffect(() => {

    if (!timeLimit || showAnswer) return;

    const timer = setInterval(() => {

      setTimeLeft((prev) => {

        if (prev <= 1) {
          clearInterval(timer);
          setShowAnswer(true);
          return 0;
        }

        const next = prev - 1;

        if (next <= 5) setIsLowTime(true);

        return next;

      });

    }, 1000);

    return () => clearInterval(timer);

  }, [showAnswer, timeLimit]);

  const formatTime = (s) => s.toString().padStart(2, "0");

  if (!question) return null;

  // защита от деления на 0
  const progress =
    timeLimit > 0
      ? 339 - (timeLeft / timeLimit) * 339
      : 339;

  return (
    <div className="question-screen">

      <div className="bg-gradient" />

      <div className="question-content glass-card">

        <h1 className="question-text gradient-text">
          {question.question}
        </h1>

        {timeLimit > 0 && !showAnswer && (
          <div className={`timer-circle ${isLowTime ? "urgent" : ""}`}>

            <svg className="timer-progress-ring" viewBox="0 0 120 120">

              <circle
                className="timer-bg"
                cx="60"
                cy="60"
                r="54"
              />

              <circle
                className="timer-progress"
                cx="60"
                cy="60"
                r="54"
                style={{
                  strokeDashoffset: `${progress}px`
                }}
              />

            </svg>

            <span className="timer-text">
              {formatTime(timeLeft)}
              <small>с</small>
            </span>

          </div>
        )}

        {!showAnswer && (
          <button
            className="reveal-btn glow-btn"
            onClick={() => setShowAnswer(true)}
          >
            Показать ответ
          </button>
        )}

        {showAnswer && (

          <div className="answer-section reveal-animation">

            <h2 className="answer-title">
              Ответ
            </h2>

            <div className="answer-text glass-answer">
              {question.answer || "Ответ не указан"}
            </div>

            {question.image && (
              <div className="question-image">
                <img
                  src={question.image}
                  alt="Иллюстрация вопроса"
                />
              </div>
            )}

            <div className="answer-controls">
              <button
                className="back-btn glow-btn"
                onClick={close}
              >
                ← Назад
              </button>
            </div>

          </div>

        )}

      </div>

    </div>
  );
}