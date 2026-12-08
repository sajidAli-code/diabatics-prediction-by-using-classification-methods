# Clinical Diabetes Risk Prediction & ML Analytics Platform

A full-stack machine learning web application for **clinical diabetes risk stratification and model interpretability**. It pairs a calibrated **Support Vector Machine (RBF-SVM)** inference and analytics API built with **FastAPI** and **scikit-learn** with a two-page **Next.js (App Router + TypeScript + Tailwind CSS)** clinical dashboard.

---

## Project Overview

Diabetes screening relies on combining demographic, anthropometric, and laboratory measurements. This project turns a supervised classification pipeline trained on the **Pima Indians Diabetes dataset** (768 patient records, 8 diagnostic features) into a production-ready web platform:

1. **Interactive Risk Predictor (`/`)** — Collects patient measurements, computes Body Mass Index (BMI) automatically from height and weight, handles biological sex and optional pregnancy counts cleanly, and returns real-time class predictions, calibrated probabilities, and risk tiers from FastAPI.
2. **Model & Data Insights (`/model-insights`)** — Explains how the model was trained and evaluated with interactive charts covering SMOTE class balancing, 2D clinical separation, 8-bin feature histograms, a 9×9 Pearson correlation heatmap, 4-classifier benchmarks, ROC curves, confusion matrices, and SVM permutation feature importance.

---

## Machine Learning Pipeline & Model Benchmark

### 1. Dataset & Preprocessing
- **Source Cohort**: 768 patient records (`500` Non-Diabetic, `268` Diabetic) across 8 clinical features:
  - `preg` — Number of pregnancies (optional on the UI; defaults to `0`, auto-locked to `0` for male patients)
  - `plas` — 2-hour plasma glucose concentration (`mg/dL`)
  - `pres` — Diastolic blood pressure (`mm Hg`)
  - `skin` — Triceps skinfold thickness (`mm`)
  - `test` — 2-hour serum insulin (`mu U/ml`)
  - `mass` — Body Mass Index (`kg/m²`, derived automatically on the frontend from `height` in cm and `weight` in kg)
  - `pedi` — Diabetes Pedigree Function (hereditary risk score)
  - `age` — Patient age (`years`)
- **SMOTE Class Balancing**: Oversamples the minority Diabetic class (`268` → `500`) using `k=5` nearest-neighbor synthesis (`1,000` total balanced records).
- **Feature Normalization**: `MinMaxScaler` scales all 8 features to `[0.0, 1.0]` inside a coupled `scikit-learn` `Pipeline` (`backend/artifacts/diabetes_pipeline.joblib`) so inference inputs always receive the exact training transformation.
- **Holdout Split**: 70% training (`700` samples) / 30% evaluation (`300` samples).

### 2. Classifier Benchmark (300-Sample Holdout Test Set)

Four supervised classification architectures were trained on the same scaled SMOTE split and evaluated on the 300 held-out test records:

| Classifier | Accuracy | F1-Score | ROC-AUC | Status |
| :--- | :---: | :---: | :---: | :--- |
| **Support Vector Machine (RBF-SVM)** | **81.0%** | **80.1%** | **0.904** | **Selected & Exported** |
| Logistic Regression | 80.0% | 79.3% | 0.880 | Benchmarked |
| Neural Network (MLP, 8 hidden units) | 79.0% | 79.7% | 0.857 | Benchmarked |
| Decision Tree (CART) | 74.3% | 73.2% | 0.743 | Benchmarked |

The winning **RBF-SVM** uses Platt probability calibration (`SVC(probability=True)`) to output calibrated `0%–100%` risk probabilities alongside binary `0` / `1` predictions, mapped into three risk tiers:
- **Low Risk**: probability `< 35%`
- **Moderate Risk**: probability `35% – 64%`
- **High Risk**: probability `>= 65%`

---

## Dashboard Features

- **Smart Clinical Intake Form (`/`)**:
  - **Biological Sex Toggle**: Selecting `Male` sets pregnancies to `0` (`N/A · male`); for `Female`, pregnancies remain optional and default to `0` if left blank.
  - **Height & Weight → Auto-BMI**: Users enter standing height (`cm`) and body weight (`kg`), and Next.js calculates BMI (`kg/m²`) with live category badges (`Underweight`, `Normal`, `Overweight`, `Obese`).
  - **Click-to-Explain Tooltips (`?`)**: Accessible clinical summary popovers for every input field, dismissible with outside click or `Escape`.
  - **One-Click Sample Presets**: `Low-Risk Sample`, `High-Risk Sample`, and `Clear` controls for rapid testing.
- **Model & Data Insights (`/model-insights`)**:
  - 5-stage pipeline walkthrough, SMOTE before/after bars, `Glucose × BMI` / `Glucose × Age` scatter plot, interactive 8-bin outcome histograms, 9×9 Pearson correlation matrix, descriptive statistics & zero-encoding audit table, 4-model metric switcher, ROC curve plot, interactive 2×2 confusion matrices, and SVM permutation feature importance.

---

## Tech Stack

- **Backend**: Python 3.12, FastAPI, Pydantic v2, Uvicorn, scikit-learn `1.9.1`, joblib, NumPy
- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Manrope & JetBrains Mono fonts, Material Symbols Outlined icons
- **Testing**: `pytest` + `TestClient` (backend), ESLint + `next build` (frontend)

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Service summary and route links |
| `GET` | `/health` | Readiness check (`{"status": "ok", "model_loaded": true}`) |
| `GET` | `/model-info` | Model metadata, test metrics, and full dataset/model analytics |
| `GET` | `/analytics` | Full dataset and 4-classifier analytics payload |
| `POST` | `/predict` | Validates 8 clinical inputs (`preg` optional, defaults to `0`) and returns `prediction`, `label`, `probability`, `risk_level`, and `model_name` |

Interactive Swagger documentation is available locally at `http://127.0.0.1:8000/docs`.

---

## Local Development Setup

### 1. Backend (FastAPI)

```powershell
# Create virtual environment
python -m venv backend\.venv

# Install dev & runtime dependencies
backend\.venv\Scripts\pip.exe install -r backend\requirements-dev.txt

# (Optional) Re-export model pipeline & analytics from CSV
backend\.venv\Scripts\python.exe backend\scripts\export_model.py

# Run backend tests
$env:PYTHONPATH = (Resolve-Path backend).Path
backend\.venv\Scripts\pytest.exe backend\tests -v

# Start FastAPI server (http://127.0.0.1:8000)
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

### 2. Frontend (Next.js)

```powershell
cd frontend
copy .env.local.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Production Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the step-by-step guide to deploying the **Next.js frontend on Vercel (free)** and the **FastAPI backend on Render or Koyeb (free)**.
