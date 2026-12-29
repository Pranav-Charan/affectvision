# AffectVision — Step-by-Step Deployment Guide (Render + Vercel)

Your project is organized into **two self-contained folders** so deployment is simple and clean:

```text
├── backend/              # FastAPI + ONNX models (deploy to Render)
│   ├── app/              # API routes, config, YuNet alignment & ONNX provider
│   ├── models/           # affectvision_senet.onnx & face_detection_yunet_2023mar.onnx
│   ├── ml/               # Training code & evaluation_report.json
│   ├── Dockerfile        # Self-contained Render container
│   ├── requirements.txt
│   ├── .env              # Local env (gitignored)
│   ├── .env.example      # Template env (committed)
│   └── .gitignore
├── frontend/             # React + Vite web app (deploy to Vercel)
│   ├── src/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── vercel.json
│   ├── .env              # Local env (gitignored)
│   ├── .env.example      # Template env (committed)
│   └── .gitignore
├── render.yaml           # Optional one-click Render Blueprint
├── .gitignore            # Root gitignore
├── DEPLOYMENT_GUIDE.md   # This guide
└── README.md
```

---

## Step 1 — Push Your Project to GitHub

1. Create a new empty repository on GitHub (e.g. `affectvision`).
2. Run these commands from the project root (`D:\new webfor website`):

```powershell
cd "D:\new webfor website"
git status
git add .
git commit -m "Organize into frontend and backend for Render and Vercel deployment"
git branch -M main
git remote add origin https://github.com/<YOUR-USERNAME>/<YOUR-REPO>.git
git push -u origin main
```

> **Note:** Both `.env` files and `backend/ml/artifacts/*.pt` are automatically ignored by `.gitignore`. The two small runtime ONNX models inside `backend/models/` (`~2.2 MB` total) **are** committed so Render can load them immediately.

---

## Step 2 — Deploy the Backend on Render

You can use **either** Method A (Blueprint) **or** Method B (Manual Web Service).

### Method A — One-Click Blueprint *(Recommended)*
1. Sign in to [render.com](https://render.com).
2. Click **New + → Blueprint**.
3. Connect your GitHub repo — Render automatically detects `render.yaml`.
4. When prompted for `AFFECTVISION_ALLOWED_ORIGINS`, temporarily enter `*` or `https://placeholder.vercel.app` (you will update this in Step 4).
5. Click **Apply** and wait ~2–4 minutes for the Docker build to finish.
6. Copy your live backend URL (example: `https://affectvision-api.onrender.com`).

### Method B — Manual Web Service
1. Go to **New + → Web Service** and select your GitHub repo.
2. Fill in these exact settings:
   - **Name:** `affectvision-api`
   - **Root Directory:** `backend`
   - **Runtime:** `Docker`
   - **Instance Type:** `Free`
   - **Health Check Path:** `/health`
3. Under **Environment Variables**, add:
   | Key | Value |
   | --- | --- |
   | `AFFECTVISION_MODEL_MODE` | `onnx` |
   | `AFFECTVISION_ONNX_PATH` | `models/affectvision_senet.onnx` |
   | `AFFECTVISION_ALLOWED_ORIGINS` | `https://your-app.vercel.app` *(update after Step 3)* |
4. Click **Create Web Service**.

### Verify Backend Is Live
Open:
- `https://<your-render-url>/health`

You should see:
```json
{
  "status": "ok",
  "model_loaded": true,
  "is_mock": false,
  "mode": "onnx",
  "provider": "CPUExecutionProvider",
  "message": "AffectVision API ready with connected ONNX model."
}
```

---

## Step 3 — Deploy the Frontend on Vercel

1. Sign in to [vercel.com](https://vercel.com).
2. Click **Add New… → Project** and import the same GitHub repository.
3. Configure these settings:
   - **Root Directory:** `frontend` *(important!)*
   - **Framework Preset:** `Vite` (auto-detected via `frontend/vercel.json`)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Open **Environment Variables** and add:
   | Key | Value |
   | --- | --- |
   | `VITE_API_URL` | `https://<your-render-url>` *(no trailing slash!)* |
5. Click **Deploy** and wait ~1 minute.
6. Copy your live frontend URL (example: `https://affectvision.vercel.app`).

---

## Step 4 — Connect CORS Between Vercel & Render

1. Go back to **Render → your `affectvision-api` service → Environment**.
2. Set `AFFECTVISION_ALLOWED_ORIGINS` to your exact Vercel URL (no trailing slash):
   ```text
   https://affectvision.vercel.app
   ```
   *(If you have multiple domains or preview URLs, separate them with commas.)*
3. Click **Save Changes** — Render will redeploy automatically (~1 minute).

---

## Step 5 — Test Your Live Website

1. Open your Vercel URL (`https://affectvision.vercel.app`).
2. Wait up to **30–60 seconds** on the very first load if Render's free tier is waking up from sleep.
3. Confirm the studio badge turns green: **Model Connected**.
4. Test both modes:
   - **LIVE WEBCAM** — browsers allow webcam access automatically on HTTPS.
   - **UPLOAD IMAGE** — upload a JPG/PNG portrait and verify real 7-class probabilities.

---

## Local Development Commands

```powershell
# Terminal 1 — Backend (reads backend/.env automatically)
cd "D:\new webfor website\backend"
& "D:\AffectVision-Web\backend\.venv\Scripts\python.exe" -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# Terminal 2 — Frontend (reads frontend/.env automatically)
cd "D:\new webfor website\frontend"
npm.cmd run dev
```

Open `http://127.0.0.1:5173`.

---

## Troubleshooting

- **"Backend Offline" on Vercel:** Double-check `VITE_API_URL` in Vercel (must be `https://...`, no trailing `/`) and **redeploy** Vercel after changing env vars (Vite embeds env vars at build time).
- **CORS error in browser DevTools:** Ensure `AFFECTVISION_ALLOWED_ORIGINS` on Render matches your exact Vercel domain including `https://` and no trailing `/`.
- **Slow first request on Render Free plan:** Free instances sleep after 15 minutes of inactivity. Open `https://<your-render-url>/health` ~1 minute before a demo to warm it up.
- **Webcam denied:** Make sure you opened the **`https://`** Vercel URL (or `http://localhost` / `http://127.0.0.1` locally) and allowed camera permission in the browser address bar.
