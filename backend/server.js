import express from "express";
import cors from "cors";

import { config } from "./src/config.js";
import { GeminiError } from "./src/gemini.js";
import { generateQuestions, validateRequest } from "./src/questions.js";
import { createRateLimiter } from "./src/rateLimit.js";

const app = express();

// Render (və digər host-lar) proxy arxasındadır — real IP üçün lazımdır.
app.set("trust proxy", 1);

app.use(
  cors(
    config.corsOrigins.length
      ? { origin: config.corsOrigins, methods: ["GET", "POST"] }
      : undefined,
  ),
);
app.use(express.json({ limit: "10kb" }));

// Render health check + frontend-in serveri "oyatması" üçün
app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.post("/api/generate-questions", createRateLimiter(config.rateLimit), async (req, res, next) => {
  const { error, value } = validateRequest(req.body);
  if (error) return res.status(400).json({ error });

  try {
    res.json(await generateQuestions(value));
  } catch (err) {
    next(err);
  }
});

// Mərkəzləşdirilmiş xəta idarəsi
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err instanceof GeminiError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Sorğu JSON formatında deyil." });
  }
  console.error("Gözlənilməz xəta:", err);
  res.status(500).json({ error: "Daxili server xətası." });
});

if (!config.geminiApiKey) {
  console.warn("⚠️  GEMINI_API_KEY təyin olunmayıb. Sual yaratma sorğuları uğursuz olacaq.");
}

const server = app.listen(config.port, () => {
  console.log(`✅ Server ${config.port} portunda işləyir (model: ${config.geminiModel})`);
});

// Render-in load balancer-i ilə uyğunluq: təsadüfi 502 xətalarının qarşısını alır.
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

const shutdown = () => server.close(() => process.exit(0));
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
