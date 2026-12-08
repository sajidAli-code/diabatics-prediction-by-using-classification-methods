"use client";

import { useEffect, useState } from "react";
import { ModelStatsBar } from "@/components/ModelStatsBar";
import { PredictionForm } from "@/components/PredictionForm";
import { ResultCard } from "@/components/ResultCard";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import {
  fetchModelInfo,
  predictDiabetes,
  type ClinicalSubmissionMeta,
  type DiabetesInput,
  type ModelMetadata,
  type PredictionResponse,
} from "@/lib/api";

export default function DashboardPage() {
  const [modelInfo, setModelInfo] = useState<ModelMetadata | null>(null);
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "offline">(
    "checking"
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [lastInput, setLastInput] = useState<DiabetesInput | null>(null);
  const [lastMeta, setLastMeta] = useState<ClinicalSubmissionMeta | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchModelInfo()
      .then((info) => {
        if (!active) return;
        setModelInfo(info);
        setApiStatus("online");
      })
      .catch(() => {
        if (!active) return;
        setApiStatus("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePredict = async (
    values: DiabetesInput,
    meta: ClinicalSubmissionMeta
  ) => {
    setIsSubmitting(true);
    setErrorMessage(null);
    const startTime = performance.now();
    try {
      const prediction = await predictDiabetes(values);
      const elapsed = Math.max(1, Math.round(performance.now() - startTime));
      setResult(prediction);
      setLastInput(values);
      setLastMeta(meta);
      setLatencyMs(elapsed);
      setApiStatus("online");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not reach the FastAPI prediction server.";
      setErrorMessage(msg);
      setResult(null);
      setLatencyMs(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setLastInput(null);
    setLastMeta(null);
    setLatencyMs(null);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader
        activePage="predictor"
        title="Diabetes Risk Prediction Dashboard"
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md sm:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
        <ModelStatsBar modelInfo={modelInfo} apiStatus={apiStatus} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-6">
            <PredictionForm
              isSubmitting={isSubmitting}
              onSubmit={handlePredict}
              onReset={handleReset}
            />
          </div>

          <div className="lg:col-span-6">
            <ResultCard
              result={result}
              lastInput={lastInput}
              lastMeta={lastMeta}
              errorMessage={errorMessage}
              isSubmitting={isSubmitting}
              latencyMs={latencyMs}
            />
          </div>
        </div>
      </main>

      <SiteFooter datasetRecords={modelInfo?.dataset_records ?? 768} />
    </div>
  );
}
