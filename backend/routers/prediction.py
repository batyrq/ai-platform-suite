from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from pydantic import BaseModel
from ml.prediction_model import PredictionModel
import pandas as pd
import io
from typing import Any

router = APIRouter()
model = PredictionModel()


class PredictRequest(BaseModel):
    features: dict[str, Any]


@router.post("/train")
async def train(
    file: UploadFile = File(...),
    target_column: str = Form(...),
):
    content = await file.read()
    df = pd.read_csv(io.StringIO(content.decode("utf-8")))

    if target_column not in df.columns:
        raise HTTPException(status_code=400, detail=f"Target column '{target_column}' not found in CSV")

    return model.train(df, target_column)


@router.post("/predict")
async def predict(request: PredictRequest):
    if not model.is_trained:
        raise HTTPException(status_code=400, detail="Model not trained. Upload training data first.")
    return model.predict(request.features)
