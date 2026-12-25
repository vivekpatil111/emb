"use client";

import type { ReactNode } from "react";

export function Slider({
  label,
  value,
  min,
  max,
  step,
  unit,
  hint,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  hint?: string;
  onChange: (v: number) => void;
}) {
  const v = Number.isFinite(value) ? value : min;
  return (
    <label className="block">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium text-ink">{label}</span>
        <span className="tabular-nums text-ink/60">
          {Math.round(v * 100) / 100}
          {unit}
        </span>
      </div>
      <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => onChange(Number(e.target.value))} className="mt-1.5 w-full accent-coral" />
      {hint && <p className="mt-0.5 text-xs text-ink/50">{hint}</p>}
    </label>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
      <span className="font-medium text-ink">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-coral" : "bg-ink/20"}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </label>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="grid rounded-lg bg-ink/5 p-0.5 text-sm" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(([v, l]) => (
        <button key={String(v)} type="button" onClick={() => onChange(v)} className={`rounded-md px-2 py-1.5 ${value === v ? "bg-white font-semibold shadow-sm" : "text-ink/60 hover:text-ink"}`}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function NumberField({ label, value, onChange, unit, step = 0.1 }: { label: string; value: number; onChange: (v: number) => void; unit?: string; step?: number }) {
  return (
    <label className="flex items-center gap-1.5 rounded-lg bg-ink/5 px-2 py-1 text-sm">
      <span className="w-4 text-xs font-semibold text-ink/40">{label}</span>
      <input
        type="number"
        step={step}
        value={Number.isFinite(value) ? Math.round(value * 10) / 10 : 0}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n)) onChange(n);
        }}
        className="w-full min-w-0 bg-transparent tabular-nums outline-none"
      />
      {unit && <span className="text-xs text-ink/40">{unit}</span>}
    </label>
  );
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="space-y-3 border-b border-ink/10 px-4 py-4 last:border-b-0">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-ink/50">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function IconButton({
  title,
  onClick,
  active,
  disabled,
  children,
  className = "",
}: {
  title: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-9 w-9 items-center justify-center rounded-lg text-base transition disabled:opacity-30 ${
        active ? "bg-ink text-white" : "text-ink/70 hover:bg-ink/5 hover:text-ink"
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function Spinner() {
  return <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink/20 border-t-coral" />;
}
