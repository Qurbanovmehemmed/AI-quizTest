import { useState } from 'react';
import './App.css';

function App() {
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(5);
  const [questions, setQuestions] = useState([]);
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState('');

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
        body: JSON.stringify({ topic, count: Number(count) }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error || 'Backenddən sual gəlmədi');
      }

      const data = await res.json();
      setQuestions(data);
    } catch (err) {
      console.error('Xəta:', err);
      setError(err.message || 'Suallar alınmadı.');
    }
    setLoading(false);
  };

  const handleAnswer = (i) => {
    if (i === questions[current].correctAnswer) {
      setScore((prev) => prev + 1);
    }

    if (current + 1 < questions.length) {
      setCurrent(current + 1);
    } else {
      setFinished(true);
    }
  };

  const handleRestart = () => {
    setQuestions([]);
    setCurrent(0);
    setScore(0);
    setFinished(false);
    setError('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !loading) {
      getQuestions();
    }
  };

  return (
    <div className="App">
      <h1>AI Quiz</h1>

      {!questions.length && !loading && (
        <div className="quiz-form">
          <input
            type="text"
            placeholder="Mövzunu yaz (məsələn: tibb, tarix, riyaziyyat)"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <input
            type="number"
            min="1"
            max="20"
            value={count}
            onChange={(e) => setCount(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button onClick={getQuestions}>Quizə Başla</button>
          {error && <p className="error-text">{error}</p>}
        </div>
      )}

      {loading && <p>Yüklənir...</p>}

      {questions.length > 0 && !finished && (
        <div>
          <h3>{questions[current].text}</h3>
          {questions[current].options.map((opt, i) => (
            <button key={i} onClick={() => handleAnswer(i)}>
              {opt}
            </button>
          ))}
        </div>
      )}

      {finished && (
        <div>
          <h2>Bitdi!</h2>
          <p>
            Topladığın xal: {score}/{questions.length}
          </p>
          <button onClick={handleRestart}>Yenidən</button>
        </div>
      )}
    </div>
  );
}

export default App;