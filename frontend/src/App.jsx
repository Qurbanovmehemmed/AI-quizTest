import { useState, useEffect, useRef } from 'react';
import './App.css';

const QUESTION_TIME = 10; // saniyə — cavab vermək üçün
const REVEAL_TIME = 3; // saniyə — düzgün cavabı göstərmək üçün

function App() {
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(5);
  const [level, setLevel] = useState('medium');
  const [questions, setQuestions] = useState([]);
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState('');

  const [selected, setSelected] = useState(null); // istifadəçinin seçdiyi variant
  const [revealing, setRevealing] = useState(false); // düzgün cavab göstərilir
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME);

  const timerRef = useRef(null);

  const getQuestions = async () => {
    if (!topic.trim()) {
      setError('Mövzu yazmalısan.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, count: Number(count), level }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error || 'Backenddən sual gəlmədi');
      }

      const data = await res.json();
      setQuestions(data);
      setCurrent(0);
      setScore(0);
      setFinished(false);
      setSelected(null);
      setRevealing(false);
      setTimeLeft(QUESTION_TIME);
    } catch (err) {
      console.error('Xəta:', err);
      setError(err.message || 'Suallar alınmadı.');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!questions.length || finished) return;

    const duration = revealing ? REVEAL_TIME : QUESTION_TIME;
    let remaining = duration;
    setTimeLeft(duration);

   
    const intervalId = setInterval(() => {
      remaining -= 1;
      setTimeLeft(Math.max(remaining, 0));

      if (remaining <= 0) {
        clearInterval(intervalId);
        if (revealing) {
          goToNext();
        } else {
          // Vaxt bitdi, cavab verilməyib → düzgün cavabı göstər
          setSelected((s) => (s === null ? -1 : s));
          setRevealing(true);
        }
      }
    }, 1000);

    timerRef.current = intervalId;
    return () => clearInterval(intervalId);
  }, [current, revealing, questions.length, finished]);

  const goToNext = () => {
    setSelected(null);
    setRevealing(false);
    if (current + 1 < questions.length) {
      setCurrent((c) => c + 1);
    } else {
      setFinished(true);
    }
  };

  const handleAnswer = (i) => {
    if (revealing) return; 
    clearInterval(timerRef.current);
    setSelected(i);
    if (i === questions[current].correctAnswer) {
      setScore((prev) => prev + 1);
    }
    setRevealing(true);
  };

  const handleRestart = () => {
    setQuestions([]);
    setCurrent(0);
    setScore(0);
    setFinished(false);
    setError('');
    setSelected(null);
    setRevealing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !loading) {
      getQuestions();
    }
  };

  const getOptionClass = (i) => {
    if (!revealing) return selected === i ? 'option selected' : 'option';
    const q = questions[current];
    if (i === q.correctAnswer) return 'option correct';
    if (i === selected) return 'option wrong';
    return 'option disabled';
  };

  const progressPct = (timeLeft / (revealing ? REVEAL_TIME : QUESTION_TIME)) * 100;

  return (
    <div className="app-bg">
      <div className="orb orb-a" />
      <div className="orb orb-b" />
      <div className="orb orb-c" />

      <div className="stage">
        <div className="glass-card">
          <div className="eyebrow">AI QUIZ</div>

          {!questions.length && !loading && (
            <div className="quiz-form">
              <h1 className="title">Bilikini sına</h1>
              <p className="subtitle">Mövzunu yaz, süni intellekt sənə xüsusi sual dəsti hazırlasın.</p>

              <label className="field-label" htmlFor="topic-input">Mövzu</label>
              <input
                id="topic-input"
                type="text"
                placeholder="məs: tibb, tarix, riyaziyyat"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                onKeyDown={handleKeyDown}
              />

              <div className="field-row">
                <div className="field-col">
                  <label className="field-label" htmlFor="count-input"><div className='TexT'>Sual sayı</div></label>
                  <input
                    id="count-input"
                    type="number"
                    min="1"
                    max="20"
                    value={count}
                    onChange={(e) => setCount(e.target.value)}
                    onKeyDown={handleKeyDown}
                  />
                </div>
                <div className="field-col">
                  <label className="field-label" htmlFor="level-select"><div className='TexT'>Səviyyə</div></label>
                  <select id="level-select" value={level} onChange={(e) => setLevel(e.target.value)}>
                    <option value="easy">Asan</option>
                    <option value="medium">Orta</option>
                    <option value="hard">Çətin</option>
                  </select>
                </div>
              </div>

              <button className="btn-primary" onClick={getQuestions}>Quizə başla</button>
              {error && <p className="error-text">{error}</p>}
            </div>
          )}

          {loading && (
            <div className="loading-state">
              <div className="spinner" />
              <p>Suallar hazırlanır...</p>
            </div>
          )}

          {questions.length > 0 && !finished && (
            <div className="quiz-play">
              <div className="timer-bar">
                <div
                  className="timer-fill"
                  style={{
                    width: `${progressPct}%`,
                    background: revealing
                      ? 'linear-gradient(90deg, #94a3b8, #cbd5e1)'
                      : timeLeft <= 3
                      ? 'linear-gradient(90deg, #fb7185, #f43f5e)'
                      : 'linear-gradient(90deg, #34d399, #22d3ee)',
                  }}
                />
              </div>
              <p className="timer-text">
                {revealing ? `Növbəti sual: ${timeLeft}s` : `Qalan vaxt: ${timeLeft}s`}
              </p>

              <div className="progress-pill">{current + 1} / {questions.length}</div>
              <h3 className="question-text">{questions[current].text}</h3>

              <div className="options">
                {questions[current].options.map((opt, i) => (
                  <button
                    key={i}
                    className={getOptionClass(i)}
                    onClick={() => handleAnswer(i)}
                    disabled={revealing}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {finished && (
            <div className="finished-state">
              <div className="score-ring">
                <span className="score-num">{score}</span>
                <span className="score-total">/{questions.length}</span>
              </div>
              <h2 className="title">Quiz bitdi!</h2>
              <p className="subtitle">Nəticən yuxarıda göstərilir.</p>
              <button className="btn-primary" onClick={handleRestart}>Yenidən başla</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;