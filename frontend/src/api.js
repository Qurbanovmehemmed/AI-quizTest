// Render-də VITE_API_URL backend servisinin ünvanına təyin olunmalıdır.
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

// Bütün sorğu üçün maksimum gözləmə (backend özü ~50s-dən sonra cavab verir)
const REQUEST_TIMEOUT_MS = 75_000;

/**
 * Pulsuz Render planında server 15 dəq boşdan sonra yatır və ilk sorğuda
 * ~30-60s-ə oyanır. Səhifə açılan kimi yüngül sorğu göndərib onu əvvəlcədən oyadırıq.
 */
export function wakeServer() {
  fetch(`${API_URL}/health`).catch(() => {});
}

export async function fetchQuestions({ topic, count, level }) {
  let res;
  try {
    res = await fetch(`${API_URL}/api/generate-questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, count, level }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    if (err.name === 'TimeoutError') {
      throw new Error('Server çox gec cavab verdi. Bir daha cəhd et.');
    }
    throw new Error('Serverə qoşulmaq mümkün olmadı. İnternetini yoxla və ya bir az sonra cəhd et.');
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || 'Backenddən sual gəlmədi.');
  }
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('Serverdən düzgün sual gəlmədi.');
  }
  return data;
}
