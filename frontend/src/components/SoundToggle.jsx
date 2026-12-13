import { useState } from 'react';
import { isMuted, playSound, setMuted } from '../sound';

export default function SoundToggle() {
  const [muted, setMutedState] = useState(isMuted);

  const toggle = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    if (!next) playSound('select');
  };

  return (
    <button
      type="button"
      className="sound-toggle"
      onClick={toggle}
      aria-pressed={!muted}
      aria-label={muted ? 'Səsi aç' : 'Səsi söndür'}
      title={muted ? 'Səsi aç' : 'Səsi söndür'}
    >
      {muted ? '🔇' : '🔊'}
    </button>
  );
}
