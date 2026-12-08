"use client";

import { useEffect, useState } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { DataChartsSection } from "@/components/insights/DataChartsSection";
import { ModelChartsSection } from "@/components/insights/ModelChartsSection";
import { PipelineOverviewSection } from "@/components/insights/PipelineOverviewSection";
import fallbackSnapshot from "@/data/modelAnalytics.json";
import { fetchModelInfo, type ModelMetadata } from "@/lib/api";

export default function ModelInsightsPage() {
  const [analytics, setAnalytics] = useState<ModelMetadata>(
    fallbackSnapshot as unknown as ModelMetadata
  );
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "offline">(
    "checking"
  );

  useEffect(() => {
    let active = true;
    fetchModelInfo()
      .then((liveInfo) => {
        if (!active) return;
        if (liveInfo.model_comparison && liveInfo.feature_stats) {
          setAnalytics(liveInfo);
        }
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

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader
        activePage="insights"
        title="Model & Data Architecture Insights"
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md sm:px-page-margin py-gutter-xl flex flex-col gap-section">
        <PipelineOverviewSection analytics={analytics} apiStatus={apiStatus} />
        <DataChartsSection analytics={analytics} />
        <ModelChartsSection analytics={analytics} />
      </main>

      <SiteFooter datasetRecords={analytics.dataset_records ?? 768} />
    </div>
  );
}
