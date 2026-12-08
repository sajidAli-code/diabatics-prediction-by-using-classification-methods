"""Reproduce the FYP training pipeline and export rich dataset & model analytics."""

from __future__ import annotations

import json
import warnings
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import train_test_split
from sklearn.neighbors import NearestNeighbors
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import MinMaxScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

FEATURE_COLUMNS = ["preg", "plas", "pres", "Skin", "test", "mass", "pedi", "age"]
TARGET_COLUMN = "class"

FEATURE_META: dict[str, dict[str, str]] = {
    "preg": {"label": "Pregnancies", "short": "Preg", "unit": "count"},
    "plas": {"label": "Plasma Glucose", "short": "Glucose", "unit": "mg/dL"},
    "pres": {"label": "Diastolic Blood Pressure", "short": "Blood Press.", "unit": "mm Hg"},
    "Skin": {"label": "Triceps Skinfold", "short": "Skinfold", "unit": "mm"},
    "test": {"label": "2-Hour Serum Insulin", "short": "Insulin", "unit": "mu U/ml"},
    "mass": {"label": "Body Mass Index (BMI)", "short": "BMI", "unit": "kg/m²"},
    "pedi": {"label": "Diabetes Pedigree", "short": "Pedigree", "unit": "score"},
    "age": {"label": "Age", "short": "Age", "unit": "years"},
}

# Columns in the Pima dataset where 0 biologically represents an unrecorded reading
BIOLOGICAL_NONZERO_COLS = {"plas", "pres", "Skin", "test", "mass"}


def apply_smote(
    X: np.ndarray, y: np.ndarray, k_neighbors: int = 5, random_state: int = 42
) -> tuple[np.ndarray, np.ndarray]:
    """Balance binary classes via SMOTE (uses imblearn when installed, else NearestNeighbors)."""
    try:
        from imblearn.over_sampling import SMOTE  # type: ignore

        return SMOTE(k_neighbors=k_neighbors, random_state=random_state).fit_resample(X, y)
    except ImportError:
        pass

    rng = np.random.default_rng(random_state)
    classes, counts = np.unique(y, return_counts=True)
    majority_count = int(counts.max())
    minority_class = classes[int(counts.argmin())]
    X_min = X[y == minority_class]
    n_to_generate = majority_count - len(X_min)
    if n_to_generate <= 0:
        return X, y

    nn = NearestNeighbors(n_neighbors=min(k_neighbors + 1, len(X_min))).fit(X_min)
    indices = nn.kneighbors(X_min, return_distance=False)[:, 1:]

    synthetic = np.empty((n_to_generate, X.shape[1]), dtype=float)
    sample_indices = rng.integers(0, len(X_min), size=n_to_generate)
    neighbor_choices = rng.integers(0, indices.shape[1], size=n_to_generate)
    gaps = rng.random(size=(n_to_generate, 1))

    for i in range(n_to_generate):
        idx = sample_indices[i]
        nbr_idx = indices[idx, neighbor_choices[i]]
        synthetic[i] = X_min[idx] + gaps[i] * (X_min[nbr_idx] - X_min[idx])

    X_res = np.vstack([X, synthetic])
    y_res = np.concatenate([y, np.full(n_to_generate, minority_class, dtype=y.dtype)])
    return X_res, y_res


def _downsample_roc(fpr: np.ndarray, tpr: np.ndarray, max_points: int = 32) -> list[dict[str, float]]:
    if len(fpr) <= max_points:
        idxs = np.arange(len(fpr))
    else:
        idxs = np.unique(np.linspace(0, len(fpr) - 1, max_points, dtype=int))
    return [{"fpr": round(float(fpr[i]), 4), "tpr": round(float(tpr[i]), 4)} for i in idxs]


