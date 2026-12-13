import { useState } from 'react';
import { DEFAULT_COUNT, LEVELS, MAX_QUESTIONS, MIN_QUESTIONS } from '../constants';

export default function QuizForm({ onSubmit, error }) {
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(DEFAULT_COUNT);
  const [level, setLevel] = useState('medium');
  const [localError, setLocalError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = topic.trim();
    const num = Number(count);

    if (!trimmed) return setLocalError('Mövzu yazmalısan.');
    if (!Number.isInteger(num) || num < MIN_QUESTIONS || num > MAX_QUESTIONS) {
      return setLocalError(`Sual sayı ${MIN_QUESTIONS} ilə ${MAX_QUESTIONS} arasında olmalıdır.`);
    }

    setLocalError('');
    onSubmit({ topic: trimmed, count: num, level });
  };

  const message = localError || error;

  return (
    <form className="quiz-form" onSubmit={handleSubmit} noValidate>
      <h1 className="title">Bilikini sına</h1>
      <p className="subtitle">Mövzunu yaz, süni intellekt sənə xüsusi sual dəsti hazırlasın.</p>

      <label className="field-label" htmlFor="topic-input">Mövzu</label>
      <input
        id="topic-input"
        type="text"
        maxLength={100}
        placeholder="məs: tibb, tarix, riyaziyyat"
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        autoFocus
      />

      <div className="field-row">
        <div className="field-col">
          <label className="field-label" htmlFor="count-input">Sual sayı</label>
          <input
            id="count-input"
            type="number"
            min={MIN_QUESTIONS}
            max={MAX_QUESTIONS}
            value={count}
            onChange={(e) => setCount(e.target.value)}
          />
        </div>
        <div className="field-col">
          <label className="field-label" htmlFor="level-select">Səviyyə</label>
          <select id="level-select" value={level} onChange={(e) => setLevel(e.target.value)}>
            {LEVELS.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
      </div>

      <button type="submit" className="btn-primary">Quizə başla</button>
      {message && <p className="error-text" role="alert">{message}</p>}
    </form>
  );
}
