import type { ModelMetadata } from "@/lib/api";

interface ModelStatsBarProps {
  modelInfo: ModelMetadata | null;
  apiStatus: "checking" | "online" | "offline";
}

export function ModelStatsBar({ modelInfo, apiStatus }: ModelStatsBarProps) {
  const accuracyText = modelInfo
    ? `${(modelInfo.metrics.accuracy * 100).toFixed(1)}% · F1 ${(
        modelInfo.metrics.f1_score * 100
      ).toFixed(1)}%`
    : "—";

  const statusBadge =
    apiStatus === "online"
      ? {
          text: "API Connected",
          dotClass: "bg-success",
          pillClass: "bg-success-container text-on-success-container",
        }
      : apiStatus === "offline"
        ? {
            text: "API Unreachable",
            dotClass: "bg-error",
            pillClass: "bg-error-container text-on-error-container",
          }
        : {
            text: "Checking API…",
            dotClass: "bg-warning",
            pillClass: "bg-warning-container text-on-warning-container",
          };

  return (
    <section
      aria-label="Model telemetry summary"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch"
    >
      <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-xs">
        <header>
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            Classifier
          </span>
        </header>
        <div>
          <p className="font-title text-title-md text-on-surface">
            {modelInfo?.model_name ?? "Support Vector Machine (SVC)"}
          </p>
        </div>
      </article>

      <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-xs">
        <header>
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            Test Accuracy / F1
          </span>
        </header>
        <div>
          <p className="font-mono text-mono-lg tabular-nums text-on-surface">
            {accuracyText}
          </p>
        </div>
      </article>

      <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-xs">
        <header>
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            Training Pipeline
          </span>
        </header>
        <div>
          <p className="font-title text-title-md text-on-surface">
            SMOTE + MinMaxScaler
          </p>
        </div>
      </article>

      <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-xs">
        <header>
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            Backend Status
          </span>
        </header>
        <div className="flex items-center">
          <span
            role="status"
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm ${statusBadge.pillClass}`}
          >
            <span
              className={`w-2 h-2 rounded-full ${statusBadge.dotClass}`}
              aria-hidden="true"
            />
            <span>{statusBadge.text}</span>
          </span>
        </div>
      </article>
    </section>
  );
}
