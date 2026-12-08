import Link from "next/link";

interface SiteHeaderProps {
  activePage: "predictor" | "insights";
  title: string;
  eyebrow?: string;
}

export function SiteHeader({
  activePage,
  title,
  eyebrow = "Clinical Decision Support · Machine Learning Analytics",
}: SiteHeaderProps) {
  const navItems = [
    {
      id: "predictor" as const,
      href: "/",
      label: "Risk Predictor",
      icon: "clinical_notes",
    },
    {
      id: "insights" as const,
      href: "/model-insights",
      label: "Model & Data Insights",
      icon: "monitoring",
    },
  ];

  return (
    <header className="border-b border-outline-variant bg-surface-container-lowest">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin py-gutter-lg flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-primary">
            {eyebrow}
          </span>
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
            {title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <nav
            aria-label="Primary"
            className="inline-flex flex-wrap items-center gap-1.5 rounded-full bg-surface-container-low border border-outline-variant p-1"
          >
            {navItems.map((item) => {
              const isCurrent = activePage === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={isCurrent ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-label text-label-lg transition-colors duration-[120ms] ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${isCurrent
                    ? "bg-primary text-on-primary shadow-xs"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                    }`}
                >
                  <span
                    className="material-symbols-outlined text-[18px]"
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
