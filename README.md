# AI Quiz

Mövzu, sual sayı və səviyyə seçirsən — Gemini sənə çoxseçimli quiz hazırlayır.

```
backend/   Express API  (POST /api/generate-questions, GET /health)
frontend/  React + Vite
render.yaml  Render Blueprint
```

## Lokal işə salmaq

```bash
# 1) Backend
cd backend
cp .env.example .env        # GEMINI_API_KEY-i yaz
npm install
npm run dev                 # http://localhost:5000

# 2) Frontend (yeni terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

## Render-ə deploy

**Variant A — Blueprint:** repo-nu GitHub-a at → Render-də *New → Blueprint* → repo-nu seç.
**Variant B — əl ilə:**

| Servis | Tip | Root Directory | Build | Start / Publish |
|---|---|---|---|---|
| Backend | Web Service | `backend` | `npm install` | `npm start` |
| Frontend | Static Site | `frontend` | `npm install && npm run build` | publish: `dist` |

Environment dəyişənləri:

| Servis | Açar | Dəyər |
|---|---|---|
| Backend | `GEMINI_API_KEY` | Google AI Studio açarın |
| Backend | `CORS_ORIGIN` | frontend URL-i (məs. `https://ai-quiz-frontend.onrender.com`) |
| Frontend | `VITE_API_URL` | backend URL-i (məs. `https://ai-quiz-backend.onrender.com`) |

> `VITE_API_URL` build zamanı koda yazılır — dəyişəndən sonra frontend-i yenidən deploy et.
> `.env` faylını heç vaxt GitHub-a atma.

## Gecikmə haqqında

Pulsuz Render planında backend ~15 dəq boşdan sonra yatır, ilk sorğu 30–60s çəkə bilər.
Frontend səhifə açılanda `/health`-ə sorğu atıb serveri əvvəlcədən oyadır. Tam aradan qaldırmaq üçün
ödənişli plan və ya hər 10 dəq `/health`-i pinq edən xarici servis (məs. UptimeRobot) istifadə et.
