from fastapi import APIRouter, UploadFile, File, Form
from ml.detection_model import run_detection

router = APIRouter()


@router.post("/detect")
async def detect(
    file: UploadFile = File(...),
    confidence_threshold: float = Form(0.25),
):
    content = await file.read()
    return run_detection(content, confidence_threshold=confidence_threshold)
