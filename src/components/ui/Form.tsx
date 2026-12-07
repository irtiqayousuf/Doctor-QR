"use client";

import { useId, type InputHTMLAttributes, type Ref } from "react";
import { AlertCircle, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/cn";

/** DESIGN 5.9 and 7. Label above, helper or error below, errors tied to the field. */
interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helper?: string;
  error?: string;
  ref?: Ref<HTMLInputElement>;
}

export function TextField({ label, helper, error, className, ref, ...rest }: FieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-err` : helper ? `${id}-help` : undefined;
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label htmlFor={id} className="text-body font-semibold">{label}</label>
      <input
        ref={ref}
        id={id}
        aria-invalid={!!error || undefined}
        aria-describedby={describedBy}
        className={cn(
          "min-h-12 rounded-control border bg-paper px-3 text-body",
          error ? "border-2 border-red" : "border-field-border",
        )}
        {...rest}
      />
      {error ? (
        <p id={`${id}-err`} className="flex items-center gap-1 text-body-small text-red">
          <AlertCircle aria-hidden className="size-4" />
          {error}
        </p>
      ) : helper ? (
        <p id={`${id}-help`} className="text-body-small text-ink-muted">{helper}</p>
      ) : null}
    </div>
  );
}

/** Fixed +91 prefix, numeric keypad, digits grouped as typed (5 + 5). */
export function PhoneField({
  label,
  value,
  onChange,
  error,
  helper,
}: {
  label: string;
  value: string;
  onChange: (digits: string) => void;
  error?: string;
  helper?: string;
}) {
  const id = useId();
  const grouped = value.length > 5 ? `${value.slice(0, 5)} ${value.slice(5)}` : value;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-body font-semibold">{label}</label>
      <div
        dir="ltr"
        className={cn(
          "flex min-h-12 items-center overflow-hidden rounded-control border bg-paper focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink-blue",
          error ? "border-2 border-red" : "border-field-border",
        )}
      >
        <span className="self-stretch border-e border-rule bg-paper-shade px-3 py-3 text-body nums">+91</span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          value={grouped}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 10))}
          className="min-w-0 flex-1 px-3 text-body nums outline-none"
        />
      </div>
      {error ? (
        <p id={`${id}-err`} className="flex items-center gap-1 text-body-small text-red">
          <AlertCircle aria-hidden className="size-4" />
          {error}
        </p>
      ) : helper ? (
        <p className="text-body-small text-ink-muted">{helper}</p>
      ) : null}
    </div>
  );
}

export function Stepper({
  label,
  value,
  onChange,
  min = 0,
  max = 999,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
}) {
  const btn =
    "flex size-12 items-center justify-center rounded-control border border-field-border bg-paper text-ink-blue active:bg-paper-shade disabled:opacity-40";
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-body">{label}</span>
      <div className="flex items-center gap-2" dir="ltr">
        <button type="button" aria-label={`Decrease ${label}`} className={btn} disabled={value <= min} onClick={() => onChange(value - 1)}>
          <Minus aria-hidden className="size-5" />
        </button>
        <output aria-live="polite" className="w-12 text-center text-title-small nums">{value}</output>
        <button type="button" aria-label={`Increase ${label}`} className={btn} disabled={value >= max} onClick={() => onChange(value + 1)}>
          <Plus aria-hidden className="size-5" />
        </button>
      </div>
    </div>
  );
}

export function SegmentedChoice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-body font-semibold">{label}</legend>
      <div className="flex overflow-hidden rounded-control border border-field-border">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "min-h-12 flex-1 border-e border-field-border text-body last:border-e-0",
              value === o.value ? "bg-primary-gradient font-semibold text-white" : "bg-paper active:bg-paper-shade",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function WeekdaySelector({
  label,
  days,
  value,
  onChange,
}: {
  label: string;
  days: string[];
  value: boolean[];
  onChange: (v: boolean[]) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-body font-semibold">{label}</legend>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d, i) => (
          <button
            key={d}
            type="button"
            aria-pressed={value[i]}
            onClick={() => onChange(value.map((v, j) => (j === i ? !v : v)))}
            className={cn(
              "min-h-12 rounded-control text-body-small",
              value[i] ? "bg-primary-gradient font-semibold text-white" : "border border-field-border bg-paper",
            )}
          >
            {d}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4">
      <span className="text-body">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-8 w-14 shrink-0 rounded-full border-2 transition-colors",
          checked ? "border-primary-end bg-primary-gradient" : "border-field-border bg-paper",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-6 rounded-full transition-all",
            checked ? "start-[calc(100%-1.625rem)] bg-white" : "start-0.5 bg-field-border",
          )}
        />
      </button>
    </label>
  );
}
