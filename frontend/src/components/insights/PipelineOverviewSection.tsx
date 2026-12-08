import type { ModelMetadata } from "@/lib/api";

interface PipelineOverviewSectionProps {
  analytics: ModelMetadata;
  apiStatus: "checking" | "online" | "offline";
}

export function PipelineOverviewSection({
  analytics,
  apiStatus,
}: PipelineOverviewSectionProps) {
  const before = analytics.class_distribution?.before_smote ?? {
    negative: 500,
    positive: 268,
    total: 768,
  };
  const after = analytics.class_distribution?.after_smote ?? {
    negative: 500,
    positive: 500,
    total: 1000,
    synthetic_added: 232,
  };
  const trainSplit = analytics.class_distribution?.train_split ?? {
    negative: 344,
    positive: 356,
    total: 700,
  };
  const testSplit = analytics.class_distribution?.test_split ?? {
    negative: 156,
    positive: 144,
    total: 300,
  };
  const svmDetails = analytics.svm_details;
  const accPct = (analytics.metrics.accuracy * 100).toFixed(1);
  const aucVal = (analytics.metrics.roc_auc ?? 0.9039).toFixed(3);

  const pipelineSteps = [
    {
      step: "01",
      icon: "database",
      title: "Raw Clinical Cohort",
      metric: `n = ${before.total} records`,
      detail: `8 diagnostic attributes from the Pima Indians Diabetes cohort (${before.negative} Non-Diabetic · ${before.positive} Diabetic).`,
    },
    {
      step: "02",
      icon: "balance",
      title: "SMOTE Class Balancing",
      metric: `+${after.synthetic_added ?? 232} synthetic → ${after.total}`,
      detail:
        "k-Nearest Neighbors (k=5) oversampling balances the minority Diabetic class from 34.9% to an exact 50% / 50% split.",
    },
    {
      step: "03",
      icon: "tune",
      title: "Min-Max Normalization",
      metric: "Scaled to [0.0, 1.0]",
      detail:
        "Normalizes disparate clinical units (e.g. Insulin 0–846 vs Pedigree 0.08–2.42) so RBF Euclidean distances stay unbiased.",
    },
    {
      step: "04",
      icon: "call_split",
      title: "70 / 30 Holdout Split",
      metric: `${trainSplit.total} Train · ${testSplit.total} Test`,
      detail: `Deterministic split (random_state=0) reserving ${testSplit.total} unseen patients (${testSplit.negative} Neg · ${testSplit.positive} Pos) for evaluation.`,
    },
    {
      step: "05",
      icon: "psychology",
      title: "RBF-SVM & Calibration",
      metric: `${accPct}% Acc · ${aucVal} AUC`,
      detail:
        "Benchmarked 4 classifiers; Support Vector Machine (RBF kernel + Platt probability) achieved the highest accuracy and ROC-AUC.",
    },
  ];

  return (
    <section
      aria-labelledby="pipeline-heading"
      className="flex flex-col gap-gutter-lg"
    >
      {/* Top KPI Telemetry Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            Original Cohort
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-on-surface">
            {before.total} Patients
          </p>
          <span className="font-body text-body-sm text-on-surface-variant">
            {before.negative} Negative · {before.positive} Positive (34.9%)
          </span>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            SMOTE Resampled Pool
          </span>
          <p className="font-mono text-mono-lg tabular-nums text-on-surface">
            {after.total} Samples
          </p>
          <span className="font-body text-body-sm text-on-surface-variant">
            500 Negative · 500 Positive (1:1 ratio)
          </span>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            Production Classifier
          </span>
          <p className="font-title text-title-md text-primary">
            {analytics.model_name}
          </p>
          <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
            {accPct}% Test Acc · ROC-AUC {aucVal}
          </span>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-sm uppercase text-on-surface-variant">
              Support Vectors
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-label text-label-sm ${
                apiStatus === "online"
                  ? "bg-success-container text-on-success-container"
                  : "bg-surface-container-low text-on-surface-variant"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  apiStatus === "online" ? "bg-success" : "bg-outline"
                }`}
                aria-hidden="true"
              />
              {apiStatus === "online" ? "Live API" : "Artifact Snapshot"}
            </span>
          </div>
          <p className="font-mono text-mono-lg tabular-nums text-on-surface">
            {svmDetails?.total_support_vectors ?? 371} / {trainSplit.total}
          </p>
          <span className="font-body text-body-sm text-on-surface-variant">
            {svmDetails?.support_vectors_negative ?? 186} Neg ·{" "}
            {svmDetails?.support_vectors_positive ?? 185} Pos boundary vectors
          </span>
        </article>
      </div>

      {/* 5-Stage Training Pipeline Card */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-primary">
              Methodology &amp; Training Workflow
            </span>
            <h2
              id="pipeline-heading"
              className="font-headline text-headline-md text-on-surface"
            >
              End-to-End Clinical Machine Learning Pipeline
            </h2>
          </div>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            scikit-learn {analytics.sklearn_version ?? "1.9.1"} · Pipeline([MinMaxScaler, SVC])
          </span>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-gutter-md">
          {pipelineSteps.map((item) => (
            <li
              key={item.step}
              className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-on-primary font-mono text-mono-sm font-semibold">
                  {item.step}
                </span>
                <span
                  className="material-symbols-outlined text-[20px] text-primary"
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
              </div>

              <div className="flex flex-col gap-0.5">
                <h3 className="font-title text-title-md text-on-surface">
                  {item.title}
                </h3>
                <span className="font-mono text-mono-sm text-secondary font-semibold">
                  {item.metric}
                </span>
              </div>

              <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
                {item.detail}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
