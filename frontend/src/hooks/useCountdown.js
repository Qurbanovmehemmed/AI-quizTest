import { useEffect, useRef, useState } from 'react';

/**
 * Geri sayım. Vaxtı saatla ölçür (Date.now), ona görə brauzer tabı arxa plana
 * keçəndə və ya yavaşlayanda sayğac "geri qalmır".
 *
 * `resetKey` dəyişəndə sayğac yenidən başlayır.
 */
export function useCountdown({ duration, resetKey, onExpire }) {
  const [timeLeft, setTimeLeft] = useState(duration);

  // Həmişə ən son callback-i çağırmaq üçün (effect-i yenidən qurmadan)
  const onExpireRef = useRef(onExpire);
  useEffect(() => {
    onExpireRef.current = onExpire;
  });

  useEffect(() => {
    const endsAt = Date.now() + duration * 1000;
    setTimeLeft(duration);

    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setTimeLeft(left);
      if (left === 0) {
        clearInterval(id);
        onExpireRef.current();
      }
    }, 250);

    return () => clearInterval(id);
  }, [duration, resetKey]);

  return timeLeft;
}
