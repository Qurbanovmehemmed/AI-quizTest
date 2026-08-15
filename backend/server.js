import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fetch from "node-fetch";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=${GEMINI_API_KEY}`;

const VALID_LEVELS = {
  easy: "asan səviyyəli, sadə və əsas anlayışlara aid",
  medium: "orta səviyyəli, bir az düşündürən",
  hard: "çətin səviyyəli, dərin bilik və detal tələb edən",
};

if (!GEMINI_API_KEY) {
  console.warn(
    "⚠️  GEMINI_API_KEY .env faylında tapılmadı. Sorğular xəta ilə uğursuz olacaq.",
  );
}

app.post("/api/generate-questions", async (req, res) => {
  const { topic, count, level } = req.body || {};

  if (!topic || typeof topic !== "string" || !topic.trim()) {
    return res.status(400).json({ error: "Mövzu (topic) tələb olunur." });
  }
  const numQuestions = Number(count);
  if (
    !Number.isInteger(numQuestions) ||
    numQuestions < 1 ||
    numQuestions > 20
  ) {
    return res
      .status(400)
      .json({ error: "count 1 ilə 20 arasında tam ədəd olmalıdır." });
  }
  const levelKey = typeof level === "string" ? level.toLowerCase() : "medium";
  if (!VALID_LEVELS[levelKey]) {
    return res
      .status(400)
      .json({ error: "level yalnız easy, medium və ya hard ola bilər." });
  }

  const prompt = `Sən test sualları yaradan köməkçisən. Mövzu: ${topic}
Çətinlik səviyyəsi: ${VALID_LEVELS[levelKey]}.
${numQuestions} ədəd çoxseçimli sual yarat. Cavabı YALNIZ JSON massivi kimi qaytar, əlavə mətn, izah, markdown kod bloku (\`\`\`) yazma. Format:
[
  {
    "text": "Sual mətni",
    "options": ["Variant A", "Variant B", "Variant C", "Variant D"],
    "correctAnswer": 0
  }
]`;

  try {
    const response = await fetch(GEMINI_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Gemini API xətası:", response.status, errText);
      return res.status(502).json({
        error: `Gemini API xətası (${response.status}). Bir daha cəhd edin.`,
      });
    }

    const data = await response.json();
    console.log("AI cavabı:", JSON.stringify(data));

    if (data?.error) {
      return res
        .status(502)
        .json({ error: `Model xətası: ${data.error?.message || data.error}` });
    }

    const textOutput = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    if (!textOutput) {
      return res.status(500).json({ error: "Modeldən düzgün cavab alınmadı." });
    }

    const jsonStart = textOutput.indexOf("[");
    const jsonEnd = textOutput.lastIndexOf("]");
    if (jsonStart === -1 || jsonEnd === -1 || jsonEnd < jsonStart) {
      console.error("JSON tapılmadı, model çıxışı:", textOutput);
      return res
        .status(500)
        .json({ error: "Model cavabında JSON formatı tapılmadı." });
    }
    const jsonString = textOutput.slice(jsonStart, jsonEnd + 1);

    let parsed;
    try {
      parsed = JSON.parse(jsonString);
    } catch (parseErr) {
      console.error("JSON parse xətası:", parseErr, jsonString);
      return res
        .status(500)
        .json({ error: "Model cavabı JSON kimi oxuna bilmədi." });
    }

    if (!Array.isArray(parsed)) {
      return res.status(500).json({ error: "Gözlənilən format massiv deyil." });
    }

    res.json(parsed);
  } catch (err) {
    console.error("Xəta:", err);
    res.status(500).json({ error: "AI-dən cavab alınmadı." });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server ${PORT} portunda işləyir`);
});
