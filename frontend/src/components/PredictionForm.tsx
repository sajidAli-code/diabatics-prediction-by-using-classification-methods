"use client";

import { useMemo, useState, type FormEvent } from "react";
import { FieldTooltip } from "@/components/FieldTooltip";
import type { ClinicalSubmissionMeta, DiabetesInput } from "@/lib/api";

type SexOption = "female" | "male";

interface FormValues {
  sex: SexOption;
  age: string;
  preg: string;
  heightCm: string;
  weightKg: string;
  pedi: string;
  plas: string;
  pres: string;
  skin: string;
  test: string;
}

type NumericFieldKey = Exclude<keyof FormValues, "sex">;

interface FieldConfig {
  key: NumericFieldKey;
  idSuffix: string;
  label: string;
  unit: string;
  placeholder: string;
  hint: string;
  summary: string;
  min: number;
  max: number;
  step: string;
  inputMode: "numeric" | "decimal";
  required: boolean;
  group: "profile" | "labs";
}

const SEX_SUMMARY =
  "Used to handle pregnancy history appropriately. Selecting Male automatically sets Pregnancies to 0 (Not Applicable) so male patients never need to enter it.";

const FIELDS: FieldConfig[] = [
  {
    key: "preg",
    idSuffix: "pregnancies",
    label: "Pregnancies",
    unit: "optional",
    placeholder: "0 (if none)",
    hint: "Optional · defaults to 0 if left blank.",
    summary:
      "Total past pregnancies (0–30). Optional field: defaults to 0 when omitted and locks to 0 automatically for male patients.",
    min: 0,
    max: 30,
    step: "1",
    inputMode: "numeric",
    required: false,
    group: "profile",
  },
  {
    key: "age",
    idSuffix: "age",
    label: "Age",
    unit: "years",
    placeholder: "e.g. 34",
    hint: "Patient age (1–120 years).",
    summary:
      "Patient age in completed years. Type 2 diabetes prevalence and insulin resistance risk generally rise with age.",
    min: 1,
    max: 120,
    step: "1",
    inputMode: "numeric",
    required: true,
    group: "profile",
  },
  {
    key: "pedi",
    idSuffix: "dpf",
    label: "Diabetes Pedigree",
    unit: "score",
    placeholder: "e.g. 0.35",
    hint: "Genetic/family history score (0.05–2.50).",
    summary:
      "Diabetes Pedigree Function (DPF) quantifies genetic risk from family diabetes history. Dataset values span 0.08 to 2.42; higher scores reflect stronger hereditary risk.",
    min: 0.05,
    max: 2.5,
    step: "0.01",
    inputMode: "decimal",
    required: true,
    group: "profile",
  },
  {
    key: "heightCm",
    idSuffix: "height",
    label: "Height",
    unit: "cm",
    placeholder: "e.g. 168",
    hint: "Standing height (100–250 cm).",
    summary:
      "Standing body height in centimeters. Next.js combines Height and Body Weight to compute Body Mass Index (BMI = kg/m²) automatically for the SVM model.",
    min: 100,
    max: 250,
    step: "0.1",
    inputMode: "decimal",
    required: true,
    group: "profile",
  },
  {
    key: "weightKg",
    idSuffix: "weight",
    label: "Body Weight",
    unit: "kg",
    placeholder: "e.g. 66",
    hint: "Body weight (25–250 kg).",
    summary:
      "Current body weight in kilograms. Used with Height to derive BMI automatically so you do not need to calculate BMI manually.",
    min: 25,
    max: 250,
    step: "0.1",
    inputMode: "decimal",
    required: true,
    group: "profile",
  },
  {
    key: "plas",
    idSuffix: "glucose",
    label: "Plasma Glucose",
    unit: "mg/dL",
    placeholder: "e.g. 112",
    hint: "2-hr OGTT (typical 70–199).",
    summary:
      "2-hour plasma glucose concentration from an Oral Glucose Tolerance Test (mg/dL). Normal 2-hr OGTT is <140 mg/dL; elevated glucose is the strongest predictor in the SVM model.",
    min: 30,
    max: 300,
    step: "1",
    inputMode: "decimal",
    required: true,
    group: "labs",
  },
  {
    key: "pres",
    idSuffix: "bp",
    label: "Diastolic Blood Pressure",
    unit: "mm Hg",
    placeholder: "e.g. 72",
    hint: "Resting BP (typical 50–110).",
    summary:
      "Resting diastolic blood pressure (mm Hg)—arterial pressure between heartbeats. Normal adult diastolic pressure is typically 60–80 mm Hg.",
    min: 20,
    max: 180,
    step: "1",
    inputMode: "decimal",
    required: true,
    group: "labs",
  },
  {
    key: "skin",
    idSuffix: "skinfold",
    label: "Triceps Skinfold",
    unit: "mm",
    placeholder: "e.g. 22",
    hint: "Triceps skinfold measurement (0–99).",
    summary:
      "Posterior upper-arm triceps skinfold thickness (mm), estimating subcutaneous adipose tissue. Enter 0 if unmeasured (0–99 mm in dataset).",
    min: 0,
    max: 99,
    step: "1",
    inputMode: "decimal",
    required: true,
    group: "labs",
  },
  {
    key: "test",
    idSuffix: "insulin",
    label: "2-Hour Serum Insulin",
    unit: "mu U/ml",
    placeholder: "e.g. 85",
    hint: "Serum insulin level (0–846 mu U/ml).",
    summary:
      "2-hour post-load serum insulin concentration (mu U/ml), indicating pancreatic insulin response and potential insulin resistance (0 if unmeasured, up to 846).",
    min: 0,
    max: 846,
    step: "1",
    inputMode: "decimal",
    required: true,
    group: "labs",
  },
];

