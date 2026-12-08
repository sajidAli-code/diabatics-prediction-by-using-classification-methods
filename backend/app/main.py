"""FastAPI entrypoint for the Clinical Diabetes Risk Prediction API."""

from __future__ import annotations

import os
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware

from app.predictor import DiabetesPredictor
from app.schemas import DiabetesInput, HealthResponse, PredictionResponse


def _parse_allowed_origins() -> list[str]:
    raw = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
    return [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.predictor = DiabetesPredictor()
    yield


app = FastAPI(
    title="Diabetes Prediction API",
    description="Production FastAPI inference and analytics service powered by a calibrated RBF Support Vector Machine pipeline.",
    version="1.0.0",
    lifespan=lifespan,
)

allowed_origins = _parse_allowed_origins()
allowed_origin_regex = os.getenv("ALLOWED_ORIGIN_REGEX") or None

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=allowed_origin_regex,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


def _get_predictor(request: Request) -> DiabetesPredictor:
    predictor = getattr(request.app.state, "predictor", None)
    if predictor is None:
        raise HTTPException(status_code=503, detail="Model is not loaded")
    return predictor


@app.get("/")
def root() -> dict[str, str]:
    return {
        "service": "Diabetes Prediction API",
        "docs": "/docs",
        "health": "/health",
        "analytics": "/analytics",
    }


@app.get("/health", response_model=HealthResponse)
def health(request: Request) -> HealthResponse:
    predictor = getattr(request.app.state, "predictor", None)
    return HealthResponse(status="ok", model_loaded=predictor is not None)


@app.get("/model-info")
def model_info(request: Request) -> dict[str, Any]:
    predictor = _get_predictor(request)
    return predictor.metadata


@app.get("/analytics")
def analytics(request: Request) -> dict[str, Any]:
    predictor = _get_predictor(request)
    return predictor.metadata


@app.post("/predict", response_model=PredictionResponse)
def predict(payload: DiabetesInput, request: Request) -> PredictionResponse:
    predictor = _get_predictor(request)
    return predictor.predict(payload)
