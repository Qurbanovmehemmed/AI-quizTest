import { useEffect } from 'react';
import { playSound } from '../sound';

export default function Result({ score, total, onRestart }) {
  useEffect(() => {
    playSound(score >= total / 2 ? 'win' : 'lose');
  }, [score, total]);

  return (
    <div className="finished-state">
      <div className="score-ring">
        <span className="score-num">{score}</span>
        <span className="score-total">/{total}</span>
      </div>
      <h2 className="title">Quiz bitdi!</h2>
      <p className="subtitle">Nəticən yuxarıda göstərilir.</p>
      <button className="btn-primary" onClick={onRestart}>Yenidən başla</button>
    </div>
  );
}