const REQUIRED_FIELDS = FIELDS.filter((f) => f.required);

export const LOW_RISK_PRESET: Omit<FormValues, "sex"> = {
  age: "26",
  preg: "1",
  heightCm: "168",
  weightKg: "66",
  pedi: "0.24",
  plas: "92",
  pres: "68",
  skin: "18",
  test: "76",
};

export const HIGH_RISK_PRESET: Omit<FormValues, "sex"> = {
  age: "48",
  preg: "6",
  heightCm: "165",
  weightKg: "100.2",
  pedi: "0.89",
  plas: "174",
  pres: "88",
  skin: "34",
  test: "210",
};

const EMPTY_VALUES: FormValues = {
  sex: "female",
  age: "",
  preg: "",
  heightCm: "",
  weightKg: "",
  pedi: "",
  plas: "",
  pres: "",
  skin: "",
  test: "",
};

function computeBmi(heightCmRaw: string, weightKgRaw: string): number | null {
  if (heightCmRaw.trim() === "" || weightKgRaw.trim() === "") return null;
  const h = Number(heightCmRaw);
  const w = Number(weightKgRaw);
  if (Number.isNaN(h) || Number.isNaN(w) || h < 50 || w <= 0) return null;
  const meters = h / 100;
  return Number((w / (meters * meters)).toFixed(1));
}

function describeBmiCategory(bmi: number): {
  label: string;
  pillClass: string;
} {
  if (bmi < 18.5) {
    return {
      label: "Underweight",
      pillClass: "bg-warning-container text-on-warning-container",
    };
  }
  if (bmi < 25) {
    return {
      label: "Normal",
      pillClass: "bg-success-container text-on-success-container",
    };
  }
  if (bmi < 30) {
    return {
      label: "Overweight",
      pillClass: "bg-warning-container text-on-warning-container",
    };
  }
  return {
    label: "Obese",
    pillClass: "bg-error-container text-on-error-container",
  };
}

interface PredictionFormProps {
  isSubmitting: boolean;
  onSubmit: (
    values: DiabetesInput,
    meta: ClinicalSubmissionMeta
  ) => Promise<void>;
  onReset: () => void;
}

