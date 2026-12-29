# AffectVision FastAPI backend

The backend loads the AffectVision RAF-DB CNN and OpenCV face detector once during FastAPI startup. The default model location is D:\AffectVision-Research\models\accuracy_tuning\affectvision_rafdb.onnx. The original FER2013 model remains preserved at D:\AffectVision-Research\models\affectvision_cnn.onnx. Set AFFECTVISION_ONNX_PATH to override the active model path.

## Install and run on Windows

From PowerShell:

```powershell
cd D:\AffectVision-Web\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

The interactive API documentation is available at `http://127.0.0.1:8000/docs`.

## Endpoints

- `GET /health` reports API and CPU model readiness.
- `POST /predict` accepts a multipart form upload named `file`.
- `GET /api/v1/model/status` and `POST /api/v1/predict` remain available for the existing frontend client.

Example request:

```powershell
curl.exe -F "file=@D:\path\to\face.jpg" http://127.0.0.1:8000/predict
```

The prediction response contains the expression, its Softmax confidence, probabilities for all seven classes in model order, and face-detection fields. The active RAF-DB model accepts an RGB float32 tensor shaped (1, 3, 64, 64) with values normalized to [-1, 1]. Haar detection supplies face status and box metadata; classification uses the complete decoded image, converted from BGR to RGB, resized with OpenCV `INTER_AREA`, and normalized to [-1, 1]. Invalid or empty images return HTTP 400; uploads over 10 MB return HTTP 413. An image with no detected face returns HTTP 200 with status `no_face`, an explanatory message, and no expression or probabilities.

OpenCV's frontal-face Haar cascade detects faces; this is a face detector, not an emotion-recognition model. If several faces are found, classification still uses the complete image. The largest detected face box is returned as metadata; equal-area boxes are resolved top-to-bottom and then left-to-right. The total face count is also returned.

## Run API tests

Install test dependencies and run the tests from the backend directory:

```powershell
python -m pip install -r requirements-dev.txt
python -m pytest -q
```

Tests use real FER2013 PublicTest and PrivateTest sample images read from the sibling `AffectVision-Research` folder; they do not modify or copy the dataset.
