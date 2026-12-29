"""Train, evaluate, export, and verify AffectVisionSENet on RAF-DB (CPU).

Read-only access to D:\\AffectVision-Research\\dataset\\raf_db.
Writes ALL outputs strictly inside D:\\new webfor website\\ml\\artifacts and
D:\\new webfor website\\models\\affectvision_senet.onnx.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import random
import time
from pathlib import Path
from typing import Any

import cv2
import numpy as np
import torch
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score
from sklearn.model_selection import StratifiedShuffleSplit
from torch import nn
from torch.utils.data import DataLoader, Dataset

from model import AffectVisionSENet, CLASS_NAMES, INPUT_SHAPE, count_parameters

RAF_LABEL_TO_EMOTION = {
    1: "surprise",
    2: "fear",
    3: "disgust",
    4: "happy",
    5: "sad",
    6: "angry",
    7: "neutral",
}
EMOTION_TO_INDEX = {name: i for i, name in enumerate(CLASS_NAMES)}
DEFAULT_DATASET_ROOT = Path(r"D:\AffectVision-Research\dataset\raf_db")
PROJECT_ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS_DIR = PROJECT_ROOT / "ml" / "artifacts"
EXPORT_ONNX_PATH = PROJECT_ROOT / "models" / "affectvision_senet.onnx"


def seed_everything(seed: int) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def load_rafdb_images_to_ram(dataset_root: Path, split: str) -> tuple[np.ndarray, np.ndarray]:
    """Load split as (N, 64, 64, 3) uint8 RGB array and (N,) int64 label indices."""
    labels_csv = dataset_root / f"{split}_labels.csv"
    img_root = dataset_root / "DATASET" / split
    if not labels_csv.is_file() or not img_root.is_dir():
        raise FileNotFoundError(f"Missing RAF-DB {split} split under {dataset_root}")

    images: list[np.ndarray] = []
    labels: list[int] = []
    with labels_csv.open("r", newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            code = int(row["label"])
            emotion = RAF_LABEL_TO_EMOTION[code]
            path = img_root / str(code) / row["image"]
            bgr = cv2.imread(str(path), cv2.IMREAD_COLOR)
            if bgr is None:
                continue
            rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
            resized = cv2.resize(rgb, (64, 64), interpolation=cv2.INTER_AREA)
            images.append(resized)
            labels.append(EMOTION_TO_INDEX[emotion])

    return np.stack(images, axis=0), np.asarray(labels, dtype=np.int64)


class InMemoryEmotionDataset(Dataset):
    """Fast RAM-backed dataset with lightweight CPU-friendly augmentations."""

    def __init__(self, images: np.ndarray, labels: np.ndarray, augment: bool = False) -> None:
        self.images = images
        self.labels = labels
        self.augment = augment

    def __len__(self) -> int:
        return len(self.labels)

    def __getitem__(self, idx: int) -> tuple[torch.Tensor, int]:
        img = self.images[idx]
        if self.augment:
            img = img.copy()
            # Random horizontal flip
            if random.random() < 0.5:
                img = img[:, ::-1, :]
            # Random small crop/shift (pads 4px then crops back to 64x64)
            if random.random() < 0.7:
                pad = 4
                padded = cv2.copyMakeBorder(img, pad, pad, pad, pad, cv2.BORDER_REFLECT_101)
                top = random.randint(0, 2 * pad)
                left = random.randint(0, 2 * pad)
                img = padded[top : top + 64, left : left + 64]
            # Random mild brightness/contrast jitter
            if random.random() < 0.6:
                alpha = random.uniform(0.85, 1.15)
                beta = random.uniform(-14.0, 14.0)
                img = np.clip(img.astype(np.float32) * alpha + beta, 0, 255).astype(np.uint8)
            # Random erasing (small patch occlusion for robustness)
            if random.random() < 0.25:
                eh = random.randint(6, 14)
                ew = random.randint(6, 14)
                ey = random.randint(0, 64 - eh)
                ex = random.randint(0, 64 - ew)
                img[ey : ey + eh, ex : ex + ew] = 127

        normalized = (img.astype(np.float32) / np.float32(127.5)) - np.float32(1.0)
        tensor = torch.from_numpy(np.ascontiguousarray(normalized.transpose(2, 0, 1)))
        return tensor, int(self.labels[idx])


@torch.inference_mode()
def evaluate_model(
    model: nn.Module, loader: DataLoader, device: torch.device
) -> tuple[np.ndarray, np.ndarray, float]:
    model.eval()
    preds: list[np.ndarray] = []
    targets: list[np.ndarray] = []
    total_loss = 0.0
    total_n = 0
    criterion = nn.CrossEntropyLoss()
    for x, y in loader:
        x = x.to(device)
        y = y.to(device)
        logits = model(x)
        loss = criterion(logits, y)
        total_loss += float(loss.item()) * y.size(0)
        total_n += y.size(0)
        preds.append(logits.argmax(dim=1).cpu().numpy())
        targets.append(y.cpu().numpy())
    return np.concatenate(targets), np.concatenate(preds), total_loss / max(1, total_n)


def export_onnx_and_verify(
    model: nn.Module,
    onnx_path: Path,
    sample_images_uint8: np.ndarray,
) -> dict[str, Any]:
    import onnx
    import onnxruntime as ort

    model.eval().cpu()
    dummy = torch.zeros(1, *INPUT_SHAPE, dtype=torch.float32)
    onnx_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = onnx_path.with_suffix(".onnx.tmp")

    torch.onnx.export(
        model,
        dummy,
        str(tmp_path),
        export_params=True,
        opset_version=17,
        do_constant_folding=True,
        input_names=["images"],
        output_names=["logits"],
        dynamic_axes={"images": {0: "batch_size"}, "logits": {0: "batch_size"}},
        dynamo=False,
    )

    graph = onnx.load(str(tmp_path))
    onnx.checker.check_model(graph)

    meta_pairs = {
        "affectvision.model_name": "AffectVisionSENet",
        "affectvision.dataset": "RAF-DB",
        "affectvision.class_order": json.dumps(list(CLASS_NAMES)),
        "affectvision.input_shape": "(batch, 3, 64, 64)",
        "affectvision.input_color": "RGB",
        "affectvision.normalization": "float32 pixel values mapped to [-1, 1]",
        "affectvision.output": "raw_logits",
    }
    for key, value in meta_pairs.items():
        entry = graph.metadata_props.add()
        entry.key = key
        entry.value = value
    onnx.save(graph, str(tmp_path))
    tmp_path.replace(onnx_path)

    # Parity check on up to 64 real validation images
    subset = sample_images_uint8[:64]
    batch_np = (
        (subset.astype(np.float32) / np.float32(127.5)) - np.float32(1.0)
    ).transpose(0, 3, 1, 2)
    batch_np = np.ascontiguousarray(batch_np, dtype=np.float32)
    with torch.inference_mode():
        pt_logits = model(torch.from_numpy(batch_np)).numpy()

    sess = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    inp_name = sess.get_inputs()[0].name
    out_name = sess.get_outputs()[0].name
    ort_logits = sess.run([out_name], {inp_name: batch_np})[0]

    max_diff = float(np.max(np.abs(pt_logits - ort_logits)))
    agree = float(np.mean(pt_logits.argmax(axis=1) == ort_logits.argmax(axis=1)))
    if max_diff > 1e-3:
        raise RuntimeError(f"ONNX parity check failed: max_abs_diff={max_diff}")

    return {
        "onnx_path": str(onnx_path),
        "onnx_size_bytes": onnx_path.stat().st_size,
        "onnx_sha256": sha256_file(onnx_path),
        "providers": sess.get_providers(),
        "input_name": inp_name,
        "input_shape": sess.get_inputs()[0].shape,
        "output_name": out_name,
        "output_shape": sess.get_outputs()[0].shape,
        "parity_samples": int(len(subset)),
        "parity_max_abs_diff": max_diff,
        "parity_agreement": agree,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset-root", type=Path, default=DEFAULT_DATASET_ROOT)
    parser.add_argument("--epochs", type=int, default=18)
    parser.add_argument("--batch-size", type=int, default=64)
    parser.add_argument("--lr", type=float, default=1.8e-3)
    parser.add_argument("--threads", type=int, default=10)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    seed_everything(args.seed)
    torch.set_num_threads(args.threads)
    device = torch.device("cpu")
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

    t0 = time.perf_counter()
    print(f"[1/4] Loading RAF-DB images into RAM from {args.dataset_root} ...", flush=True)
    x_all, y_all = load_rafdb_images_to_ram(args.dataset_root, "train")
    x_test, y_test = load_rafdb_images_to_ram(args.dataset_root, "test")
    print(
        f"Loaded train={len(y_all)} test={len(y_test)} in {time.perf_counter() - t0:.1f}s",
        flush=True,
    )

    # Stratified 90/10 train/val split (test set stays completely untouched until end)
    splitter = StratifiedShuffleSplit(n_splits=1, test_size=0.10, random_state=args.seed)
    train_idx, val_idx = next(splitter.split(x_all, y_all))
    x_train, y_train = x_all[train_idx], y_all[train_idx]
    x_val, y_val = x_all[val_idx], y_all[val_idx]

    train_loader = DataLoader(
        InMemoryEmotionDataset(x_train, y_train, augment=True),
        batch_size=args.batch_size,
        shuffle=True,
        num_workers=0,
    )
    val_loader = DataLoader(
        InMemoryEmotionDataset(x_val, y_val, augment=False),
        batch_size=128,
        shuffle=False,
        num_workers=0,
    )
    test_loader = DataLoader(
        InMemoryEmotionDataset(x_test, y_test, augment=False),
        batch_size=128,
        shuffle=False,
        num_workers=0,
    )

    # Gentle damped inverse-frequency class weights to help minority classes
    counts = np.bincount(y_train, minlength=len(CLASS_NAMES)).astype(np.float32)
    weights = (counts.sum() / (len(CLASS_NAMES) * np.maximum(counts, 1.0))) ** 0.35
    weights = weights / weights.mean()
    class_weights = torch.tensor(weights, dtype=torch.float32, device=device)
    print(
        "Class counts (train):",
        {CLASS_NAMES[i]: int(counts[i]) for i in range(len(CLASS_NAMES))},
        flush=True,
    )

    model = AffectVisionSENet(num_classes=len(CLASS_NAMES), dropout=0.35).to(device)
    param_count = count_parameters(model)
    print(
        f"[2/4] Training AffectVisionSENet ({param_count:,} params) for {args.epochs} epochs on CPU ({args.threads} threads) ...",
        flush=True,
    )

    criterion = nn.CrossEntropyLoss(weight=class_weights, label_smoothing=0.05)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=2e-4)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(
        optimizer, T_max=args.epochs, eta_min=1e-5
    )

    best_score = -1.0
    best_epoch = 0
    best_state: dict[str, torch.Tensor] | None = None
    history: list[dict[str, float]] = []

    for epoch in range(1, args.epochs + 1):
        ep_start = time.perf_counter()
        model.train()
        running_loss = 0.0
        seen = 0
        for bx, by in train_loader:
            bx = bx.to(device)
            by = by.to(device)
            optimizer.zero_grad(set_to_none=True)
            logits = model(bx)
            loss = criterion(logits, by)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 2.0)
            optimizer.step()
            running_loss += float(loss.item()) * by.size(0)
            seen += by.size(0)
        scheduler.step()

        train_loss = running_loss / max(1, seen)
        yt_v, yp_v, val_loss = evaluate_model(model, val_loader, device)
        val_acc = float(accuracy_score(yt_v, yp_v))
        val_mf1 = float(f1_score(yt_v, yp_v, average="macro"))
        score = 0.55 * val_acc + 0.45 * val_mf1
        ep_time = time.perf_counter() - ep_start
        lr_now = optimizer.param_groups[0]["lr"]

        marker = ""
        if score > best_score:
            best_score = score
            best_epoch = epoch
            best_state = {k: v.detach().cpu().clone() for k, v in model.state_dict().items()}
            marker = " *BEST*"

        history.append(
            {
                "epoch": epoch,
                "train_loss": round(train_loss, 4),
                "val_loss": round(val_loss, 4),
                "val_acc": round(val_acc, 4),
                "val_macro_f1": round(val_mf1, 4),
                "lr": round(lr_now, 6),
                "seconds": round(ep_time, 1),
            }
        )
        print(
            f"Epoch {epoch:02d}/{args.epochs:02d} | "
            f"train_loss={train_loss:.4f} val_loss={val_loss:.4f} "
            f"val_acc={val_acc*100:.2f}% val_mF1={val_mf1*100:.2f}% "
            f"lr={lr_now:.5f} ({ep_time:.1f}s){marker}",
            flush=True,
        )

    assert best_state is not None
    model.load_state_dict(best_state)

    ckpt_path = ARTIFACTS_DIR / "affectvision_senet_best.pt"
    torch.save(
        {
            "architecture": "AffectVisionSENet",
            "best_epoch": best_epoch,
            "class_names": list(CLASS_NAMES),
            "input_shape": list(INPUT_SHAPE),
            "parameters": param_count,
            "model_state_dict": best_state,
        },
        ckpt_path,
    )

    print(f"[3/4] Exporting best epoch {best_epoch} to ONNX: {EXPORT_ONNX_PATH} ...", flush=True)
    export_info = export_onnx_and_verify(model, EXPORT_ONNX_PATH, x_val)
    print(
        f"ONNX export OK | size={export_info['onnx_size_bytes']/1024:.1f} KB "
        f"max_diff={export_info['parity_max_abs_diff']:.2e} "
        f"agree={export_info['parity_agreement']*100:.2f}%",
        flush=True,
    )

    print("[4/4] One-time evaluation on official RAF-DB test set (3,068 images) ...", flush=True)
    yt, yp, test_loss = evaluate_model(model, test_loader, device)
    test_acc = float(accuracy_score(yt, yp))
    test_mf1 = float(f1_score(yt, yp, average="macro"))
    test_wf1 = float(f1_score(yt, yp, average="weighted"))
    report_dict = classification_report(
        yt, yp, target_names=list(CLASS_NAMES), output_dict=True, zero_division=0
    )
    cm = confusion_matrix(yt, yp).tolist()

    summary = {
        "architecture": "AffectVisionSENet",
        "parameters": param_count,
        "dataset": "RAF-DB",
        "train_samples": int(len(y_train)),
        "val_samples": int(len(y_val)),
        "test_samples": int(len(y_test)),
        "epochs_trained": args.epochs,
        "best_epoch": best_epoch,
        "test_loss": round(test_loss, 4),
        "test_accuracy": test_acc,
        "test_macro_f1": test_mf1,
        "test_weighted_f1": test_wf1,
        "class_names": list(CLASS_NAMES),
        "classification_report": report_dict,
        "confusion_matrix": cm,
        "export": export_info,
        "history": history,
        "total_seconds": round(time.perf_counter() - t0, 1),
    }
    report_path = ARTIFACTS_DIR / "evaluation_report.json"
    report_path.write_text(json.dumps(summary, indent=2), encoding="utf-8")

    print(
        f"TEST RESULTS | acc={test_acc*100:.2f}% macro_f1={test_mf1*100:.2f}% "
        f"weighted_f1={test_wf1*100:.2f}% | total={summary['total_seconds']}s",
        flush=True,
    )
    print(f"Saved report to {report_path}", flush=True)


if __name__ == "__main__":
    main()
