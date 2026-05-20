from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
from ml.recommendation_model import RecommendationModel
import pandas as pd
import io

router = APIRouter()
model = RecommendationModel()


class PredictRequest(BaseModel):
    user_id: int
    top_n: int = 10


@router.post("/upload")
async def upload_ratings(file: UploadFile = File(...)):
    content = await file.read()
    df = pd.read_csv(io.StringIO(content.decode("utf-8")))

    required = {"user_id", "item_id", "rating"}
    if not required.issubset(df.columns):
        raise HTTPException(status_code=400, detail=f"CSV must have columns: {required}")

    stats = model.train(df)
    return {"message": "Model trained successfully", "stats": stats}


@router.post("/predict")
async def predict(request: PredictRequest):
    if not model.is_trained:
        raise HTTPException(status_code=400, detail="Model not trained. Upload ratings CSV first.")
    recommendations = model.predict(request.user_id, request.top_n)
    return {"user_id": request.user_id, "recommendations": recommendations}


@router.get("/similar/{item_id}")
async def similar_items(item_id: int):
    if not model.is_trained:
        raise HTTPException(status_code=400, detail="Model not trained. Upload ratings CSV first.")
    similar = model.similar_items(item_id)
    return {"item_id": item_id, "similar_items": similar}


@router.get("/stats")
async def get_stats():
    if not model.is_trained:
        return {"trained": False}
    return {"trained": True, **model.stats}
