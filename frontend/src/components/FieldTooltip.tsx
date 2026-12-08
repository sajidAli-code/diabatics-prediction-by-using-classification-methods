"use client";

import { useEffect, useId, useRef, useState } from "react";

interface FieldTooltipProps {
  label: string;
  summary: string;
}

/**
 * Accessible click-triggered toggletip (`?` button):
 * - Opens and closes on click/Enter/Space of the `?` button (`aria-expanded`).
 * - Dismisses on outside click or pressing Escape.
 */
export function FieldTooltip({ label, summary }: FieldTooltipProps) {
  const tooltipId = useId();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <span ref={containerRef} className="inline-flex items-center">
      <button
        type="button"
        aria-label={`About ${label}`}
        aria-expanded={open}
        aria-controls={open ? tooltipId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center justify-center rounded-full p-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary transition-colors cursor-pointer ${
          open
            ? "bg-primary/10 text-primary"
            : "text-on-surface-variant hover:text-primary hover:bg-surface-container"
        }`}
      >
        <span
          className="material-symbols-outlined text-[15px]"
          aria-hidden="true"
        >
          help
        </span>
      </button>

      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className="absolute bottom-full left-0 z-30 mb-2 w-full max-w-[295px] rounded-md bg-inverse-surface px-3 py-2.5 text-inverse-on-surface shadow-lg border border-outline/25"
        >
          <span className="block font-label text-label-sm uppercase text-secondary-container mb-0.5">
            {label}
          </span>
          <span className="block font-body text-body-sm leading-snug text-inverse-on-surface">
            {summary}
          </span>
        </span>
      )}
    </span>
  );
}
