"""Model loader and inference wrapper for the exported scikit-learn pipeline."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
import numpy as np

from app.schemas import DiabetesInput, PredictionResponse


def classify_risk_level(probability: float) -> str:
    """Map predicted diabetes probability into a simple risk tier."""
    if probability < 0.35:
        return "Low"
    if probability < 0.65:
        return "Moderate"
    return "High"


class DiabetesPredictor:
    """Loads the exported pipeline and metadata once and serves predictions."""

    def __init__(self, artifacts_dir: Path | None = None) -> None:
        base_dir = artifacts_dir or Path(__file__).resolve().parents[1] / "artifacts"
        self.pipeline_path = base_dir / "diabetes_pipeline.joblib"
        self.metadata_path = base_dir / "model_metadata.json"

        if not self.pipeline_path.exists():
            raise FileNotFoundError(
                f"Model artifact not found at {self.pipeline_path}. Run scripts/export_model.py first."
            )

        self.pipeline = joblib.load(self.pipeline_path)
        self.metadata: dict[str, Any] = {}
        if self.metadata_path.exists():
            self.metadata = json.loads(self.metadata_path.read_text(encoding="utf-8"))

    def predict(self, payload: DiabetesInput) -> PredictionResponse:
        """Run scaling + SVM inference for a single patient record."""
        features = np.array(
            [
                [
                    float(payload.preg),
                    float(payload.plas),
                    float(payload.pres),
                    float(payload.skin),
                    float(payload.test),
                    float(payload.mass),
                    float(payload.pedi),
                    float(payload.age),
                ]
            ],
            dtype=float,
        )

        raw_pred = int(self.pipeline.predict(features)[0])
        proba_positive = float(self.pipeline.predict_proba(features)[0][1])

        return PredictionResponse(
            prediction=1 if raw_pred == 1 else 0,
            label="Diabetic" if raw_pred == 1 else "Non-Diabetic",
            probability=round(proba_positive, 4),
            risk_level=classify_risk_level(proba_positive),
            model_name=self.metadata.get("model_name", "Support Vector Machine (SVC)"),
        )
