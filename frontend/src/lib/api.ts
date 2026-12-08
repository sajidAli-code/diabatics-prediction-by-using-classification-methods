export interface DiabetesInput {
  preg?: number;
  plas: number;
  pres: number;
  skin: number;
  test: number;
  mass: number;
  pedi: number;
  age: number;
}

export interface ClinicalSubmissionMeta {
  sex: "female" | "male";
  heightCm: number;
  weightKg: number;
  computedBmi: number;
}

export interface PredictionResponse {
  prediction: 0 | 1;
  label: "Non-Diabetic" | "Diabetic";
  probability: number;
  risk_level: "Low" | "Moderate" | "High";
  model_name: string;
}

export interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  specificity?: number;
  f1_score: number;
  roc_auc?: number;
  confusion_matrix: number[][];
  test_samples: number;
  train_samples: number;
}

export interface FeatureBoundInfo {
  min: number;
  max: number;
  mean: number;
  train_min?: number;
  train_max?: number;
}

export interface ClassSplitCounts {
  negative: number;
  positive: number;
  total: number;
  synthetic_added?: number;
}

export interface HistogramBin {
  range: string;
  low: number;
  high: number;
  negative: number;
  positive: number;
}

export interface FeatureStatItem {
  key: string;
  raw_column: string;
  label: string;
  short_label: string;
  unit: string;
  min: number;
  q25: number;
  median: number;
  mean: number;
  std: number;
  q75: number;
  max: number;
  neg_mean: number;
  neg_median: number;
  pos_mean: number;
  pos_median: number;
  zero_count: number;
  zero_pct: number;
  zero_is_missing: boolean;
  histogram: HistogramBin[];
}

export interface TargetCorrelationItem {
  key: string;
  label: string;
  short_label: string;
  r: number;
}

export interface CorrelationAnalytics {
  labels: string[];
  keys: string[];
  matrix: number[][];
  target_correlations: TargetCorrelationItem[];
}

export interface RocPoint {
  fpr: number;
  tpr: number;
}

export interface ModelBenchmarkItem {
  id: string;
  name: string;
  short_name: string;
  hyperparameters: string;
  is_selected: boolean;
  accuracy: number;
  precision: number;
  recall: number;
  specificity: number;
  f1_score: number;
  roc_auc: number;
  confusion_matrix: number[][];
  roc_curve: RocPoint[];
}

export interface PermutationImportanceItem {
  key: string;
  label: string;
  short_label: string;
  mean_drop: number;
  std_drop: number;
  relative_pct: number;
}

export interface SvmDetails {
  kernel: string;
  c_param: number;
  gamma_value: number;
  total_support_vectors: number;
  support_vectors_negative: number;
  support_vectors_positive: number;
  support_vector_ratio_pct: number;
  permutation_importance: PermutationImportanceItem[];
}

export interface ScatterPoint {
  plas: number;
  mass: number;
  age: number;
  pedi: number;
  cls: number;
}

export interface ModelMetadata {
  model_name: string;
  kernel: string;
  probability_enabled?: boolean;
  preprocessing?: string[];
  dataset_records: number;
  resampled_records: number;
  feature_order?: string[];
  metrics: ModelMetrics;
  feature_bounds?: Record<string, FeatureBoundInfo>;
  class_distribution?: {
    before_smote: ClassSplitCounts;
    after_smote: ClassSplitCounts;
    train_split: ClassSplitCounts;
    test_split: ClassSplitCounts;
  };
  feature_stats?: FeatureStatItem[];
  correlations?: CorrelationAnalytics;
  model_comparison?: ModelBenchmarkItem[];
  svm_details?: SvmDetails;
  scatter_sample?: ScatterPoint[];
  sklearn_version?: string;
  exported_at?: string;
}

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data?.detail === "string") {
      return data.detail;
    }
    if (Array.isArray(data?.detail) && data.detail.length > 0) {
      return data.detail
        .map((err: { loc?: (string | number)[]; msg?: string }) => {
          const field = err.loc?.[err.loc.length - 1] ?? "input";
          return `${field}: ${err.msg ?? "invalid value"}`;
        })
        .join("; ");
    }
  } catch {
    // Ignore JSON parse errors on non-JSON responses
  }
  return `Request failed with status ${response.status}`;
}

export async function fetchModelInfo(): Promise<ModelMetadata> {
  const response = await fetch(`${API_BASE_URL}/model-info`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  return response.json();
}

export async function predictDiabetes(
  payload: DiabetesInput
): Promise<PredictionResponse> {
  const response = await fetch(`${API_BASE_URL}/predict`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  return response.json();
}
