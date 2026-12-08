interface SiteFooterProps {
  datasetRecords?: number;
}

export function SiteFooter({ datasetRecords = 768 }: SiteFooterProps) {
  return (
    <footer className="border-t border-outline-variant bg-surface-container-lowest mt-auto">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin py-gutter-md flex flex-col sm:flex-row items-center justify-between gap-gutter-sm text-center sm:text-left">
        <p className="font-body text-body-sm text-on-surface-variant">
          Diabetes Prediction Using Classification Method · Built with
          scikit-learn, FastAPI, and Next.js
        </p>
        <span className="font-mono text-mono-sm text-on-surface-variant">
          Pima Indians Dataset (n={datasetRecords})
        </span>
      </div>
    </footer>
  );
}
