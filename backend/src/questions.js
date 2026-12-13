import { config } from "./config.js";
import { generateText, GeminiError } from "./gemini.js";

const LEVELS = {
  easy: "asan səviyyəli, sadə və əsas anlayışlara aid",
  medium: "orta səviyyəli, bir az düşündürən",
  hard: "çətin səviyyəli, dərin bilik və detal tələb edən",
};

const OPTIONS_PER_QUESTION = 4;

// Gemini-yə dəqiq format tələb edirik — bu, parse xətalarını xeyli azaldır.
const RESPONSE_SCHEMA = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      text: { type: "STRING" },
      options: { type: "ARRAY", items: { type: "STRING" } },
      correctAnswer: { type: "INTEGER" },
    },
    required: ["text", "options", "correctAnswer"],
  },
};

/** Sorğunu yoxlayır; səhvdirsə `{ error }`, düzgündürsə `{ value }` qaytarır. */
export function validateRequest(body) {
  const { topic, count, level } = body || {};
  const { maxTopicLength, minQuestions, maxQuestions, defaultLevel } = config.quiz;

  if (typeof topic !== "string" || !topic.trim()) {
    return { error: "Mövzu (topic) tələb olunur." };
  }
  if (topic.trim().length > maxTopicLength) {
    return { error: `Mövzu ən çox ${maxTopicLength} simvol ola bilər.` };
  }

  const numQuestions = Number(count);
  if (!Number.isInteger(numQuestions) || numQuestions < minQuestions || numQuestions > maxQuestions) {
    return { error: `count ${minQuestions} ilə ${maxQuestions} arasında tam ədəd olmalıdır.` };
  }

  const levelKey = typeof level === "string" ? level.toLowerCase() : defaultLevel;
  if (!LEVELS[levelKey]) {
    return { error: "level yalnız easy, medium və ya hard ola bilər." };
  }

  return { value: { topic: topic.trim(), count: numQuestions, level: levelKey } };
}

function buildPrompt({ topic, count, level }) {
  return `Sən test sualları yaradan köməkçisən. Mövzu: ${JSON.stringify(topic)}
Çətinlik səviyyəsi: ${LEVELS[level]}.
${count} ədəd çoxseçimli sual yarat. Hər sualın tam ${OPTIONS_PER_QUESTION} variantı olsun və yalnız biri düzgün olsun.
"correctAnswer" düzgün variantın 0-dan başlayan indeksidir. Düzgün cavabın yeri təsadüfi olsun.
Cavabı YALNIZ JSON massivi kimi qaytar (əlavə mətn və ya markdown olmadan).`;
}

/** Model cavabından JSON massivini çıxarır. */
function extractArray(rawText) {
  const start = rawText.indexOf("[");
  const end = rawText.lastIndexOf("]");
  if (start === -1 || end < start) {
    throw new GeminiError("Model cavabında JSON formatı tapılmadı.", 502);
  }
  try {
    const parsed = JSON.parse(rawText.slice(start, end + 1));
    if (!Array.isArray(parsed)) throw new Error("not an array");
    return parsed;
  } catch {
    throw new GeminiError("Model cavabı JSON kimi oxuna bilmədi.", 502);
  }
}

/** Frontend-i çökdürə biləcək yarımçıq / səhv sualları ayıklayır. */
function sanitize(items) {
  return items
    .map((q) => {
      const options = Array.isArray(q?.options)
        ? q.options.filter((o) => typeof o === "string" && o.trim()).map((o) => o.trim())
        : [];
      return {
        text: typeof q?.text === "string" ? q.text.trim() : "",
        options,
        correctAnswer: q?.correctAnswer,
      };
    })
    .filter(
      (q) =>
        q.text &&
        q.options.length >= 2 &&
        Number.isInteger(q.correctAnswer) &&
        q.correctAnswer >= 0 &&
        q.correctAnswer < q.options.length,
    );
}

export async function generateQuestions(params) {
  const rawText = await generateText({
    contents: [{ parts: [{ text: buildPrompt(params) }] }],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 8192,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
    },
  });

  const questions = sanitize(extractArray(rawText)).slice(0, params.count);
  if (questions.length === 0) {
    throw new GeminiError("Model düzgün sual qaytarmadı. Bir daha cəhd edin.", 502);
  }
  return questions;
}
