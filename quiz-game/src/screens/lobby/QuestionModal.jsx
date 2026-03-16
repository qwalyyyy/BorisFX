import { useState } from "react";
import { speakText } from "../../utils/helpers";

/**
 * Модальное окно вопроса: Ситуация -> Вопрос -> Ответ + Пояснение
 */
export default function QuestionModal({
  question,
  globalIndex,
  catIndex,
  qIndex,
  onMarkUsed,
  onResult,
  onClose,
}) {
  const [step, setStep] = useState(0); // 0: ситуация, 1: вопрос, 2: объяснение

  if (!question) return null;

  const situation = question.situation || {
    title: "",
    description: "",
    image: "",
  };
  const explanation = question.explanation || {
    title: "",
    text: "",
    image: "",
  };

  const goNext = () => setStep((prev) => Math.min(2, prev + 1));
  const goPrev = () => setStep((prev) => Math.max(0, prev - 1));

  const completeQuestion = (correct) => {
    onResult?.(correct, { globalIndex, catIndex, qIndex });
    onMarkUsed?.(globalIndex);
    onClose?.();
  };

  const renderStepHeader = () => {
    const steps = ["Ситуация", "Вопрос", "Ответ и пояснение"];
    return (
      <div className="modal-steps">
        {steps.map((label, index) => (
          <div
            key={label}
            className={`modal-step-dot ${
              index === step ? "active" : index < step ? "done" : "inactive"
            }`}
          >
            <span className="dot-index">{index + 1}</span>
            <span className="dot-label">{label}</span>
          </div>
        ))}
      </div>
    );
  };

  const renderSituation = () => (
    <div className="modal-section fade-in">
      {situation.image && (
        <div className="modal-image">
          <img src={situation.image} alt="Ситуация" />
        </div>
      )}
      <h2 className="modal-title">{situation.title || "Ситуация"}</h2>
      {situation.description && <p className="modal-text">{situation.description}</p>}
      <button
        type="button"
        className="main-button secondary"
        onClick={() => speakText(`${situation.title || ""}. ${situation.description || ""}`)}
      >
        Озвучить
      </button>
    </div>
  );

  const renderQuestion = () => (
    <div className="modal-section fade-in">
      {question.image && (
        <div className="modal-image">
          <img src={question.image} alt="Вопрос" />
        </div>
      )}
      <h2 className="modal-title">{question.question || "Вопрос"}</h2>
      <button
        type="button"
        className="main-button secondary"
        onClick={() => speakText(question.question || "")}
      >
        Озвучить
      </button>
    </div>
  );

  const renderExplanation = () => (
    <div className="modal-section fade-in">
      {explanation.image && (
        <div className="modal-image">
          <img src={explanation.image} alt="Пояснение" />
        </div>
      )}
      <h2 className="modal-title">{explanation.title || "Ответ и пояснение"}</h2>

      {question.answer && (
        <div className="modal-subsection">
          <h3 className="modal-subtitle">Правильный ответ</h3>
          <div className="modal-answer-block">{question.answer}</div>
        </div>
      )}

      {explanation.text && (
        <div className="modal-subsection">
          <h3 className="modal-subtitle">Пояснение</h3>
          <p className="modal-text">{explanation.text}</p>
        </div>
      )}

      {!question.answer && !explanation.text && !explanation.image && (
        <p className="modal-text dim">
          Для этого вопроса пока нет подробного пояснения.
        </p>
      )}

      <button
        type="button"
        className="main-button secondary"
        onClick={() => speakText(`${question.answer || ""}. ${explanation.text || ""}`)}
      >
        Озвучить
      </button>
    </div>
  );

  const renderBody = () => {
    if (step === 0) return renderSituation();
    if (step === 1) return renderQuestion();
    return renderExplanation();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content question-modal" onClick={(e) => e.stopPropagation()}>
        {renderStepHeader()}
        {renderBody()}

        <div className="modal-buttons">
          {step > 0 && (
            <button className="main-button secondary" type="button" onClick={goPrev}>
              Назад
            </button>
          )}

          {step < 2 && (
            <button className="main-button" type="button" onClick={goNext}>
              Далее
            </button>
          )}

          {step === 2 && (
            <>
              <button className="main-button" type="button" onClick={() => completeQuestion(true)}>
                Ответ верный
              </button>
              <button className="main-button secondary" type="button" onClick={() => completeQuestion(false)}>
                Ответ неверный
              </button>
            </>
          )}

          <button className="main-button secondary" type="button" onClick={onClose}>
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
}
