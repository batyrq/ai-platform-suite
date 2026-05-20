from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from pydantic import BaseModel
from typing import Any
from database import get_db
from models import Experiment, Run, Metric

router = APIRouter()


class ExperimentCreate(BaseModel):
    name: str
    description: str = ""


class RunCreate(BaseModel):
    metrics: dict[str, float] = {}
    params: dict[str, Any] = {}
    tags: list[str] = []


@router.post("")
async def create_experiment(data: ExperimentCreate, db: AsyncSession = Depends(get_db)):
    exp = Experiment(name=data.name, description=data.description)
    db.add(exp)
    await db.commit()
    await db.refresh(exp)
    return {"id": exp.id, "name": exp.name, "description": exp.description, "created_at": exp.created_at}


@router.get("")
async def list_experiments(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Experiment).order_by(Experiment.created_at.desc()))
    exps = result.scalars().all()
    return [{"id": e.id, "name": e.name, "description": e.description, "created_at": e.created_at} for e in exps]


@router.post("/{experiment_id}/runs")
async def log_run(experiment_id: int, data: RunCreate, db: AsyncSession = Depends(get_db)):
    exp = await db.get(Experiment, experiment_id)
    if not exp:
        raise HTTPException(status_code=404, detail="Experiment not found")

    run = Run(experiment_id=experiment_id, params=data.params, tags=data.tags)
    db.add(run)
    await db.flush()

    for name, value in data.metrics.items():
        db.add(Metric(run_id=run.id, name=name, value=value))

    await db.commit()
    await db.refresh(run)
    return {
        "id": run.id,
        "experiment_id": run.experiment_id,
        "params": run.params,
        "tags": run.tags,
        "metrics": data.metrics,
        "created_at": run.created_at,
    }


@router.get("/{experiment_id}/runs")
async def list_runs(experiment_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Run)
        .where(Run.experiment_id == experiment_id)
        .options(selectinload(Run.metrics))
        .order_by(Run.created_at)
    )
    runs = result.scalars().all()
    return [
        {
            "id": r.id,
            "params": r.params,
            "tags": r.tags,
            "created_at": r.created_at,
            "metrics": {m.name: m.value for m in r.metrics},
        }
        for r in runs
    ]


@router.get("/{experiment_id}/compare")
async def compare_runs(experiment_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Run)
        .where(Run.experiment_id == experiment_id)
        .options(selectinload(Run.metrics))
        .order_by(Run.created_at)
    )
    runs = result.scalars().all()
    return [
        {
            "id": r.id,
            "params": r.params,
            "tags": r.tags,
            "created_at": r.created_at,
            "metrics": {m.name: m.value for m in r.metrics},
        }
        for r in runs
    ]
