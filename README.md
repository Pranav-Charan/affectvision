# AffectVision — AI Facial Emotion Recognition Website

Complete full-stack AffectVision web application powered by our custom-trained **AffectVisionSENet** Squeeze-and-Excitation Residual CNN exported to **ONNX Runtime** and served via **FastAPI** to a modern **React + Vite** frontend.

## Project Structure

```text
D:\new webfor website\
├── ml/
│   ├── model.py               # AffectVisionSENet (523,507 params, RGB 64×64 -> 7 logits)
│   ├── train_and_export.py    # CPU training, ONNX export, parity check, test evaluation
│   └── artifacts/
│       ├── affectvision_senet_best.pt
│       └── evaluation_report.json
├── models/
│   ├── affectvision_senet.onnx          # Exported CPU ONNX emotion CNN (default backend model)
│   └── face_detection_yunet_2023mar.onnx # Official OpenCV YuNet 5-landmark face detector
├── backend/                   # Modular FastAPI inference service
│   ├── app/
│   │   ├── config.py          # Defaults to mode=onnx, models/affectvision_senet.onnx
│   │   ├── main.py            # /health, /api/v1/model/status, /predict, /api/v1/predict
│   │   ├── schemas.py         # Backward-compatible API response contract
│   │   └── services/
│   │       ├── base.py        # Provider interface
│   │       ├── face_detector.py # OpenCV YuNet + 5-landmark RAF-DB alignment (Haar fallback)
│   │       ├── onnx_provider.py # Real CPU ONNX inference adapter (active default)
│   │       ├── mock_provider.py # Optional mock/unconnected testing modes
│   │       └── factory.py     # Mode selector
│   └── tests/
└── frontend/                  # React 18 + Vite 6 application
    ├── src/
    │   ├── components/        # Navbar, Hero, EmotionStudio, AnalyticsPanel, etc.
    │   ├── data/              # Canonical 7 emotions, tech stack, verified model metrics
    │   ├── services/          # FastAPI HTTP client with strict validation
    │   └── styles/            # Design tokens, global, sections, studio CSS
    └── tests/                 # Node API contract tests
```

## Active Trained Model Summary (`AffectVisionSENet`)

| Metric | Value |
| --- | --- |
| Architecture | Custom SE-ResNet CNN (random init) |
| Parameters | 523,507 |
| Dataset | RAF-DB (11,043 train / 1,228 val / 3,068 official test) |
| Best Epoch | 16 / 18 |
| Official Test Accuracy | **79.34%** |
| Macro F1 | **69.68%** |
| Weighted F1 | **79.23%** |
| Input Tensor | `(batch, 3, 64, 64)` `float32` RGB normalized to `[-1, 1]` |
| Output Tensor | `(batch, 7)` raw logits → Softmax (`angry, disgust, fear, happy, neutral, sad, surprise`) |
| ONNX Parity (64 val images) | 100.00% agreement (`max_abs_diff = 2.34e-06`) |
| ONNX Model Path | `D:\new webfor website\models\affectvision_senet.onnx` (2.01 MB) |

> Existing project files under `D:\AffectVision-Web` and `D:\AffectVision-Research` remain completely untouched.

## Run Locally

### 1. Start the FastAPI Backend (loads `models/affectvision_senet.onnx` automatically)

```powershell
cd "D:\new webfor website\backend"
& "D:\AffectVision-Web\backend\.venv\Scripts\python.exe" -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Interactive API docs: `http://127.0.0.1:8000/docs`

Optional env overrides:
- `AFFECTVISION_MODEL_MODE=mock` or `unconnected` to disable ONNX inference for UI testing.
- `AFFECTVISION_ONNX_PATH=D:\path\to\another.onnx` to swap in another compatible ONNX model.

### 2. Start the React + Vite Frontend

```powershell
cd "D:\new webfor website\frontend"
npm.cmd run dev
```

Open `http://127.0.0.1:5173`. Production build preview runs on `http://127.0.0.1:4173` via `npm.cmd run preview`.
