"""API tests for the FastAPI Diabetes Prediction service."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app


def test_root_and_health_endpoints() -> None:
    with TestClient(app) as client:
        root_resp = client.get("/")
        health_resp = client.get("/health")

    assert root_resp.status_code == 200
    assert root_resp.json()["service"] == "Diabetes Prediction API"

    assert health_resp.status_code == 200
    body = health_resp.json()
    assert body["status"] == "ok"
    assert body["model_loaded"] is True


def test_model_info_and_analytics_endpoints() -> None:
    with TestClient(app) as client:
        response = client.get("/model-info")
        analytics_resp = client.get("/analytics")
    assert response.status_code == 200
    assert analytics_resp.status_code == 200
    body = analytics_resp.json()
    assert body["model_name"] == "Support Vector Machine (SVC)"
    assert body["dataset_records"] == 768
    assert body["resampled_records"] == 1000
    assert len(body["feature_order"]) == 8
    assert body["metrics"]["accuracy"] >= 0.80
    assert len(body["feature_stats"]) == 8
    assert len(body["correlations"]["matrix"]) == 9
    assert len(body["model_comparison"]) == 4
    assert body["svm_details"]["total_support_vectors"] > 0


def test_predict_dashboard_low_and_high_risk_presets() -> None:
    low_risk = {
        "age": 26,
        "preg": 1,
        "mass": 23.4,
        "pedi": 0.24,
        "plas": 92,
        "pres": 68,
        "skin": 18,
        "test": 76,
    }
    high_risk = {
        "age": 48,
        "preg": 6,
        "mass": 36.8,
        "pedi": 0.89,
        "plas": 174,
        "pres": 88,
        "skin": 34,
        "test": 210,
    }
    with TestClient(app) as client:
        low_resp = client.post("/predict", json=low_risk)
        high_resp = client.post("/predict", json=high_risk)

    assert low_resp.status_code == 200
    low_data = low_resp.json()
    assert low_data["prediction"] == 0
    assert low_data["label"] == "Non-Diabetic"
    assert low_data["risk_level"] == "Low"
    assert 0.0 <= low_data["probability"] < 0.35

    assert high_resp.status_code == 200
    high_data = high_resp.json()
    assert high_data["prediction"] == 1
    assert high_data["label"] == "Diabetic"
    assert high_data["risk_level"] == "High"
    assert high_data["probability"] >= 0.65


def test_predict_allows_omitted_or_null_pregnancies_for_male_patients() -> None:
    male_payload_omitted = {
        "age": 35,
        "mass": 24.2,
        "pedi": 0.28,
        "plas": 98,
        "pres": 72,
        "skin": 20,
        "test": 82,
    }
    male_payload_null = {**male_payload_omitted, "preg": None}

    with TestClient(app) as client:
        resp_omitted = client.post("/predict", json=male_payload_omitted)
        resp_null = client.post("/predict", json=male_payload_null)

    assert resp_omitted.status_code == 200
    assert resp_null.status_code == 200
    assert resp_omitted.json() == resp_null.json()


def test_predict_rejects_invalid_values() -> None:
    invalid_payload = {
        "preg": -1,
        "plas": 120,
        "pres": 70,
        "skin": 20,
        "test": 80,
        "mass": 30.0,
        "pedi": 0.5,
        "age": 0,
    }
    with TestClient(app) as client:
        response = client.post("/predict", json=invalid_payload)
    assert response.status_code == 422


def test_cors_preflight_allows_localhost_frontend() -> None:
    with TestClient(app) as client:
        response = client.options(
            "/predict",
            headers={
                "Origin": "http://localhost:3000",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Content-Type",
            },
        )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:3000"
