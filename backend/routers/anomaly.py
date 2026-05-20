from fastapi import APIRouter, UploadFile, File, Form
from ml.anomaly_model import detect_anomalies
import pandas as pd
import io

router = APIRouter()


@router.post("/detect")
async def detect(
    file: UploadFile = File(...),
    contamination: float = Form(0.1),
):
    content = await file.read()
    df = pd.read_csv(io.StringIO(content.decode("utf-8")))
    return detect_anomalies(df, contamination=contamination)
