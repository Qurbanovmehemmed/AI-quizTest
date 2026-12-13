import { useEffect, useState } from 'react';
import { fetchQuestions, wakeServer } from './api';
import { SOUND_THEME } from './constants';
import { playSound, setSoundTheme, unlockAudio } from './sound';
import LoadingState from './components/LoadingState';
import Quiz from './components/Quiz';
import QuizForm from './components/QuizForm';
import Result from './components/Result';
import SoundToggle from './components/SoundToggle';
import './App.css';

setSoundTheme(SOUND_THEME);

// Ekranlar: setup → loading → playing → finished
function App() {
  const [phase, setPhase] = useState('setup');
  const [questions, setQuestions] = useState([]);
  const [score, setScore] = useState(0);
  const [error, setError] = useState('');

  // Server yatıbsa, istifadəçi formu doldurana qədər oyadırıq
  useEffect(() => {
    wakeServer();
  }, []);

  const handleStart = async (params) => {
    if (phase === 'loading') return;
    unlockAudio(); // brauzer səsə yalnız klikdən sonra icazə verir
    playSound('select');
    setError('');
    setPhase('loading');
    try {
      setQuestions(await fetchQuestions(params));
      setPhase('playing');
    } catch (err) {
      setError(err.message || 'Suallar alınmadı.');
      setPhase('setup');
    }
  };

  const handleFinish = (finalScore) => {
    setScore(finalScore);
    setPhase('finished');
  };

  const handleRestart = () => {
    setQuestions([]);
    setScore(0);
    setError('');
    setPhase('setup');
  };

  return (
    <div className="app-bg">
      <div className="orb orb-a" />
      <div className="orb orb-b" />
      <div className="orb orb-c" />

      <div className="stage">
        <div className="glass-card">
          <SoundToggle />
          <div className="eyebrow">AI QUIZ</div>

          {phase === 'setup' && <QuizForm onSubmit={handleStart} error={error} />}
          {phase === 'loading' && <LoadingState />}
          {phase === 'playing' && <Quiz questions={questions} onFinish={handleFinish} />}
          {phase === 'finished' && (
            <Result score={score} total={questions.length} onRestart={handleRestart} />
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