export function PredictionForm({
  isSubmitting,
  onSubmit,
  onReset,
}: PredictionFormProps) {
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [touched, setTouched] = useState<
    Partial<Record<NumericFieldKey, boolean>>
  >({});
  const [submittedOnce, setSubmittedOnce] = useState(false);

  const isMale = values.sex === "male";

  const filledRequiredCount = REQUIRED_FIELDS.filter(
    (field) => values[field.key].trim() !== ""
  ).length;

  const calculatedBmi = useMemo(
    () => computeBmi(values.heightCm, values.weightKg),
    [values.heightCm, values.weightKg]
  );

  const bmiOutOfRange =
    calculatedBmi !== null && (calculatedBmi < 10 || calculatedBmi > 70);

  const getFieldError = (field: FieldConfig, raw: string): string | null => {
    if (field.key === "preg") {
      if (isMale || raw.trim() === "") {
        return null;
      }
    }
    if (raw.trim() === "") {
      return "Required measurement.";
    }
    const num = Number(raw);
    if (Number.isNaN(num) || num < field.min || num > field.max) {
      return `Enter a value between ${field.min} and ${field.max}.`;
    }
    if (field.step === "1" && !Number.isInteger(num)) {
      return `${field.label} must be a whole number.`;
    }
    return null;
  };

  const handleSexChange = (nextSex: SexOption) => {
    setValues((prev) => ({
      ...prev,
      sex: nextSex,
      preg: nextSex === "male" ? "0" : prev.preg === "0" ? "" : prev.preg,
    }));
  };

  const handleChange = (key: NumericFieldKey, nextValue: string) => {
    setValues((prev) => ({ ...prev, [key]: nextValue }));
  };

  const handleBlur = (key: NumericFieldKey) => {
    if (values[key].trim() !== "") {
      setTouched((prev) => ({ ...prev, [key]: true }));
    }
  };

  const applyPreset = (preset: Omit<FormValues, "sex">) => {
    setValues((prev) => ({
      ...preset,
      sex: prev.sex,
      preg: prev.sex === "male" ? "0" : preset.preg,
    }));
    setTouched({});
    setSubmittedOnce(false);
  };

  const handleClear = () => {
    setValues((prev) => ({
      ...EMPTY_VALUES,
      sex: prev.sex,
      preg: prev.sex === "male" ? "0" : "",
    }));
    setTouched({});
    setSubmittedOnce(false);
    onReset();
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmittedOnce(true);

    const firstInvalid = FIELDS.find(
      (field) => getFieldError(field, values[field.key]) !== null
    );
    if (firstInvalid) {
      const el = document.getElementById(`field-${firstInvalid.idSuffix}`);
      el?.focus();
      return;
    }

    if (calculatedBmi === null || bmiOutOfRange) {
      const el = document.getElementById("field-height");
      el?.focus();
      return;
    }

    const pregCount =
      isMale || values.preg.trim() === "" ? 0 : Number(values.preg);

    await onSubmit(
      {
        preg: pregCount,
        plas: Number(values.plas),
        pres: Number(values.pres),
        skin: Number(values.skin),
        test: Number(values.test),
        mass: calculatedBmi,
        pedi: Number(values.pedi),
        age: Number(values.age),
      },
      {
        sex: values.sex,
        heightCm: Number(values.heightCm),
        weightKg: Number(values.weightKg),
        computedBmi: calculatedBmi,
      }
    );
  };

  const renderField = (field: FieldConfig) => {
    const isPregDisabled = field.key === "preg" && isMale;
    const raw = isPregDisabled ? "0" : values[field.key];
    const error = getFieldError(field, raw);
    const showError = Boolean((touched[field.key] || submittedOnce) && error);
    const inputId = `field-${field.idSuffix}`;
    const hintId = `hint-${field.idSuffix}`;
    const errorId = `error-${field.idSuffix}`;
    const describedBy = showError ? `${hintId} ${errorId}` : hintId;

    return (
      <div
        key={field.key}
        className="relative flex flex-col gap-gutter-xs"
      >
        <div className="flex items-center justify-between gap-gutter-xs">
          <div className="inline-flex items-center gap-1">
            <label
              htmlFor={inputId}
              className="font-label text-label-lg text-on-surface"
            >
              {field.label}
              {field.required && (
                <>
                  {" "}
                  <span className="text-primary" aria-hidden="true">
                    *
                  </span>
                </>
              )}
            </label>
            <FieldTooltip label={field.label} summary={field.summary} />
          </div>

          <span className="font-mono text-mono-sm text-on-surface-variant">
            {isPregDisabled ? "N/A · male" : field.unit}
          </span>
        </div>

        <input
          id={inputId}
          name={field.idSuffix}
          type="number"
          inputMode={field.inputMode}
          min={field.min}
          max={field.max}
          step={field.step}
          placeholder={field.placeholder}
          required={field.required}
          disabled={isPregDisabled}
          value={raw}
          aria-invalid={showError ? "true" : "false"}
          aria-describedby={describedBy}
          onChange={(e) => handleChange(field.key, e.target.value)}
          onBlur={() => handleBlur(field.key)}
          className={`clinical-input min-h-[44px] w-full rounded-[10px] border px-3.5 py-2.5 font-mono text-mono-md tabular-nums placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none transition-colors duration-[120ms] ease-state-change ${
            isPregDisabled
              ? "bg-surface-container-low border-outline-variant text-on-surface-variant cursor-not-allowed"
              : showError
                ? "bg-surface-container-lowest border-error bg-error-container/20 text-on-surface"
                : "bg-surface-container-lowest border-outline-variant text-on-surface"
          }`}
        />

        <span
          id={hintId}
          className="font-body text-body-sm text-on-surface-variant"
        >
          {isPregDisabled
            ? "Automatically set to 0 for male patients."
            : field.hint}
        </span>

        {showError && (
          <span id={errorId} className="font-body text-body-sm text-error">
            <span role="img" aria-label="Error">
              ⚠
            </span>{" "}
            {error}
          </span>
        )}
      </div>
    );
  };

  const pregField = FIELDS.find((f) => f.key === "preg")!;
  const otherProfileFields = FIELDS.filter(
    (f) => f.group === "profile" && f.key !== "preg"
  );
  const labFields = FIELDS.filter((f) => f.group === "labs");

  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="flex flex-col gap-gutter-xs">
          <h2
            id="form-heading"
            className="font-headline text-headline-md text-on-surface"
          >
            Patient Clinical Measurements
          </h2>
          <p className="font-body text-body-md text-on-surface-variant text-pretty">
            Enter patient measurements (click ? on any field for its clinical
            summary) or try a preset sample.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div
            className="flex flex-wrap items-center gap-gutter-sm"
            role="group"
            aria-label="Sample presets"
          >
            <button
              id="btn-low-risk"
              type="button"
              onClick={() => applyPreset(LOW_RISK_PRESET)}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-full bg-secondary-container text-on-secondary-container border border-secondary/20 font-label text-label-lg hover:bg-secondary hover:text-on-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary transition-colors duration-[120ms] ease-state-change cursor-pointer"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                verified_user
              </span>
              <span>Low-Risk Sample</span>
            </button>

            <button
              id="btn-high-risk"
              type="button"
              onClick={() => applyPreset(HIGH_RISK_PRESET)}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-full bg-warning-container text-on-warning-container border border-warning/20 font-label text-label-lg hover:bg-warning hover:text-on-warning focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warning transition-colors duration-[120ms] ease-state-change cursor-pointer"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                clinical_notes
              </span>
              <span>High-Risk Sample</span>
            </button>

            <button
              id="btn-clear"
              type="button"
              onClick={handleClear}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-full bg-surface-container-lowest text-on-surface-variant border border-outline-variant font-label text-label-lg hover:bg-surface-container-low hover:text-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-outline transition-colors duration-[120ms] ease-state-change cursor-pointer"
            >
              <span>Clear</span>
            </button>
          </div>

          <span
            id="completion-count"
            className="font-mono text-mono-sm tabular-nums text-on-surface-variant"
          >
            {filledRequiredCount} / {REQUIRED_FIELDS.length} required
          </span>
        </div>
      </div>

      <form
        id="clinical-form"
        onSubmit={handleSubmit}
        noValidate
        aria-labelledby="form-heading"
        className="flex flex-col gap-gutter-xl"
      >
        <fieldset className="flex flex-col gap-gutter-md">
          <legend className="font-label text-label-sm uppercase text-on-surface-variant mb-gutter-xs">
            Patient Profile &amp; History
          </legend>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            {/* Biological Sex Radio Control */}
            <div className="relative flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-xs">
                <div className="inline-flex items-center gap-1">
                  <span
                    id="sex-group-label"
                    className="font-label text-label-lg text-on-surface"
                  >
                    Biological Sex
                  </span>
                  <FieldTooltip label="Biological Sex" summary={SEX_SUMMARY} />
                </div>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  profile
                </span>
              </div>

              <div
                role="radiogroup"
                aria-labelledby="sex-group-label"
                className="grid grid-cols-2 gap-1.5 rounded-[10px] bg-surface-container-low border border-outline-variant p-1 min-h-[44px]"
              >
                {(["female", "male"] as const).map((option) => {
                  const active = values.sex === option;
                  return (
                    <label
                      key={option}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-[7px] px-3 py-1.5 font-label text-label-lg transition-colors cursor-pointer select-none focus-within:outline focus-within:outline-2 focus-within:outline-primary ${
                        active
                          ? "bg-surface-container-lowest text-primary shadow-xs border border-outline-variant/80"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      <input
                        type="radio"
                        name="sex"
                        value={option}
                        checked={active}
                        onChange={() => handleSexChange(option)}
                        className="sr-only"
                      />
                      <span
                        className="material-symbols-outlined text-[17px]"
                        aria-hidden="true"
                      >
                        {option === "female" ? "female" : "male"}
                      </span>
                      <span className="capitalize">{option}</span>
                    </label>
                  );
                })}
              </div>

              <span className="font-body text-body-sm text-on-surface-variant">
                Select Male to skip pregnancy count automatically.
              </span>
            </div>

            {/* Pregnancies (Optional / Auto-0 for Male) */}
            {renderField(pregField)}

            {/* Age, Pedigree, Height, Weight */}
            {otherProfileFields.map(renderField)}
          </div>

          {/* Live Calculated BMI Readout */}
          <div
            id="calculated-bmi-box"
            className={`rounded-md border px-gutter-md py-2.5 flex flex-wrap items-center justify-between gap-gutter-sm ${
              bmiOutOfRange
                ? "border-error bg-error-container/20"
                : "border-outline-variant bg-surface-container-low"
            }`}
          >
            <div className="flex items-center gap-gutter-xs">
              <span
                className="material-symbols-outlined text-[18px] text-on-surface-variant"
                aria-hidden="true"
              >
                monitor_weight
              </span>
              <span className="font-label text-label-lg text-on-surface">
                Auto-Calculated BMI
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                (weight ÷ height²)
              </span>
            </div>

            {calculatedBmi !== null ? (
              <div className="flex items-center gap-gutter-sm">
                <span
                  id="calculated-bmi-value"
                  className="font-mono text-mono-md font-semibold tabular-nums text-on-surface"
                >
                  {calculatedBmi} kg/m²
                </span>
                {!bmiOutOfRange && (
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                      describeBmiCategory(calculatedBmi).pillClass
                    }`}
                  >
                    {describeBmiCategory(calculatedBmi).label}
                  </span>
                )}
              </div>
            ) : (
              <span className="font-mono text-mono-sm text-on-surface-variant">
                Enter height &amp; weight
              </span>
            )}

            {bmiOutOfRange && (
              <p className="w-full font-body text-body-sm text-error">
                <span role="img" aria-label="Error">
                  ⚠
                </span>{" "}
                Calculated BMI ({calculatedBmi} kg/m²) must be between 10 and 70
                kg/m². Please check height and weight.
              </p>
            )}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-gutter-md">
          <legend className="font-label text-label-sm uppercase text-on-surface-variant mb-gutter-xs">
            Lab &amp; Physical Measurements
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            {labFields.map(renderField)}
          </div>
        </fieldset>

        <button
          id="btn-predict"
          type="submit"
          disabled={isSubmitting}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-[10px] bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-[120ms] ease-state-change disabled:cursor-not-allowed disabled:opacity-75 cursor-pointer"
        >
          {isSubmitting ? (
            <progress
              aria-label="Running prediction"
              className="loading-spinner"
            />
          ) : (
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              analytics
            </span>
          )}
          <span>
            {isSubmitting ? "Running SVM Model…" : "Predict Diabetes Risk"}
          </span>
        </button>
      </form>
    </div>
  );
}
