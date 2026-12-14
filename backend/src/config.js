import "dotenv/config";

const positiveNumber = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const config = {
  port: positiveNumber(process.env.PORT, 5000),

  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.6-flash",
    geminiFallbackModels: (process.env.GEMINI_FALLBACK_MODELS || "gemini-3.5-flash-lite")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean),

  // Boşdursa bütün origin-lərə icazə verilir (yalnız lokal inkişaf üçün).
  corsOrigins: (process.env.CORS_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean),

  // Gemini ilə danışıq limitləri
  gemini: {
    attemptTimeoutMs: positiveNumber(process.env.GEMINI_ATTEMPT_TIMEOUT_MS, 20_000),
    totalTimeoutMs: positiveNumber(process.env.GEMINI_TOTAL_TIMEOUT_MS, 50_000),
    maxAttempts: 4,
  },

  // Sual yaratma qaydaları
  quiz: {
    maxTopicLength: 100,
    minQuestions: 1,
    maxQuestions: 20,
    defaultLevel: "medium",
  },

  rateLimit: {
    windowMs: 60_000,
    maxRequests: 10,
  },
};
