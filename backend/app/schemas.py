"""Pydantic request and response schemas for the Diabetes Prediction API."""

from typing import Literal

from pydantic import BaseModel, Field, field_validator


class DiabetesInput(BaseModel):
    """Clinical input features matching the 8 attributes of the Pima dataset."""

    preg: int = Field(
        default=0,
        ge=0,
        le=30,
        description="Number of pregnancies (optional; defaults to 0 for male patients or when omitted)",
        examples=[0],
    )
    plas: float = Field(
        ..., ge=0, le=400, description="Plasma glucose concentration (mg/dL)", examples=[120]
    )
    pres: float = Field(
        ..., ge=0, le=250, description="Diastolic blood pressure (mm Hg)", examples=[70]
    )
    skin: float = Field(
        ..., ge=0, le=150, description="Triceps skinfold thickness (mm)", examples=[25]
    )
    test: float = Field(
        ..., ge=0, le=1200, description="2-Hour serum insulin (mu U/ml)", examples=[80]
    )
    mass: float = Field(
        ..., ge=0, le=100, description="Body mass index (kg/m^2)", examples=[32.0]
    )
    pedi: float = Field(
        ..., ge=0, le=5, description="Diabetes pedigree function", examples=[0.47]
    )
    age: int = Field(..., ge=1, le=120, description="Age in years", examples=[33])

    @field_validator("preg", mode="before")
    @classmethod
    def default_none_preg_to_zero(cls, value: object) -> object:
        if value is None or value == "":
            return 0
        return value


class PredictionResponse(BaseModel):
    """Prediction output returned by POST /predict."""

    prediction: Literal[0, 1]
    label: Literal["Non-Diabetic", "Diabetic"]
    probability: float = Field(..., ge=0.0, le=1.0)
    risk_level: Literal["Low", "Moderate", "High"]
    model_name: str


class HealthResponse(BaseModel):
    """Health check response returned by GET /health."""

    status: Literal["ok"]
    model_loaded: bool
