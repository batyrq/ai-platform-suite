from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from ml.abtest_stats import run_ab_test
import pandas as pd
import io

router = APIRouter()


@router.post("/analyze")
async def analyze(
    file: UploadFile = File(...),
    metric_type: str = Form("continuous"),
    significance_level: float = Form(0.05),
):
    content = await file.read()
    df = pd.read_csv(io.StringIO(content.decode("utf-8")))

    required = {"group", "metric"}
    if not required.issubset(df.columns):
        raise HTTPException(status_code=400, detail="CSV must have 'group' and 'metric' columns")

    return run_ab_test(df, metric_type=metric_type, significance_level=significance_level)
