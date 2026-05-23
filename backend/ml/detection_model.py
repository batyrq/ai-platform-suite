import base64

try:
    import numpy as np
    import cv2
    _CV2_AVAILABLE = True
except ImportError:
    _CV2_AVAILABLE = False

try:
    from ultralytics import YOLO
    _YOLO_AVAILABLE = True
except Exception:
    _YOLO_AVAILABLE = False

_model = None


def _get_model():
    global _model
    if _model is None:
        _model = YOLO("yolov8n.pt")
    return _model


def _mock_response(image_bytes: bytes) -> dict:
    return {
        "detections": [{"label": "person", "confidence": 0.91, "bbox": [100, 50, 300, 400]}],
        "annotated_image_base64": base64.b64encode(image_bytes).decode("utf-8"),
        "object_counts": {"person": 1},
        "total_detections": 1,
        "note": "YOLOv8 not available — showing mock result",
    }


def run_detection(image_bytes: bytes, confidence_threshold: float = 0.25) -> dict:
    if not _YOLO_AVAILABLE or not _CV2_AVAILABLE:
        return _mock_response(image_bytes)

    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img is None:
        return _mock_response(image_bytes)

    try:
        model = _get_model()
        results = model(img, conf=confidence_threshold, verbose=False)
    except Exception:
        return _mock_response(image_bytes)

    detections = []
    object_counts: dict[str, int] = {}
    annotated_img = results[0].plot()

    for box in results[0].boxes:
        label = results[0].names[int(box.cls)]
        confidence = float(box.conf)
        x1, y1, x2, y2 = box.xyxy[0].tolist()

        detections.append(
            {
                "label": label,
                "confidence": round(confidence, 3),
                "bbox": [round(x1), round(y1), round(x2), round(y2)],
            }
        )
        object_counts[label] = object_counts.get(label, 0) + 1

    _, buffer = cv2.imencode(".jpg", annotated_img)
    annotated_base64 = base64.b64encode(buffer).decode("utf-8")

    return {
        "detections": detections,
        "annotated_image_base64": annotated_base64,
        "object_counts": object_counts,
        "total_detections": len(detections),
    }
