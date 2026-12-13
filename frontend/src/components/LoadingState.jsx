import { useEffect, useState } from 'react';

const SLOW_HINT_AFTER_MS = 6000;

export default function LoadingState() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setSlow(true), SLOW_HINT_AFTER_MS);
    return () => clearTimeout(id);
  }, []);

  return (
    <div className="loading-state" role="status">
      <div className="spinner" />
      <p>Suallar hazırlanır...</p>
      {slow && (
        <p className="loading-hint">
          Server oyanır və ya AI məşğuldur, bir az çəkə bilər. Səhifəni bağlama.
        </p>
      )}
    </div>
  );
}
