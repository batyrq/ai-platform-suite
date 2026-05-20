from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from database import create_tables
from routers import experiments, realtime, anomaly, detection, podcast, recommendations, prediction, abtest


@asynccontextmanager
async def lifespan(app: FastAPI):
    await create_tables()
    yield


app = FastAPI(title="AI Platform Suite", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(experiments.router, prefix="/experiments", tags=["experiments"])
app.include_router(realtime.router, prefix="/ws", tags=["realtime"])
app.include_router(anomaly.router, prefix="/anomaly", tags=["anomaly"])
app.include_router(detection.router, prefix="/detection", tags=["detection"])
app.include_router(podcast.router, prefix="/podcast", tags=["podcast"])
app.include_router(recommendations.router, prefix="/recommendations", tags=["recommendations"])
app.include_router(prediction.router, prefix="/prediction", tags=["prediction"])
app.include_router(abtest.router, prefix="/abtest", tags=["abtest"])


@app.get("/health")
async def health():
    return {"status": "ok", "service": "AI Platform Suite"}
