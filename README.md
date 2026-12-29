# AffectVision — AI Facial Emotion Recognition Website

Full-stack facial emotion recognition web app powered by a custom **AffectVisionSENet** SE-ResNet CNN (`RAF-DB`, **79.34%** official test accuracy), **OpenCV YuNet 5-landmark face alignment**, **FastAPI** + **ONNX Runtime**, and **React + Vite**.

## Project Structure (Two Folders)

```text
├── backend/              # FastAPI API, ONNX models (models/), ML code (ml/), Dockerfile, .env
├── frontend/             # React + Vite app, vercel.json, .env
├── render.yaml           # Render deployment Blueprint
├── .gitignore
├── DEPLOYMENT_GUIDE.md   # Step-by-step Render + Vercel deployment instructions
└── README.md
```

## Quick Start (Local)

```powershell
# Terminal 1 — Backend (http://127.0.0.1:8000)
cd "D:\new webfor website\backend"
& "D:\AffectVision-Web\backend\.venv\Scripts\python.exe" -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# Terminal 2 — Frontend (http://127.0.0.1:5173)
cd "D:\new webfor website\frontend"
npm.cmd run dev
```

## Deploy to Render & Vercel

See **[DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)** for complete step-by-step instructions.

## Model Summary (`AffectVisionSENet`)

- **Dataset:** RAF-DB (`11,043` train / `1,228` val / `3,068` official test)
- **Test Accuracy:** **79.34%** (Macro F1: `69.68%`, Weighted F1: `79.23%`)
- **Face Detector:** OpenCV YuNet 5-landmark alignment (`backend/models/face_detection_yunet_2023mar.onnx`)
- **Emotion Model:** `backend/models/affectvision_senet.onnx` (`2.01 MB`, RGB `64×64` `[-1, 1]`, 7 classes)
- **Inference:** 2-view horizontal flip TTA + adaptive low-light LAB CLAHE on CPU
