/* Canonical emotion order — ALWAYS Angry, Disgust, Fear, Happy, Neutral, Sad, Surprise */
export const EMOTION_ORDER = [
  "angry",
  "disgust",
  "fear",
  "happy",
  "neutral",
  "sad",
  "surprise",
];

export const EMOTION_META = [
  {
    key: "angry",
    label: "Angry",
    color: "#ef4444",
    softBg: "#fef2f2",
    border: "rgba(239, 68, 68, 0.22)",
    description:
      "Characterized by lowered brows, tightened eyelids, and a tense jaw signaling frustration or intensity.",
    cues: "Furrowed brow · Tense mouth",
  },
  {
    key: "disgust",
    label: "Disgust",
    color: "#10b981",
    softBg: "#ecfdf5",
    border: "rgba(16, 185, 129, 0.22)",
    description:
      "Marked by a wrinkled nose bridge and raised upper lip reflecting aversion or strong disapproval.",
    cues: "Wrinkled nose · Raised lip",
  },
  {
    key: "fear",
    label: "Fear",
    color: "#8b5cf6",
    softBg: "#f5f3ff",
    border: "rgba(139, 92, 246, 0.22)",
    description:
      "Expressed through raised and drawn-together brows, widened eyes, and slightly stretched lips.",
    cues: "Wide eyes · Tense brow",
  },
  {
    key: "happy",
    label: "Happy",
    color: "#f59e0b",
    softBg: "#fffbeb",
    border: "rgba(245, 158, 11, 0.24)",
    description:
      "Identified by lifted cheeks, crow's feet wrinkles around the eyes, and an upturned mouth curve.",
    cues: "Raised cheeks · Broad smile",
  },
  {
    key: "neutral",
    label: "Neutral",
    color: "#64748b",
    softBg: "#f1f5f9",
    border: "rgba(100, 116, 139, 0.22)",
    description:
      "Represents a relaxed resting facial state with balanced brow position and minimal muscle tension.",
    cues: "Relaxed brow · Soft gaze",
  },
  {
    key: "sad",
    label: "Sad",
    color: "#3b82f6",
    softBg: "#eff6ff",
    border: "rgba(59, 130, 246, 0.22)",
    description:
      "Shown by drooping outer corners of the lips, slightly raised inner eyebrows, and softened eyelids.",
    cues: "Lowered lip · Inner brow lift",
  },
  {
    key: "surprise",
    label: "Surprise",
    color: "#ec4899",
    softBg: "#fdf2f8",
    border: "rgba(236, 72, 153, 0.22)",
    description:
      "Recognized by high arched eyebrows, wide-open eyes, and a dropped jaw indicating sudden reaction.",
    cues: "Arched brow · Dropped jaw",
  },
];

export const EMOTION_BY_KEY = Object.fromEntries(
  EMOTION_META.map((item) => [item.key, item])
);

export const NAV_LINKS = [
  { id: "home", label: "Home", href: "#home" },
  { id: "about", label: "About", href: "#about" },
  { id: "how-it-works", label: "How It Works", href: "#how-it-works" },
  { id: "technology", label: "Technology", href: "#technology" },
  { id: "emotion-detection", label: "Emotion Detection", href: "#emotion-detection" },
  { id: "contact", label: "Contact", href: "#contact" },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: "STEP 01",
    title: "Face Detection",
    description:
      "Identify human faces from live webcam streams or uploaded photographs using computer vision.",
    detail: "OpenCV Haar Cascade locates frontal face regions and counts every detected face.",
    key: "detect",
  },
  {
    step: "STEP 02",
    title: "Emotion Recognition",
    description:
      "Analyze facial expressions using a trained Convolutional Neural Network.",
    detail: "RGB frames resized to 64×64 and normalized to [-1, 1] run through our RAF-DB ONNX model.",
    key: "cnn",
  },
  {
    step: "STEP 03",
    title: "Emotion Analytics",
    description:
      "Generate emotion predictions and probability distributions across seven emotion categories.",
    detail: "Softmax converts raw logits into calibrated confidence and seven class probabilities.",
    key: "analytics",
  },
];

export const TECHNOLOGIES = [
  {
    name: "Python",
    role: "Core Language",
    description: "Drives data preparation, model inference orchestration, and backend API services.",
    accent: "#2563eb",
    soft: "#eff6ff",
  },
  {
    name: "Deep Learning",
    role: "AI Foundation",
    description: "Supervised representation learning trained on the real-world RAF-DB facial dataset.",
    accent: "#7c3aed",
    soft: "#f5f3ff",
  },
  {
    name: "Convolutional Neural Networks",
    role: "Model Architecture",
    description: "Extracts spatial facial features directly from RGB 64×64 inputs into seven expression logits.",
    accent: "#4f46e5",
    soft: "#eef2ff",
  },
  {
    name: "OpenCV",
    role: "Computer Vision",
    description: "Performs image decoding, BGR-to-RGB conversion, resizing, and frontal face detection.",
    accent: "#0ea5e9",
    soft: "#f0f9ff",
  },
  {
    name: "ONNX Runtime",
    role: "Inference Engine",
    description: "Runs the exported read-only AffectVision CNN reliably on CPU with deterministic latency.",
    accent: "#0284c7",
    soft: "#f0f9ff",
  },
  {
    name: "FastAPI",
    role: "REST Backend",
    description: "Serves high-performance /predict, /health, and model-status endpoints with validation.",
    accent: "#059669",
    soft: "#ecfdf5",
  },
  {
    name: "React / JavaScript",
    role: "Interactive UI",
    description: "Powers the responsive studio, webcam frame capture, drag-and-drop uploads, and analytics.",
    accent: "#2563eb",
    soft: "#eff6ff",
  },
  {
    name: "HTML",
    role: "Semantic Markup",
    description: "Accessible document structure, ARIA live announcements, and native media elements.",
    accent: "#ea580c",
    soft: "#fff7ed",
  },
  {
    name: "CSS",
    role: "Visual Design",
    description: "Custom design tokens, subtle gradients, glass navigation, animations, and responsive grids.",
    accent: "#7c3aed",
    soft: "#f5f3ff",
  },
];

/* Verified metrics from D:\new webfor website\ml\artifacts\evaluation_report.json */
export const MODEL_SPECS = [
  { label: "Training Dataset", value: "RAF-DB", note: "12,271 train/val · 3,068 test" },
  { label: "Official Test Accuracy", value: "79.34%", note: "Macro F1: 69.68% · W-F1: 79.23%" },
  { label: "Input Specification", value: "3 × 64 × 64", note: "RGB normalized to [-1, 1]" },
  { label: "Architecture", value: "SE-ResNet", note: "523K params · ONNX CPU" },
];
