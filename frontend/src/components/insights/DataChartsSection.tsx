"use client";

import { useState } from "react";
import type {
  CorrelationAnalytics,
  FeatureStatItem,
  ModelMetadata,
  ScatterPoint,
} from "@/lib/api";

interface DataChartsSectionProps {
  analytics: ModelMetadata;
}

function heatCellStyle(r: number): { bg: string; text: string } {
  const clamped = Math.max(-1, Math.min(1, r));
  if (clamped >= 0) {
    const alpha = Math.round(clamped * 0.85 * 100) / 100;
    return {
      bg: `rgba(120, 0, 38, ${alpha})`,
      text: clamped > 0.48 ? "#FFFFFF" : "#191C1D",
    };
  }
  const alpha = Math.round(Math.abs(clamped) * 0.85 * 100) / 100;
  return {
    bg: `rgba(0, 106, 99, ${alpha})`,
    text: Math.abs(clamped) > 0.48 ? "#FFFFFF" : "#191C1D",
  };
}

export function DataChartsSection({ analytics }: DataChartsSectionProps) {
  const featureStats: FeatureStatItem[] = analytics.feature_stats ?? [];
  const correlations: CorrelationAnalytics | undefined = analytics.correlations;
  const scatterPoints: ScatterPoint[] = analytics.scatter_sample ?? [];

  const [selectedFeatureKey, setSelectedFeatureKey] = useState<string>("plas");
  const [scatterAxis, setScatterAxis] = useState<"mass" | "age">("mass");
  const [selectedHeatCell, setSelectedHeatCell] = useState<{
    row: number;
    col: number;
  }>({ row: 1, col: 8 }); // Default: Glucose × Outcome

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

  const activeFeature =
    featureStats.find((f) => f.key === selectedFeatureKey) ?? featureStats[0];

  const maxBinCount = activeFeature
    ? Math.max(
        1,
        ...activeFeature.histogram.flatMap((b) => [b.negative, b.positive])
      )
    : 1;

  // Scatter plot scaling helpers
  const xMin = 40;
  const xMax = 210;
  const yMin = scatterAxis === "mass" ? 15 : 18;
  const yMax = scatterAxis === "mass" ? 58 : 82;
  const plotLeft = 52;
  const plotRight = 500;
  const plotTop = 20;
  const plotBottom = 250;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;

  const toX = (plas: number) =>
    plotLeft +
    Math.max(0, Math.min(1, (plas - xMin) / (xMax - xMin))) * plotW;
  const toY = (val: number) =>
    plotBottom -
    Math.max(0, Math.min(1, (val - yMin) / (yMax - yMin))) * plotH;

  const beforePosPct = ((before.positive / before.total) * 100).toFixed(1);
  const beforeNegPct = ((before.negative / before.total) * 100).toFixed(1);

  return (
    <section
      aria-labelledby="data-insights-heading"
      className="flex flex-col gap-gutter-xl"
    >
      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-sm uppercase text-secondary">
          Part 1 · Dataset Analytics &amp; Preprocessing
        </span>
        <h2
          id="data-insights-heading"
          className="font-headline text-headline-lg text-on-surface"
        >
          Clinical Cohort Exploration &amp; Feature Relationships
        </h2>
        <p className="font-body text-body-md text-on-surface-variant max-w-3xl">
          The model was trained on the Pima Indians Diabetes clinical dataset (
          {before.total} records, 8 diagnostic attributes). Below is how class
          imbalance, feature distributions, and inter-feature correlations
          shaped preprocessing.
        </p>
      </div>

      {/* Row 1: SMOTE Class Balancing + 2D Clinical Feature Scatter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
        {/* Card A: Class Imbalance & SMOTE */}
        <article className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg sm:p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md">
            <h3 className="font-headline text-headline-md text-on-surface">
              Class Distribution &amp; SMOTE Balancing
            </h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Addressing the 65.1% vs 34.9% class imbalance prior to training so
              the classifier does not under-predict diabetic cases.
            </p>
          </div>

          <div className="flex flex-col gap-gutter-lg">
            {/* Before SMOTE */}
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-baseline justify-between">
                <span className="font-label text-label-lg text-on-surface">
                  1. Raw Dataset (Imbalanced)
                </span>
                <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                  n = {before.total}
                </span>
              </div>
              <div
                role="img"
                aria-label={`Before SMOTE: ${before.negative} Non-Diabetic (${beforeNegPct}%), ${before.positive} Diabetic (${beforePosPct}%)`}
                className="h-8 w-full rounded-md overflow-hidden flex border border-outline-variant"
              >
                <div
                  style={{ width: `${beforeNegPct}%` }}
                  className="bg-secondary text-on-secondary font-mono text-mono-sm flex items-center justify-center px-2"
                >
                  0: {before.negative} ({beforeNegPct}%)
                </div>
                <div
                  style={{ width: `${beforePosPct}%` }}
                  className="bg-primary text-on-primary font-mono text-mono-sm flex items-center justify-center px-2"
                >
                  1: {before.positive} ({beforePosPct}%)
                </div>
              </div>
            </div>

            {/* After SMOTE */}
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-baseline justify-between">
                <span className="font-label text-label-lg text-on-surface">
                  2. After SMOTE Oversampling
                </span>
                <span className="font-mono text-mono-sm tabular-nums text-secondary">
                  n = {after.total} (+{after.synthetic_added ?? 232} minority)
                </span>
              </div>
              <div
                role="img"
                aria-label={`After SMOTE: ${after.negative} Non-Diabetic (50%), ${after.positive} Diabetic (50%)`}
                className="h-8 w-full rounded-md overflow-hidden flex border border-outline-variant"
              >
                <div
                  style={{ width: "50%" }}
                  className="bg-secondary text-on-secondary font-mono text-mono-sm flex items-center justify-center px-2"
                >
                  0: {after.negative} (50.0%)
                </div>
                <div
                  style={{ width: "50%" }}
                  className="bg-primary text-on-primary font-mono text-mono-sm flex items-center justify-center px-2"
                >
                  1: {after.positive} (50.0%)
                </div>
              </div>
            </div>

            {/* Train / Test Split Summary */}
            <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
              <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase text-on-surface-variant">
                  70% Training Set
                </span>
                <span className="font-mono text-mono-lg tabular-nums text-on-surface">
                  {trainSplit.total} rows
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  {trainSplit.negative} Neg · {trainSplit.positive} Pos
                </span>
              </div>
              <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase text-on-surface-variant">
                  30% Holdout Test Set
                </span>
                <span className="font-mono text-mono-lg tabular-nums text-on-surface">
                  {testSplit.total} rows
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  {testSplit.negative} Neg · {testSplit.positive} Pos
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-md bg-surface-container-low p-gutter-md font-body text-body-sm text-on-surface-variant">
            <strong className="text-on-surface">Why SMOTE?</strong> Rather than
            duplicating minority rows verbatim (which risks overfitting), SMOTE
            interpolates synthetic diabetic records along line segments joining
            5 nearest diabetic neighbors in feature space.
          </div>
        </article>

        {/* Card B: 2D Clinical Feature Scatter Plot */}
        <article className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg sm:p-gutter-xl flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-wrap items-start justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-headline text-headline-md text-on-surface">
                2D Clinical Separation Space
              </h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                Stratified cohort sample (n={scatterPoints.length}) showing how
                Glucose interacts non-linearly with BMI and Age.
              </p>
            </div>

            <div
              role="group"
              aria-label="Scatter Y-axis feature"
              className="inline-flex rounded-full bg-surface-container-low border border-outline-variant p-1"
            >
              <button
                type="button"
                onClick={() => setScatterAxis("mass")}
                className={`px-3 py-1 rounded-full font-label text-label-sm transition-colors cursor-pointer ${
                  scatterAxis === "mass"
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Glucose × BMI
              </button>
              <button
                type="button"
                onClick={() => setScatterAxis("age")}
                className={`px-3 py-1 rounded-full font-label text-label-sm transition-colors cursor-pointer ${
                  scatterAxis === "age"
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Glucose × Age
              </button>
            </div>
          </div>

          <figure className="flex flex-col gap-gutter-sm">
            <svg
              role="img"
              viewBox="0 0 520 290"
              className="w-full h-auto overflow-visible"
            >
              <title>
                Scatter plot of Plasma Glucose versus{" "}
                {scatterAxis === "mass" ? "BMI" : "Age"} colored by diabetes
                diagnosis
              </title>

              {/* Background plot area */}
              <rect
                x={plotLeft}
                y={plotTop}
                width={plotW}
                height={plotH}
                rx={6}
                fill="#F8F9FA"
                stroke="#E1E3E4"
              />

              {/* Clinical Reference Thresholds */}
              {/* 140 mg/dL OGTT Prediabetes Threshold */}
              <line
                x1={toX(140)}
                y1={plotTop}
                x2={toX(140)}
                y2={plotBottom}
                stroke="#780026"
                strokeDasharray="4 4"
                strokeOpacity="0.45"
              />
              <text
                x={toX(140) + 5}
                y={plotTop + 13}
                fontSize="10"
                fill="#780026"
                fontFamily="var(--font-jetbrains-mono), monospace"
              >
                140 mg/dL OGTT
              </text>

              {/* Horizontal threshold: BMI 30 (Obesity) or Age 45 */}
              <line
                x1={plotLeft}
                y1={toY(scatterAxis === "mass" ? 30 : 45)}
                x2={plotRight}
                y2={toY(scatterAxis === "mass" ? 30 : 45)}
                stroke="#5C5F60"
                strokeDasharray="4 4"
                strokeOpacity="0.45"
              />
              <text
                x={plotLeft + 6}
                y={toY(scatterAxis === "mass" ? 30 : 45) - 5}
                fontSize="10"
                fill="#5C5F60"
                fontFamily="var(--font-jetbrains-mono), monospace"
              >
                {scatterAxis === "mass" ? "BMI 30 kg/m²" : "Age 45 yrs"}
              </text>

              {/* X-axis ticks */}
              {[60, 100, 140, 180].map((tick) => (
                <g key={tick}>
                  <line
                    x1={toX(tick)}
                    y1={plotBottom}
                    x2={toX(tick)}
                    y2={plotBottom + 5}
                    stroke="#757778"
                  />
                  <text
                    x={toX(tick)}
                    y={plotBottom + 17}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#5C5F60"
                    fontFamily="var(--font-jetbrains-mono), monospace"
                  >
                    {tick}
                  </text>
                </g>
              ))}

              {/* Y-axis ticks */}
              {(scatterAxis === "mass"
                ? [20, 30, 40, 50]
                : [25, 40, 55, 70]
              ).map((tick) => (
                <g key={tick}>
                  <line
                    x1={plotLeft - 5}
                    y1={toY(tick)}
                    x2={plotLeft}
                    y2={toY(tick)}
                    stroke="#757778"
                  />
                  <text
                    x={plotLeft - 9}
                    y={toY(tick) + 3}
                    textAnchor="end"
                    fontSize="10"
                    fill="#5C5F60"
                    fontFamily="var(--font-jetbrains-mono), monospace"
                  >
                    {tick}
                  </text>
                </g>
              ))}

              {/* Data Points */}
              {scatterPoints.map((pt, idx) => {
                const cx = toX(pt.plas);
                const cy = toY(scatterAxis === "mass" ? pt.mass : pt.age);
                const isPos = pt.cls === 1;
                return (
                  <circle
                    key={idx}
                    cx={cx}
                    cy={cy}
                    r={isPos ? 3.8 : 3.4}
                    fill={isPos ? "#780026" : "#006A63"}
                    fillOpacity={isPos ? 0.78 : 0.62}
                    stroke="#FFFFFF"
                    strokeWidth="0.6"
                  />
                );
              })}

              {/* Axis titles */}
              <text
                x={(plotLeft + plotRight) / 2}
                y={283}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#191C1D"
              >
                Plasma Glucose Concentration (mg/dL)
              </text>
              <text
                x={14}
                y={(plotTop + plotBottom) / 2}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#191C1D"
                transform={`rotate(-90 14 ${(plotTop + plotBottom) / 2})`}
              >
                {scatterAxis === "mass" ? "BMI (kg/m²)" : "Age (years)"}
              </text>
            </svg>

            <figcaption className="flex flex-wrap items-center justify-between gap-2 text-body-sm text-on-surface-variant">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-full bg-secondary inline-block" />
                  Non-Diabetic (Class 0)
                </span>
                <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block" />
                  Diabetic (Class 1)
                </span>
              </div>
              <span className="font-mono text-mono-sm">
                Curved cluster overlap motivates an RBF kernel over a flat linear cut
              </span>
            </figcaption>
          </figure>
        </article>
      </div>

      {/* Row 2: Interactive Feature Distribution Histogram Explorer */}
      {activeFeature && (
        <article className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-md border-b border-outline-variant pb-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-headline text-headline-md text-on-surface">
                Feature Distribution by Clinical Outcome (8-Bin Histograms)
              </h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                Select any of the 8 clinical measurements to inspect how
                Non-Diabetic and Diabetic patients distribute across value
                ranges.
              </p>
            </div>

            <div
              role="group"
              aria-label="Select clinical feature histogram"
              className="flex flex-wrap gap-1.5"
            >
              {featureStats.map((feat) => {
                const selected = feat.key === activeFeature.key;
                return (
                  <button
                    key={feat.key}
                    type="button"
                    onClick={() => setSelectedFeatureKey(feat.key)}
                    className={`px-3 py-1.5 rounded-full font-label text-label-sm transition-colors cursor-pointer ${
                      selected
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-low text-on-surface-variant border border-outline-variant hover:text-on-surface"
                    }`}
                  >
                    {feat.short_label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            {/* Grouped Bar Histogram */}
            <div className="lg:col-span-8 flex flex-col gap-gutter-sm">
              <div className="grid grid-cols-8 gap-2 items-end h-52 pt-6 px-2 rounded-md bg-surface-container-low border border-outline-variant">
                {activeFeature.histogram.map((bin) => {
                  const negHeightPct = Math.round(
                    (bin.negative / maxBinCount) * 100
                  );
                  const posHeightPct = Math.round(
                    (bin.positive / maxBinCount) * 100
                  );
                  return (
                    <div
                      key={bin.range}
                      className="h-full flex flex-col justify-end items-center gap-1.5 pb-2"
                    >
                      <div className="w-full flex-1 flex items-end justify-center gap-1">
                        <div
                          title={`Non-Diabetic (${bin.range}): ${bin.negative}`}
                          style={{ height: `${Math.max(negHeightPct, bin.negative > 0 ? 4 : 0)}%` }}
                          className="w-3 sm:w-4 rounded-t-xs bg-secondary transition-all duration-[240ms]"
                        />
                        <div
                          title={`Diabetic (${bin.range}): ${bin.positive}`}
                          style={{ height: `${Math.max(posHeightPct, bin.positive > 0 ? 4 : 0)}%` }}
                          className="w-3 sm:w-4 rounded-t-xs bg-primary transition-all duration-[240ms]"
                        />
                      </div>
                      <span className="font-mono text-[10px] tabular-nums text-on-surface-variant text-center leading-tight">
                        {bin.range}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm text-on-surface-variant">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface">
                    <span className="w-2.5 h-2.5 rounded-xs bg-secondary inline-block" />
                    Non-Diabetic (n=500)
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface">
                    <span className="w-2.5 h-2.5 rounded-xs bg-primary inline-block" />
                    Diabetic (n=268)
                  </span>
                </div>
                <span className="font-mono text-mono-sm">
                  Bins in {activeFeature.unit}
                </span>
              </div>
            </div>

            {/* Cohort Stats Callout for Active Feature */}
            <div className="lg:col-span-4 flex flex-col gap-gutter-sm">
              <div className="rounded-md border border-outline-variant bg-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex items-baseline justify-between">
                  <h4 className="font-title text-title-md text-on-surface">
                    {activeFeature.label}
                  </h4>
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    {activeFeature.unit}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-gutter-sm">
                  <div className="rounded bg-secondary-container/70 p-2.5">
                    <span className="block font-label text-label-sm text-on-secondary-container">
                      Non-Diabetic Mean
                    </span>
                    <span className="font-mono text-mono-lg tabular-nums text-on-secondary-container">
                      {activeFeature.neg_mean}
                    </span>
                    <span className="block font-mono text-[11px] text-on-secondary-container/80">
                      Median: {activeFeature.neg_median}
                    </span>
                  </div>

                  <div className="rounded bg-error-container/60 p-2.5">
                    <span className="block font-label text-label-sm text-on-error-container">
                      Diabetic Mean
                    </span>
                    <span className="font-mono text-mono-lg tabular-nums text-on-error-container">
                      {activeFeature.pos_mean}
                    </span>
                    <span className="block font-mono text-[11px] text-on-error-container/80">
                      Median: {activeFeature.pos_median}
                    </span>
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-y-1 text-body-sm pt-1 border-t border-outline-variant">
                  <dt className="text-on-surface-variant">Overall Range:</dt>
                  <dd className="font-mono text-mono-sm text-right text-on-surface">
                    {activeFeature.min} – {activeFeature.max}
                  </dd>
                  <dt className="text-on-surface-variant">IQR (25%–75%):</dt>
                  <dd className="font-mono text-mono-sm text-right text-on-surface">
                    {activeFeature.q25} – {activeFeature.q75}
                  </dd>
                  <dt className="text-on-surface-variant">Zero Readings:</dt>
                  <dd className="font-mono text-mono-sm text-right text-on-surface">
                    {activeFeature.zero_count} ({activeFeature.zero_pct}%)
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </article>
      )}

      {/* Row 3: Target Correlations + 9x9 Pearson Correlation Heatmap */}
      {correlations && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
          {/* Ranked Correlation with Diabetes Class */}
          <article className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg sm:p-gutter-xl flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md">
              <h3 className="font-headline text-headline-md text-on-surface">
                Feature Correlation with Outcome
              </h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                Pearson correlation coefficient (r) between each clinical
                variable and binary diabetes diagnosis.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {correlations.target_correlations.map((item) => {
                const widthPct = Math.min(100, Math.round((Math.abs(item.r) / 0.5) * 100));
                return (
                  <div key={item.key} className="flex flex-col gap-1">
                    <div className="flex items-baseline justify-between">
                      <span className="font-label text-label-lg text-on-surface">
                        {item.label}
                      </span>
                      <span className="font-mono text-mono-sm tabular-nums text-primary font-semibold">
                        r = +{item.r.toFixed(3)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-surface-container overflow-hidden">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full rounded-full bg-primary"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="rounded-md bg-surface-container-low p-gutter-sm font-body text-body-sm text-on-surface-variant">
              <strong className="text-on-surface">Key Finding:</strong> Plasma
              Glucose (+0.467) and BMI (+0.293) exhibit the strongest linear
              associations with diabetes in the cohort.
            </p>
          </article>

          {/* 9x9 Correlation Matrix Heatmap */}
          <article className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg sm:p-gutter-xl flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md">
              <h3 className="font-headline text-headline-md text-on-surface">
                9 × 9 Feature Correlation Heatmap
              </h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                Pairwise Pearson correlation matrix across all clinical features
                and diagnostic outcome. Click any cell to inspect collinearity.
              </p>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[460px]">
                <div className="grid grid-cols-10 gap-1 items-center">
                  <div />
                  {correlations.labels.map((lbl) => (
                    <div
                      key={`col-${lbl}`}
                      className="font-mono text-[10px] font-semibold text-on-surface-variant text-center truncate"
                      title={lbl}
                    >
                      {lbl}
                    </div>
                  ))}

                  {correlations.matrix.map((rowVals, rIdx) => (
                    <div key={`row-${rIdx}`} className="contents">
                      <div
                        className="font-mono text-[10px] font-semibold text-on-surface-variant pr-1 text-right truncate"
                        title={correlations.labels[rIdx]}
                      >
                        {correlations.labels[rIdx]}
                      </div>
                      {rowVals.map((val, cIdx) => {
                        const style = heatCellStyle(val);
                        const isSelected =
                          selectedHeatCell.row === rIdx &&
                          selectedHeatCell.col === cIdx;
                        return (
                          <button
                            key={`${rIdx}-${cIdx}`}
                            type="button"
                            onClick={() =>
                              setSelectedHeatCell({ row: rIdx, col: cIdx })
                            }
                            style={{
                              backgroundColor: style.bg,
                              color: style.text,
                            }}
                            aria-label={`${correlations.labels[rIdx]} and ${correlations.labels[cIdx]} correlation ${val.toFixed(2)}`}
                            className={`h-9 rounded-xs font-mono text-[11px] tabular-nums flex items-center justify-center transition-transform cursor-pointer ${
                              isSelected
                                ? "ring-2 ring-on-surface scale-105 z-10 font-bold"
                                : "hover:opacity-90"
                            }`}
                          >
                            {val.toFixed(2)}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-md bg-surface-container-low border border-outline-variant px-gutter-md py-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="font-body text-body-sm text-on-surface">
                Selected Pair:{" "}
                <strong>
                  {correlations.labels[selectedHeatCell.row]} ×{" "}
                  {correlations.labels[selectedHeatCell.col]}
                </strong>
              </span>
              <span className="font-mono text-mono-md font-semibold text-primary">
                r ={" "}
                {correlations.matrix[selectedHeatCell.row][
                  selectedHeatCell.col
                ].toFixed(3)}
              </span>
            </div>
          </article>
        </div>
      )}

      {/* Row 4: Accessible Summary Statistics & Data Quality Table */}
      <article className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h3
            id="dataset-stats-caption"
            className="font-headline text-headline-md text-on-surface"
          >
            Cohort Descriptive Statistics &amp; Zero-Encoding Audit (n = 768)
          </h3>
          <p className="font-body text-body-sm text-on-surface-variant">
            Complete statistical distribution profile across all 8 diagnostic
            biomarkers, including zero-encoded unmeasured clinical entries.
          </p>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="dataset-stats-caption"
          className="overflow-x-auto rounded-md border border-outline-variant"
        >
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">
              Descriptive statistics across all 8 features of the Pima Indians
              Diabetes dataset
            </caption>
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 bg-surface-container-low px-3.5 py-2.5 font-label text-label-sm uppercase text-on-surface-variant"
                >
                  Feature
                </th>
                <th
                  scope="col"
                  className="px-3 py-2.5 font-label text-label-sm uppercase text-on-surface-variant"
                >
                  Unit
                </th>
                <th
                  scope="col"
                  className="px-3 py-2.5 font-label text-label-sm uppercase text-on-surface-variant text-right"
                >
                  Min
                </th>
                <th
                  scope="col"
                  className="px-3 py-2.5 font-label text-label-sm uppercase text-on-surface-variant text-right"
                >
                  Median
                </th>
                <th
                  scope="col"
                  className="px-3 py-2.5 font-label text-label-sm uppercase text-on-surface-variant text-right"
                >
                  Mean ± SD
                </th>
                <th
                  scope="col"
                  className="px-3 py-2.5 font-label text-label-sm uppercase text-on-surface-variant text-right"
                >
                  Max
                </th>
                <th
                  scope="col"
                  className="px-3 py-2.5 font-label text-label-sm uppercase text-on-surface-variant text-right"
                >
                  Class 0 / Class 1 Mean
                </th>
                <th
                  scope="col"
                  className="px-3.5 py-2.5 font-label text-label-sm uppercase text-on-surface-variant text-right"
                >
                  Zero Entries
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant font-mono text-mono-sm tabular-nums">
              {featureStats.map((feat) => (
                <tr
                  key={feat.key}
                  className="hover:bg-surface-container-low/60 transition-colors"
                >
                  <th
                    scope="row"
                    className="sticky left-0 bg-surface-container-lowest px-3.5 py-2.5 font-label text-label-lg text-on-surface whitespace-nowrap"
                  >
                    {feat.label}
                  </th>
                  <td className="px-3 py-2.5 text-on-surface-variant whitespace-nowrap">
                    {feat.unit}
                  </td>
                  <td className="px-3 py-2.5 text-right text-on-surface">
                    {feat.min}
                  </td>
                  <td className="px-3 py-2.5 text-right text-on-surface">
                    {feat.median}
                  </td>
                  <td className="px-3 py-2.5 text-right text-on-surface whitespace-nowrap">
                    {feat.mean} ± {feat.std}
                  </td>
                  <td className="px-3 py-2.5 text-right text-on-surface">
                    {feat.max}
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">
                    <span className="text-secondary">{feat.neg_mean}</span>
                    {" / "}
                    <span className="text-primary font-semibold">
                      {feat.pos_mean}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                    {feat.zero_count} ({feat.zero_pct}%)
                    {feat.zero_is_missing && feat.zero_count > 0 && (
                      <span className="ml-1.5 inline-block rounded px-1.5 py-0.5 font-label text-[10px] bg-warning-container text-on-warning-container">
                        unmeasured
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}
