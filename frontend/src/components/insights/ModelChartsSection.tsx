"use client";

import Link from "next/link";
import { useState } from "react";
import type { ModelBenchmarkItem, ModelMetadata } from "@/lib/api";

interface ModelChartsSectionProps {
  analytics: ModelMetadata;
}

type MetricKey =
  | "accuracy"
  | "f1_score"
  | "roc_auc"
  | "precision"
  | "recall"
  | "specificity";

const METRIC_OPTIONS: { key: MetricKey; label: string }[] = [
  { key: "accuracy", label: "Accuracy" },
  { key: "f1_score", label: "F1-Score" },
  { key: "roc_auc", label: "ROC-AUC" },
  { key: "precision", label: "Precision" },
  { key: "recall", label: "Recall" },
  { key: "specificity", label: "Specificity" },
];

const MODEL_COLORS: Record<string, { stroke: string; dash?: string }> = {
  svm: { stroke: "#780026" },
  logistic_regression: { stroke: "#006A63" },
  neural_network: { stroke: "#B45309", dash: "6 3" },
  decision_tree: { stroke: "#5C5F60", dash: "3 3" },
};

export function ModelChartsSection({ analytics }: ModelChartsSectionProps) {
  const models: ModelBenchmarkItem[] = analytics.model_comparison ?? [];
  const svmDetails = analytics.svm_details;
  const permImportance = svmDetails?.permutation_importance ?? [];

  const [activeMetric, setActiveMetric] = useState<MetricKey>("accuracy");
  const [selectedCmModelId, setSelectedCmModelId] = useState<string>("svm");

  const activeCmModel =
    models.find((m) => m.id === selectedCmModelId) ?? models[0];

  const cm = activeCmModel?.confusion_matrix ?? [
    [128, 28],
    [29, 115],
  ];
  const tn = cm[0]?.[0] ?? 0;
  const fp = cm[0]?.[1] ?? 0;
  const fn = cm[1]?.[0] ?? 0;
  const tp = cm[1]?.[1] ?? 0;
  const totalTest = tn + fp + fn + tp || 300;
  const npv = tn + fn > 0 ? ((tn / (tn + fn)) * 100).toFixed(1) : "0.0";

  // ROC SVG coordinates
  const rocLeft = 52;
  const rocRight = 430;
  const rocTop = 20;
  const rocBottom = 290;
  const rocW = rocRight - rocLeft;
  const rocH = rocBottom - rocTop;

  const toRocX = (fpr: number) => rocLeft + fpr * rocW;
  const toRocY = (tpr: number) => rocBottom - tpr * rocH;

  return (
    <section
      aria-labelledby="model-insights-heading"
      className="flex flex-col gap-gutter-xl"
    >
      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-sm uppercase text-primary">
          Part 2 · Classifier Benchmark &amp; SVM Architecture
        </span>
        <h2
          id="model-insights-heading"
          className="font-headline text-headline-lg text-on-surface"
        >
          Why Support Vector Machine (RBF) Leads the Model Benchmark
        </h2>
        <p className="font-body text-body-md text-on-surface-variant max-w-3xl">
          Four supervised classification architectures were trained on the
          identical 700-sample scaled SMOTE training set and benchmarked on 300
          held-out test records.
        </p>
      </div>

      {/* Row 1: 4-Classifier Benchmark Bars + ROC Curves */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
        {/* Card A: 4-Classifier Multi-Metric Comparison */}
        <article className="lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg sm:p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-md border-b border-outline-variant pb-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-headline text-headline-md text-on-surface">
                4-Model Holdout Test Benchmark (n = 300)
              </h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                Switch evaluation metrics to compare classifier generalization on
                unseen test data.
              </p>
            </div>

            <div
              role="group"
              aria-label="Select benchmark metric"
              className="flex flex-wrap gap-1.5"
            >
              {METRIC_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setActiveMetric(opt.key)}
                  className={`px-3 py-1 rounded-full font-label text-label-sm transition-colors cursor-pointer ${
                    activeMetric === opt.key
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container-low text-on-surface-variant border border-outline-variant hover:text-on-surface"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {[...models]
              .sort((a, b) => b[activeMetric] - a[activeMetric])
              .map((m) => {
                const valPct = (m[activeMetric] * 100).toFixed(1);
                return (
                  <div key={m.id} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-title text-title-md text-on-surface">
                          {m.name}
                        </span>
                        {m.is_selected && (
                          <span className="px-2 py-0.5 rounded-full bg-primary text-on-primary font-label text-[10px] uppercase">
                            Selected
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-mono-md font-semibold tabular-nums text-on-surface">
                        {valPct}%
                      </span>
                    </div>

                    <div className="h-3.5 w-full rounded-full bg-surface-container overflow-hidden">
                      <div
                        style={{ width: `${valPct}%` }}
                        className={`h-full rounded-full transition-all duration-[240ms] ${
                          m.is_selected ? "bg-primary" : "bg-secondary"
                        }`}
                      />
                    </div>

                    <span className="font-mono text-[11px] text-on-surface-variant">
                      {m.hyperparameters}
                    </span>
                  </div>
                );
              })}
          </div>

          <div className="rounded-md bg-surface-container-low p-gutter-sm font-body text-body-sm text-on-surface-variant">
            <strong className="text-on-surface">Selection Rationale:</strong>{" "}
            RBF-SVM leads in overall Accuracy (<strong>81.0%</strong>), F1-Score
            (<strong>80.1%</strong>), and ROC-AUC (<strong>90.4%</strong>),
            capturing non-linear metabolic interactions without overfitting like
            an unpruned Decision Tree.
          </div>
        </article>

        {/* Card B: Multi-Model ROC Curves */}
        <article className="lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg sm:p-gutter-xl flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md">
            <h3 className="font-headline text-headline-md text-on-surface">
              Receiver Operating Characteristic (ROC) Curves
            </h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Sensitivity vs. False Positive Rate across all decision thresholds
              on the 300-sample test split.
            </p>
          </div>

          <figure className="flex flex-col gap-gutter-sm">
            <svg
              role="img"
              viewBox="0 0 455 335"
              className="w-full h-auto overflow-visible"
            >
              <title>
                ROC curves comparing Support Vector Machine, Logistic
                Regression, Neural Network, and Decision Tree classifiers
              </title>

              <rect
                x={rocLeft}
                y={rocTop}
                width={rocW}
                height={rocH}
                rx={6}
                fill="#F8F9FA"
                stroke="#E1E3E4"
              />

              {/* Gridlines & Ticks */}
              {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
                <g key={tick}>
                  <line
                    x1={toRocX(tick)}
                    y1={rocTop}
                    x2={toRocX(tick)}
                    y2={rocBottom}
                    stroke="#E1E3E4"
                    strokeWidth="0.8"
                  />
                  <line
                    x1={rocLeft}
                    y1={toRocY(tick)}
                    x2={rocRight}
                    y2={toRocY(tick)}
                    stroke="#E1E3E4"
                    strokeWidth="0.8"
                  />
                  <text
                    x={toRocX(tick)}
                    y={rocBottom + 16}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#5C5F60"
                    fontFamily="var(--font-jetbrains-mono), monospace"
                  >
                    {tick.toFixed(2)}
                  </text>
                  <text
                    x={rocLeft - 8}
                    y={toRocY(tick) + 3}
                    textAnchor="end"
                    fontSize="10"
                    fill="#5C5F60"
                    fontFamily="var(--font-jetbrains-mono), monospace"
                  >
                    {tick.toFixed(2)}
                  </text>
                </g>
              ))}

              {/* Random Chance Diagonal (AUC = 0.50) */}
              <line
                x1={rocLeft}
                y1={rocBottom}
                x2={rocRight}
                y2={rocTop}
                stroke="#757778"
                strokeDasharray="4 4"
                strokeWidth="1.2"
              />

              {/* Classifier ROC Polylines */}
              {models.map((m) => {
                const style = MODEL_COLORS[m.id] ?? { stroke: "#191C1D" };
                const pts = m.roc_curve
                  .map((p) => `${toRocX(p.fpr).toFixed(1)},${toRocY(p.tpr).toFixed(1)}`)
                  .join(" ");
                return (
                  <polyline
                    key={m.id}
                    fill="none"
                    stroke={style.stroke}
                    strokeWidth={m.is_selected ? "2.8" : "1.8"}
                    strokeDasharray={style.dash}
                    points={pts}
                  />
                );
              })}

              {/* Axis Labels */}
              <text
                x={(rocLeft + rocRight) / 2}
                y={326}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#191C1D"
              >
                False Positive Rate (1 − Specificity)
              </text>
              <text
                x={13}
                y={(rocTop + rocBottom) / 2}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#191C1D"
                transform={`rotate(-90 13 ${(rocTop + rocBottom) / 2})`}
              >
                True Positive Rate (Sensitivity)
              </text>
            </svg>

            <figcaption className="grid grid-cols-2 gap-2 pt-1">
              {models.map((m) => {
                const style = MODEL_COLORS[m.id] ?? { stroke: "#191C1D" };
                return (
                  <div
                    key={m.id}
                    className="rounded bg-surface-container-low px-2.5 py-1.5 flex items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface truncate">
                      <span
                        style={{ backgroundColor: style.stroke }}
                        className="w-3 h-1 rounded-full shrink-0 inline-block"
                      />
                      {m.short_name}
                    </span>
                    <span className="font-mono text-mono-sm font-semibold tabular-nums text-on-surface">
                      AUC {m.roc_auc.toFixed(3)}
                    </span>
                  </div>
                );
              })}
            </figcaption>
          </figure>
        </article>
      </div>

      {/* Row 2: Interactive 2x2 Confusion Matrix + SVM Permutation Feature Importance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
        {/* Card C: Interactive 2x2 Confusion Matrix */}
        {activeCmModel && (
          <article className="lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg sm:p-gutter-xl flex flex-col justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-md border-b border-outline-variant pb-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-headline-md text-on-surface">
                  2 × 2 Clinical Confusion Matrix (n = {totalTest})
                </h3>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Inspect exact True/False diagnostic counts across all 4
                  evaluated classifiers.
                </p>
              </div>

              <div
                role="group"
                aria-label="Select classifier confusion matrix"
                className="flex flex-wrap gap-1.5"
              >
                {models.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedCmModelId(m.id)}
                    className={`px-3 py-1 rounded-full font-label text-label-sm transition-colors cursor-pointer ${
                      m.id === activeCmModel.id
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-low text-on-surface-variant border border-outline-variant hover:text-on-surface"
                    }`}
                  >
                    {m.short_name}
                    {m.is_selected ? " ★" : ""}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-gutter-md">
              <div className="rounded-md border border-success/35 bg-success-container/45 p-gutter-md flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase text-on-success-container">
                  True Negatives (TN)
                </span>
                <span className="font-mono text-headline-lg tabular-nums text-on-success-container">
                  {tn}
                </span>
                <span className="font-body text-body-sm text-on-success-container/90">
                  Actual Non-Diabetic → Predicted 0
                </span>
              </div>

              <div className="rounded-md border border-warning/35 bg-warning-container/50 p-gutter-md flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase text-on-warning-container">
                  False Positives (FP)
                </span>
                <span className="font-mono text-headline-lg tabular-nums text-on-warning-container">
                  {fp}
                </span>
                <span className="font-body text-body-sm text-on-warning-container/90">
                  Type I Error (False Alarm)
                </span>
              </div>

              <div className="rounded-md border border-error/35 bg-error-container/45 p-gutter-md flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase text-on-error-container">
                  False Negatives (FN)
                </span>
                <span className="font-mono text-headline-lg tabular-nums text-on-error-container">
                  {fn}
                </span>
                <span className="font-body text-body-sm text-on-error-container/90">
                  Type II Error (Missed Case)
                </span>
              </div>

              <div className="rounded-md border border-primary/35 bg-primary/10 p-gutter-md flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase text-primary">
                  True Positives (TP)
                </span>
                <span className="font-mono text-headline-lg tabular-nums text-primary">
                  {tp}
                </span>
                <span className="font-body text-body-sm text-on-surface">
                  Actual Diabetic → Predicted 1
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
              <div className="rounded bg-surface-container-low p-2.5">
                <span className="block font-label text-label-sm text-on-surface-variant">
                  Sensitivity
                </span>
                <span className="font-mono text-mono-md font-semibold text-on-surface">
                  {(activeCmModel.recall * 100).toFixed(1)}%
                </span>
              </div>
              <div className="rounded bg-surface-container-low p-2.5">
                <span className="block font-label text-label-sm text-on-surface-variant">
                  Specificity
                </span>
                <span className="font-mono text-mono-md font-semibold text-on-surface">
                  {(activeCmModel.specificity * 100).toFixed(1)}%
                </span>
              </div>
              <div className="rounded bg-surface-container-low p-2.5">
                <span className="block font-label text-label-sm text-on-surface-variant">
                  Precision (PPV)
                </span>
                <span className="font-mono text-mono-md font-semibold text-on-surface">
                  {(activeCmModel.precision * 100).toFixed(1)}%
                </span>
              </div>
              <div className="rounded bg-surface-container-low p-2.5">
                <span className="block font-label text-label-sm text-on-surface-variant">
                  NPV
                </span>
                <span className="font-mono text-mono-md font-semibold text-on-surface">
                  {npv}%
                </span>
              </div>
            </div>
          </article>
        )}

        {/* Card D: Trained SVM Permutation Feature Importance */}
        <article className="lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg sm:p-gutter-xl flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md">
            <h3 className="font-headline text-headline-md text-on-surface">
              SVM Permutation Feature Importance
            </h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Mean test-accuracy drop (30 random shuffles per feature) showing
              which inputs drive the RBF-SVM boundary most strongly.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {permImportance.map((item, idx) => (
              <div key={item.key} className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-label text-label-lg text-on-surface">
                    {idx + 1}. {item.label}
                  </span>
                  <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                    −{(item.mean_drop * 100).toFixed(2)}% acc (±
                    {(item.std_drop * 100).toFixed(2)}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-surface-container overflow-hidden">
                  <div
                    style={{ width: `${Math.max(item.relative_pct, 3)}%` }}
                    className={`h-full rounded-full ${
                      idx < 3 ? "bg-primary" : "bg-secondary"
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="rounded-md bg-surface-container-low p-gutter-sm font-body text-body-sm text-on-surface-variant">
            <strong className="text-on-surface">Why this matters:</strong>{" "}
            Unlike linear coefficients, RBF-SVM has no single weight vector—
            permutation importance directly measures how much predictive power
            the trained hyperplane loses when a clinical signal is destroyed.
          </p>
        </article>
      </div>

      {/* Row 3: Full Benchmark Summary Table */}
      <article className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md">
        <h3
          id="model-table-caption"
          className="font-headline text-headline-md text-on-surface"
        >
          Complete 4-Classifier Evaluation Matrix
        </h3>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="model-table-caption"
          className="overflow-x-auto rounded-md border border-outline-variant"
        >
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">
              Holdout test performance comparison across all 4 evaluated
              classification architectures
            </caption>
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 bg-surface-container-low px-3.5 py-2.5 font-label text-label-sm uppercase text-on-surface-variant"
                >
                  Model
                </th>
                <th
                  scope="col"
                  className="px-3 py-2.5 font-label text-label-sm uppercase text-on-surface-variant text-right"
                >
                  Accuracy
                </th>
                <th
                  scope="col"
                  className="px-3 py-2.5 font-label text-label-sm uppercase text-on-surface-variant text-right"
                >
                  Precision
                </th>
                <th
                  scope="col"
                  className="px-3 py-2.5 font-label text-label-sm uppercase text-on-surface-variant text-right"
                >
                  Recall
                </th>
                <th
                  scope="col"
                  className="px-3 py-2.5 font-label text-label-sm uppercase text-on-surface-variant text-right"
                >
                  Specificity
                </th>
                <th
                  scope="col"
                  className="px-3 py-2.5 font-label text-label-sm uppercase text-on-surface-variant text-right"
                >
                  F1-Score
                </th>
                <th
                  scope="col"
                  className="px-3.5 py-2.5 font-label text-label-sm uppercase text-on-surface-variant text-right"
                >
                  ROC-AUC
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant font-mono text-mono-sm tabular-nums">
              {models.map((m) => (
                <tr
                  key={m.id}
                  className={
                    m.is_selected
                      ? "bg-primary/5 font-semibold"
                      : "hover:bg-surface-container-low/60"
                  }
                >
                  <th
                    scope="row"
                    className="sticky left-0 bg-surface-container-lowest px-3.5 py-3 font-label text-label-lg text-on-surface whitespace-nowrap"
                  >
                    {m.name}
                    {m.is_selected && (
                      <span className="ml-2 inline-block rounded-full bg-primary px-2 py-0.5 font-label text-[10px] uppercase text-on-primary">
                        Exported
                      </span>
                    )}
                  </th>
                  <td className="px-3 py-3 text-right text-on-surface">
                    {(m.accuracy * 100).toFixed(1)}%
                  </td>
                  <td className="px-3 py-3 text-right text-on-surface">
                    {(m.precision * 100).toFixed(1)}%
                  </td>
                  <td className="px-3 py-3 text-right text-on-surface">
                    {(m.recall * 100).toFixed(1)}%
                  </td>
                  <td className="px-3 py-3 text-right text-on-surface">
                    {(m.specificity * 100).toFixed(1)}%
                  </td>
                  <td className="px-3 py-3 text-right text-on-surface">
                    {(m.f1_score * 100).toFixed(1)}%
                  </td>
                  <td className="px-3.5 py-3 text-right text-primary font-semibold">
                    {m.roc_auc.toFixed(3)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      {/* Row 4: Technical Architecture Explainer Card */}
      <article className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-primary">
              Under the Hood
            </span>
            <h3 className="font-headline text-headline-md text-on-surface">
              How Our Exported SVM Pipeline Computes a Patient&apos;s Risk
            </h3>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded-[10px] bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container transition-colors"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              clinical_notes
            </span>
            <span>Open Live Risk Predictor</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-2">
            <h4 className="font-title text-title-md text-on-surface">
              1. Coupled MinMaxScaler Transformation
            </h4>
            <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
              When Next.js submits the 8 clinical inputs (including BMI computed
              from height and weight, and pregnancies defaulted to 0 when
              applicable), FastAPI passes the vector through the fitted{" "}
              <code className="font-mono text-mono-sm text-on-surface">
                MinMaxScaler
              </code>{" "}
              inside{" "}
              <code className="font-mono text-mono-sm text-on-surface">
                diabetes_pipeline.joblib
              </code>
              , mapping every feature into the exact{" "}
              <code className="font-mono text-mono-sm">[0, 1]</code> coordinate
              space learned during training.
            </p>
          </div>

          <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-2">
            <h4 className="font-title text-title-md text-on-surface">
              2. Radial Basis Function (RBF) Kernel Projection
            </h4>
            <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
              The{" "}
              <code className="font-mono text-mono-sm text-on-surface">
                SVC(kernel=&quot;rbf&quot;, C={svmDetails?.c_param ?? 1.0},
                gamma={svmDetails?.gamma_value ?? "scale"})
              </code>{" "}
              model evaluates similarity{" "}
              <code className="font-mono text-mono-sm text-on-surface">
                K(x, xᵢ) = exp(−γ ‖x − xᵢ‖²)
              </code>{" "}
              against{" "}
              <strong>
                {svmDetails?.total_support_vectors ?? 371} learned support
                vectors
              </strong>{" "}
              ({svmDetails?.support_vectors_negative ?? 186} Non-Diabetic and{" "}
              {svmDetails?.support_vectors_positive ?? 185} Diabetic boundary
              cases) to form a smooth, curved separating margin in 8D space.
            </p>
          </div>

          <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-2">
            <h4 className="font-title text-title-md text-on-surface">
              3. Platt Sigmoid Probability Calibration
            </h4>
            <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
              Standard SVMs output only a signed margin distance. Enabling{" "}
              <code className="font-mono text-mono-sm text-on-surface">
                probability=True
              </code>{" "}
              fits an internal 5-fold cross-validated logistic sigmoid (Platt
              scaling) over the decision function so{" "}
              <code className="font-mono text-mono-sm text-on-surface">
                POST /predict
              </code>{" "}
              returns a calibrated 0%–100% probability estimate.
            </p>
          </div>

          <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-2">
            <h4 className="font-title text-title-md text-on-surface">
              4. Clinical Risk Stratification Tiers
            </h4>
            <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
              To make probability actionable on the dashboard, FastAPI maps
              calibrated probabilities into three clear risk bands:{" "}
              <strong className="text-success">Low Risk (&lt; 35%)</strong>,{" "}
              <strong className="text-warning">
                Moderate Risk (35% – 64%)
              </strong>
              , and <strong className="text-error">High Risk (≥ 65%)</strong>,
              paired with the binary{" "}
              <code className="font-mono text-mono-sm">0 / 1</code> SVM class
              decision.
            </p>
          </div>
        </div>
      </article>
    </section>
  );
}