def _compute_feature_stats(df: pd.DataFrame) -> list[dict[str, Any]]:
    stats_list: list[dict[str, Any]] = []
    neg_df = df[df[TARGET_COLUMN] == 0]
    pos_df = df[df[TARGET_COLUMN] == 1]

    for col in FEATURE_COLUMNS:
        series = df[col].astype(float)
        neg_s = neg_df[col].astype(float)
        pos_s = pos_df[col].astype(float)

        col_min = float(series.min())
        col_max = float(series.max())
        bin_edges = np.linspace(col_min, col_max, 9)
        neg_counts, _ = np.histogram(neg_s, bins=bin_edges)
        pos_counts, _ = np.histogram(pos_s, bins=bin_edges)

        bins = []
        for b in range(8):
            low = float(bin_edges[b])
            high = float(bin_edges[b + 1])
            label = (
                f"{low:.2f}–{high:.2f}"
                if col == "pedi"
                else f"{int(round(low))}–{int(round(high))}"
            )
            bins.append(
                {
                    "range": label,
                    "low": round(low, 3),
                    "high": round(high, 3),
                    "negative": int(neg_counts[b]),
                    "positive": int(pos_counts[b]),
                }
            )

        zero_count = int((series == 0).sum())
        stats_list.append(
            {
                "key": col.lower(),
                "raw_column": col,
                "label": FEATURE_META[col]["label"],
                "short_label": FEATURE_META[col]["short"],
                "unit": FEATURE_META[col]["unit"],
                "min": round(col_min, 3),
                "q25": round(float(series.quantile(0.25)), 3),
                "median": round(float(series.median()), 3),
                "mean": round(float(series.mean()), 3),
                "std": round(float(series.std()), 3),
                "q75": round(float(series.quantile(0.75)), 3),
                "max": round(col_max, 3),
                "neg_mean": round(float(neg_s.mean()), 3),
                "neg_median": round(float(neg_s.median()), 3),
                "pos_mean": round(float(pos_s.mean()), 3),
                "pos_median": round(float(pos_s.median()), 3),
                "zero_count": zero_count,
                "zero_pct": round(zero_count / len(df) * 100, 1),
                "zero_is_missing": col in BIOLOGICAL_NONZERO_COLS,
                "histogram": bins,
            }
        )
    return stats_list


def _compute_correlations(df: pd.DataFrame) -> dict[str, Any]:
    all_cols = FEATURE_COLUMNS + [TARGET_COLUMN]
    labels = [FEATURE_META[c]["short"] for c in FEATURE_COLUMNS] + ["Outcome"]
    corr_df = df[all_cols].corr()
    matrix = [
        [round(float(corr_df.iloc[r, c]), 3) for c in range(len(all_cols))]
        for r in range(len(all_cols))
    ]
    target_corrs = sorted(
        [
            {
                "key": col.lower(),
                "label": FEATURE_META[col]["label"],
                "short_label": FEATURE_META[col]["short"],
                "r": round(float(corr_df.loc[col, TARGET_COLUMN]), 4),
            }
            for col in FEATURE_COLUMNS
        ],
        key=lambda item: abs(item["r"]),
        reverse=True,
    )
    return {
        "labels": labels,
        "keys": [c.lower() for c in all_cols],
        "matrix": matrix,
        "target_correlations": target_corrs,
    }


def _compute_scatter_sample(df: pd.DataFrame, max_per_class: int = 110) -> list[dict[str, float | int]]:
    valid = df[(df["plas"] > 0) & (df["mass"] > 0)].copy()
    rng = np.random.default_rng(42)
    points: list[dict[str, float | int]] = []
    for cls in (0, 1):
        subset = valid[valid[TARGET_COLUMN] == cls]
        take = min(max_per_class, len(subset))
        chosen_idx = rng.choice(len(subset), size=take, replace=False)
        for row in subset.iloc[chosen_idx].itertuples():
            points.append(
                {
                    "plas": round(float(row.plas), 1),
                    "mass": round(float(row.mass), 1),
                    "age": int(row.age),
                    "pedi": round(float(row.pedi), 3),
                    "cls": int(cls),
                }
            )
    return points


