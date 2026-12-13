import { useEffect, useState } from 'react';
import { QUESTION_TIME, REVEAL_TIME } from '../constants';
import { useCountdown } from '../hooks/useCountdown';
import { playSound } from '../sound';

const TIMED_OUT = -1; // cavab seçilmədən vaxt bitdi

function optionClass(index, question, selected) {
  if (selected === null) return 'option';
  if (index === question.correctAnswer) return 'option correct';
  if (index === selected) return 'option wrong';
  return 'option disabled';
}

function timerColor(revealing, timeLeft) {
  if (revealing) return 'linear-gradient(90deg, #94a3b8, #cbd5e1)';
  if (timeLeft <= 3) return 'linear-gradient(90deg, #fb7185, #f43f5e)';
  return 'linear-gradient(90deg, #34d399, #22d3ee)';
}

export default function Quiz({ questions, onFinish }) {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState(null); // null = cavab verilməyib

  const question = questions[index];
  const revealing = selected !== null;
  const duration = revealing ? REVEAL_TIME : QUESTION_TIME;

  const goToNext = () => {
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setSelected(null);
    } else {
      onFinish(score);
    }
  };

  const timeLeft = useCountdown({
    duration,
    resetKey: `${index}-${revealing}`,
    onExpire: revealing
      ? goToNext
      : () => {
          playSound('timeout');
          setSelected(TIMED_OUT);
        },
  });

  // Son 3 saniyədə tik-tak
  useEffect(() => {
    if (!revealing && timeLeft > 0 && timeLeft <= 3) playSound('tick');
  }, [timeLeft, revealing]);

  const handleAnswer = (i) => {
    if (revealing) return;
    const isCorrect = i === question.correctAnswer;
    if (isCorrect) setScore((s) => s + 1);
    playSound(isCorrect ? 'correct' : 'wrong');
    setSelected(i);
  };

  return (
    <div className="quiz-play">
      <div className="timer-bar">
        <div
          className="timer-fill"
          style={{
            width: `${(timeLeft / duration) * 100}%`,
            background: timerColor(revealing, timeLeft),
          }}
        />
      </div>
      <p className="timer-text">
        {revealing ? `Növbəti sual: ${timeLeft}s` : `Qalan vaxt: ${timeLeft}s`}
      </p>

      <div className="progress-pill">{index + 1} / {questions.length}</div>
      <h3 className="question-text">{question.text}</h3>

      <div className="options">
        {question.options.map((opt, i) => (
          <button
            key={i}
            className={optionClass(i, question, selected)}
            onClick={() => handleAnswer(i)}
            disabled={revealing}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
