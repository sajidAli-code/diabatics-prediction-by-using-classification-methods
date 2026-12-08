import type {
  ClinicalSubmissionMeta,
  DiabetesInput,
  PredictionResponse,
} from "@/lib/api";

interface ResultCardProps {
  result: PredictionResponse | null;
  lastInput: DiabetesInput | null;
  lastMeta: ClinicalSubmissionMeta | null;
  errorMessage: string | null;
  isSubmitting: boolean;
  latencyMs: number | null;
}

export function ResultCard({
  result,
  lastInput,
  lastMeta,
  errorMessage,
  isSubmitting,
  latencyMs,
}: ResultCardProps) {
  const probabilityPct = result ? Math.round(result.probability * 100) : 0;
  const isPositive = result?.prediction === 1;
  const isModerate = result?.risk_level === "Moderate" && !isPositive;

  const statusPill = isSubmitting
    ? {
      icon: "hourglass_top",
      label: "Evaluating",
      className: "bg-surface-container-low text-on-surface-variant",
    }
    : errorMessage
      ? {
        icon: "error",
        label: "Error",
        className: "bg-error-container text-on-error-container",
      }
      : result
        ? isPositive
          ? {
            icon: "warning",
            label: "Evaluated",
            className: "bg-error-container text-on-error-container",
          }
          : isModerate
            ? {
              icon: "info",
              label: "Evaluated",
              className: "bg-warning-container text-on-warning-container",
            }
            : {
              icon: "check_circle",
              label: "Evaluated",
              className: "bg-success-container text-on-success-container",
            }
        : {
          icon: "hourglass_empty",
          label: "Standby",
          className: "bg-surface-container-low text-on-surface-variant",
        };

  const bannerTheme = isPositive
    ? {
      bannerClass: "border-error/25 bg-error-container/25",
      badgeClass: "bg-error text-on-error",
      badgeText: `Positive · ${result?.risk_level ?? "High"} Risk`,
      headline: "Elevated Diabetes Risk",
      progressClass: "risk-progress--high",
    }
    : isModerate
      ? {
        bannerClass: "border-warning/25 bg-warning-container/30",
        badgeClass: "bg-warning text-on-warning",
        badgeText: "Negative · Moderate Risk",
        headline: "Moderate Diabetes Risk",
        progressClass: "risk-progress--moderate",
      }
      : {
        bannerClass: "border-success/25 bg-success-container/30",
        badgeClass: "bg-success text-on-success",
        badgeText: `Negative · ${result?.risk_level ?? "Low"} Risk`,
        headline: "Low Diabetes Risk",
        progressClass: "risk-progress--low",
      };

  const snapshotTiles = lastInput
    ? [
      { label: "Age", value: `${lastInput.age} yrs` },
      {
        label: "Pregnancies",
        value:
          lastMeta?.sex === "male"
            ? "0 (N/A)"
            : `${lastInput.preg ?? 0}`,
      },
      {
        label: "BMI (Auto)",
        value: `${lastInput.mass} kg/m²`,
        subtext: lastMeta
          ? `${lastMeta.heightCm} cm · ${lastMeta.weightKg} kg`
          : undefined,
      },
      { label: "Pedigree", value: `${lastInput.pedi}` },
      { label: "Glucose", value: `${lastInput.plas} mg/dL` },
      { label: "Blood Press.", value: `${lastInput.pres} mm Hg` },
      { label: "Skinfold", value: `${lastInput.skin} mm` },
      { label: "Insulin", value: `${lastInput.test} mu U/ml` },
    ]
    : [];

  return (
    <aside
      aria-labelledby="result-heading"
      className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg sm:p-gutter-xl shadow-[0_12px_32px_-8px_rgba(25,28,29,0.06)] flex flex-col gap-gutter-lg"
    >
      <header className="flex items-start justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="flex flex-col gap-gutter-xs">
          <h2
            id="result-heading"
            className="font-headline text-headline-md text-on-surface"
          >
            Classification Result
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Real-time output from the FastAPI SVM endpoint.
          </p>
        </div>
        <span
          id="result-status-pill"
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm shrink-0 ${statusPill.className}`}
        >
          <span
            className="material-symbols-outlined text-[14px]"
            aria-hidden="true"
          >
            {statusPill.icon}
          </span>
          <span>{statusPill.label}</span>
        </span>
      </header>

      {/* Screen-reader polite live region */}
      <div aria-live="polite" className="sr-only">
        {errorMessage
          ? `Prediction error: ${errorMessage}`
          : result
            ? `Prediction complete: ${bannerTheme.headline} (${result.label}), ${probabilityPct} percent probability.`
            : ""}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-md border border-error/30 bg-error-container/30 p-gutter-md text-on-error-container font-body text-body-md"
        >
          <p className="font-semibold">Unable to complete prediction</p>
          <p className="mt-1 text-body-sm">{errorMessage}</p>
        </div>
      )}

      {!result && !errorMessage && (
        <div
          id="result-ready"
          className="rounded-md bg-surface-container-low border border-dashed border-outline-variant p-gutter-xl flex flex-col items-center text-center gap-gutter-sm"
        >
          <div className="w-12 h-12 rounded-full bg-surface-container-lowest border border-outline-variant flex items-center justify-center text-on-surface-variant">
            <span
              className="material-symbols-outlined text-[24px]"
              aria-hidden="true"
            >
              biotech
            </span>
          </div>
          <h3 className="font-title text-title-md text-on-surface">
            Ready for evaluation
          </h3>
          <p className="font-body text-body-md text-on-surface-variant max-w-md text-pretty">
            Click{" "}
            <strong className="font-semibold text-on-surface">
              Predict Diabetes Risk
            </strong>{" "}
            to calculate BMI from height &amp; weight and evaluate all 8
            clinical features via FastAPI.
          </p>
        </div>
      )}

      {result && (
        <div id="result-output" className="flex flex-col gap-gutter-lg">
          <div
            id="result-banner"
            className={`rounded-md p-gutter-lg flex flex-col gap-gutter-sm border ${bannerTheme.bannerClass}`}
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <span
                id="result-badge"
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm ${bannerTheme.badgeClass}`}
              >
                {bannerTheme.badgeText}
              </span>
              {latencyMs !== null && (
                <span
                  id="result-latency"
                  className="font-mono text-mono-sm tabular-nums text-on-surface-variant"
                >
                  {latencyMs} ms
                </span>
              )}
            </div>

            <div className="flex items-baseline justify-between gap-gutter-md">
              <p
                id="result-headline"
                className="font-headline text-headline-md text-on-surface"
              >
                {bannerTheme.headline}
              </p>
              <p
                id="result-confidence"
                className="font-mono text-mono-lg tabular-nums text-on-surface"
              >
                {probabilityPct}% probability
              </p>
            </div>

            <progress
              id="result-prob-bar"
              value={probabilityPct}
              max={100}
              aria-label="Estimated diabetes probability"
              className={`risk-progress ${bannerTheme.progressClass}`}
            />
          </div>

          {snapshotTiles.length > 0 && (
            <div className="flex flex-col gap-gutter-sm">
              <h3 className="font-label text-label-sm uppercase text-on-surface-variant">
                Submitted Feature Snapshot
              </h3>
              <div
                id="result-features"
                className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm"
              >
                {snapshotTiles.map((tile) => (
                  <div
                    key={tile.label}
                    className="rounded-[10px] bg-surface-container-low p-gutter-sm flex flex-col gap-0.5"
                  >
                    <span className="font-label text-label-sm text-on-surface-variant">
                      {tile.label}
                    </span>
                    <span className="font-mono text-mono-md tabular-nums text-on-surface">
                      {tile.value}
                    </span>
                    {tile.subtext && (
                      <span className="font-mono text-[11px] tabular-nums text-on-surface-variant">
                        {tile.subtext}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <article className="bg-surface-container-low rounded-md p-gutter-md flex items-start gap-gutter-sm">
        <span
          className="material-symbols-outlined text-[18px] text-on-surface-variant shrink-0 mt-0.5"
          aria-hidden="true"
        >
          info
        </span>
        <div>
          <p className="font-body text-body-sm text-on-surface-variant text-pretty">
            <strong className="font-semibold text-on-surface">Note:</strong>{" "}
            This dashboard is a machine learning demonstration project
            trained on the Pima Indians Diabetes dataset. It is
            not a medical diagnosis tool.
          </p>
        </div>
      </article>
    </aside>
  );
}
