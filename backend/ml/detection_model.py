import numpy as np
import base64
import cv2

_model = None


def get_model():
    global _model
    if _model is None:
        from ultralytics import YOLO
        _model = YOLO("yolov8n.pt")
    return _model


def run_detection(image_bytes: bytes, confidence_threshold: float = 0.25) -> dict:
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img is None:
        return {"error": "Could not decode image"}

    model = get_model()
    results = model(img, conf=confidence_threshold, verbose=False)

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
                "bbox": {"x1": round(x1), "y1": round(y1), "x2": round(x2), "y2": round(y2)},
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
