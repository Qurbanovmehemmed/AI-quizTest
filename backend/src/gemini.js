import { config } from "./config.js";

const RETRYABLE_STATUS = new Set([404, 429, 500, 502, 503, 504]);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** İstifadəçiyə göstərilə bilən xəta. `retryable` — təkrar cəhd mənalıdırmı. */
export class GeminiError extends Error {
  constructor(message, status = 502, retryable = false) {
    super(message);
    this.name = "GeminiError";
    this.status = status;
    this.retryable = retryable;
  }
}

function messageForStatus(status) {
  if (status === 429 || status === 503) {
    return "AI xidməti hazırda yüklənib. Bir neçə saniyə sonra yenidən cəhd edin.";
  }
  return `AI xidməti xəta qaytardı (${status}). Bir daha cəhd edin.`;
}

/**
 * Tək cəhd. Hər cəhdin öz timeout-u var ki, Gemini "asılı qalanda"
 * sorğu sonsuza qədər gözləməsin.
 */
async function attemptRequest(body, model, timeoutMs) {
  const { geminiApiKey } = config;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": geminiApiKey,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (err?.name === "TimeoutError" || err?.name === "AbortError") {
      throw new GeminiError("AI cavab verməkdə gecikdi. Bir daha cəhd edin.", 504, true);
    }
    console.error("Gemini şəbəkə xətası:", err.message);
    throw new GeminiError("AI xidmətinə qoşulmaq mümkün olmadı.", 502, true);
  }

  if (!response.ok) {
    const details = await response.text().catch(() => "");
    console.error(`Gemini ${response.status}:`, details.slice(0, 500));
    throw new GeminiError(messageForStatus(response.status), 502, RETRYABLE_STATUS.has(response.status));
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new GeminiError("Modeldən düzgün cavab alınmadı.", 502, true);
  return text;
}

/**
 * Gemini-yə sorğu göndərir. Müvəqqəti xətalarda (429/5xx, timeout, şəbəkə)
 * ümumi vaxt büdcəsi daxilində təkrar cəhd edir.
 * @returns {Promise<string>} modelin mətn cavabı
 */
export async function generateText(body) {
  if (!config.geminiApiKey) {
    throw new GeminiError("Serverdə GEMINI_API_KEY təyin olunmayıb.", 500);
  }

  const { attemptTimeoutMs, totalTimeoutMs, maxAttempts } = config.gemini;
  const deadline = Date.now() + totalTimeoutMs;
  let lastError = new GeminiError("AI-dən cavab alınmadı.");
    const models = [config.geminiModel, ...config.geminiFallbackModels];

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const remaining = deadline - Date.now();
    if (remaining <= 1000) break;

    try {
      return await attemptRequest(
        body,
        models[(attempt - 1) % models.length],
        Math.min(attemptTimeoutMs, remaining),
      );
    } catch (err) {
      lastError = err;
      if (!err.retryable) throw err;
        console.warn(
        `Gemini [${models[(attempt - 1) % models.length]}] cəhd ${attempt}/${maxAttempts} uğursuz oldu: ${err.message}`,
      );
    }

    if (attempt < maxAttempts) {
      await sleep(500 * 2 ** (attempt - 1) + Math.random() * 250); // ~0.5s, ~1s
    }
  }

  throw lastError;
}