def export_model() -> None:
    """Train all 4 FYP classifiers, export winning SVM pipeline, and save full analytics."""
    warnings.filterwarnings("ignore")

    backend_dir = Path(__file__).resolve().parents[1]
    project_root = backend_dir.parent
    dataset_path = project_root / "Datasets" / "diabetes_dataset.data.csv"
    artifacts_dir = backend_dir / "artifacts"
    artifacts_dir.mkdir(parents=True, exist_ok=True)
    frontend_data_dir = project_root / "frontend" / "src" / "data"

    df = pd.read_csv(dataset_path)
    df.columns = df.columns.str.strip()

    X = df[FEATURE_COLUMNS].to_numpy(dtype=float)
    y = df[TARGET_COLUMN].to_numpy(dtype=int)

    X_resampled, y_resampled = apply_smote(X, y, random_state=42)

    X_train, X_test, y_train, y_test = train_test_split(
        X_resampled, y_resampled, test_size=0.3, random_state=0
    )

    candidate_specs = [
        {
            "id": "svm",
            "name": "Support Vector Machine (SVC)",
            "short_name": "SVM (RBF)",
            "hyperparameters": "RBF kernel · C=1.0 · gamma='scale' · Platt probability",
            "estimator": SVC(probability=True, random_state=0),
            "is_selected": True,
        },
        {
            "id": "logistic_regression",
            "name": "Logistic Regression",
            "short_name": "Logistic Reg.",
            "hyperparameters": "L2 regularization · C=1.0 · lbfgs solver",
            "estimator": LogisticRegression(max_iter=500, random_state=0),
            "is_selected": False,
        },
        {
            "id": "decision_tree",
            "name": "Decision Tree Classifier",
            "short_name": "Decision Tree",
            "hyperparameters": "CART · Gini impurity · unrestricted depth",
            "estimator": DecisionTreeClassifier(random_state=0),
            "is_selected": False,
        },
        {
            "id": "neural_network",
            "name": "Neural Network (MLP)",
            "short_name": "Neural Net (MLP)",
            "hyperparameters": "1 hidden layer (8 units) · ReLU · Adam · 100 epochs",
            "estimator": MLPClassifier(hidden_layer_sizes=(8,), max_iter=100, random_state=0),
            "is_selected": False,
        },
    ]

    model_comparison: list[dict[str, Any]] = []
    winning_pipeline: Pipeline | None = None

    for spec in candidate_specs:
        pipe = Pipeline(
            steps=[
                ("scaler", MinMaxScaler()),
                ("clf", spec["estimator"]),
            ]
        )
        pipe.fit(X_train, y_train)
        preds = pipe.predict(X_test)
        probas = pipe.predict_proba(X_test)[:, 1]
        cm = confusion_matrix(y_test, preds)
        tn, fp, fn, tp = (int(cm[0, 0]), int(cm[0, 1]), int(cm[1, 0]), int(cm[1, 1]))
        specificity = tn / (tn + fp) if (tn + fp) > 0 else 0.0
        auc_val = float(roc_auc_score(y_test, probas))
        fpr, tpr, _ = roc_curve(y_test, probas)

        entry = {
            "id": spec["id"],
            "name": spec["name"],
            "short_name": spec["short_name"],
            "hyperparameters": spec["hyperparameters"],
            "is_selected": spec["is_selected"],
            "accuracy": round(float(accuracy_score(y_test, preds)), 4),
            "precision": round(float(precision_score(y_test, preds)), 4),
            "recall": round(float(recall_score(y_test, preds)), 4),
            "specificity": round(float(specificity), 4),
            "f1_score": round(float(f1_score(y_test, preds)), 4),
            "roc_auc": round(auc_val, 4),
            "confusion_matrix": [[tn, fp], [fn, tp]],
            "roc_curve": _downsample_roc(fpr, tpr),
        }
        model_comparison.append(entry)

        if spec["is_selected"]:
            winning_pipeline = Pipeline(
                steps=[
                    ("scaler", pipe.named_steps["scaler"]),
                    ("svm", pipe.named_steps["clf"]),
                ]
            )

    assert winning_pipeline is not None
    svm_entry = next(m for m in model_comparison if m["is_selected"])
    scaler_step: MinMaxScaler = winning_pipeline.named_steps["scaler"]
    svm_step: SVC = winning_pipeline.named_steps["svm"]

    perm = permutation_importance(
        winning_pipeline, X_test, y_test, n_repeats=30, random_state=42, scoring="accuracy"
    )
    max_imp = max(float(perm.importances_mean.max()), 1e-6)
    perm_importance = sorted(
        [
            {
                "key": col.lower(),
                "label": FEATURE_META[col]["label"],
                "short_label": FEATURE_META[col]["short"],
                "mean_drop": round(max(0.0, float(perm.importances_mean[idx])), 4),
                "std_drop": round(float(perm.importances_std[idx]), 4),
                "relative_pct": round(
                    max(0.0, float(perm.importances_mean[idx])) / max_imp * 100, 1
                ),
            }
            for idx, col in enumerate(FEATURE_COLUMNS)
        ],
        key=lambda item: item["mean_drop"],
        reverse=True,
    )

    metrics = {
        "accuracy": svm_entry["accuracy"],
        "precision": svm_entry["precision"],
        "recall": svm_entry["recall"],
        "specificity": svm_entry["specificity"],
        "f1_score": svm_entry["f1_score"],
        "roc_auc": svm_entry["roc_auc"],
        "confusion_matrix": svm_entry["confusion_matrix"],
        "test_samples": int(len(y_test)),
        "train_samples": int(len(y_train)),
    }

    feature_bounds = {
        col: {
            "min": round(float(df[col].min()), 4),
            "max": round(float(df[col].max()), 4),
            "mean": round(float(df[col].mean()), 4),
            "train_min": round(float(scaler_step.data_min_[idx]), 4),
            "train_max": round(float(scaler_step.data_max_[idx]), 4),
        }
        for idx, col in enumerate(FEATURE_COLUMNS)
    }

    class_distribution = {
        "before_smote": {
            "negative": int((y == 0).sum()),
            "positive": int((y == 1).sum()),
            "total": int(len(y)),
        },
        "after_smote": {
            "negative": int((y_resampled == 0).sum()),
            "positive": int((y_resampled == 1).sum()),
            "total": int(len(y_resampled)),
            "synthetic_added": int(len(y_resampled) - len(y)),
        },
        "train_split": {
            "negative": int((y_train == 0).sum()),
            "positive": int((y_train == 1).sum()),
            "total": int(len(y_train)),
        },
        "test_split": {
            "negative": int((y_test == 0).sum()),
            "positive": int((y_test == 1).sum()),
            "total": int(len(y_test)),
        },
    }

    svm_details = {
        "kernel": "rbf",
        "c_param": float(svm_step.C),
        "gamma_value": round(float(svm_step._gamma), 4),
        "total_support_vectors": int(sum(svm_step.n_support_)),
        "support_vectors_negative": int(svm_step.n_support_[0]),
        "support_vectors_positive": int(svm_step.n_support_[1]),
        "support_vector_ratio_pct": round(
            float(sum(svm_step.n_support_)) / len(X_train) * 100, 1
        ),
        "permutation_importance": perm_importance,
    }

    metadata = {
        "model_name": "Support Vector Machine (SVC)",
        "kernel": "rbf",
        "probability_enabled": True,
        "preprocessing": [
            "SMOTE Oversampling (k=5, random_state=42)",
            "MinMaxScaler ([0, 1] feature normalization)",
            "70 / 30 Holdout Split (random_state=0)",
        ],
        "dataset_records": int(len(df)),
        "resampled_records": int(len(X_resampled)),
        "feature_order": FEATURE_COLUMNS,
        "metrics": metrics,
        "feature_bounds": feature_bounds,
        "class_distribution": class_distribution,
        "feature_stats": _compute_feature_stats(df),
        "correlations": _compute_correlations(df),
        "model_comparison": model_comparison,
        "svm_details": svm_details,
        "scatter_sample": _compute_scatter_sample(df),
        "sklearn_version": sklearn.__version__,
        "exported_at": datetime.now(timezone.utc).isoformat(),
    }

    pipeline_path = artifacts_dir / "diabetes_pipeline.joblib"
    metadata_path = artifacts_dir / "model_metadata.json"

    joblib.dump(winning_pipeline, pipeline_path)
    serialized = json.dumps(metadata, indent=2)
    metadata_path.write_text(serialized, encoding="utf-8")

    if frontend_data_dir.parent.exists():
        frontend_data_dir.mkdir(parents=True, exist_ok=True)
        (frontend_data_dir / "modelAnalytics.json").write_text(
            serialized, encoding="utf-8"
        )

    print(f"Saved pipeline to: {pipeline_path}")
    print(f"Saved metadata to: {metadata_path}")
    for m in model_comparison:
        print(
            f"  {m['short_name']:<16} acc={m['accuracy']:.4f} f1={m['f1_score']:.4f} auc={m['roc_auc']:.4f}"
        )


if __name__ == "__main__":
    export_model()
