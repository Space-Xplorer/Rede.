import type { ReactNode } from "react";

export type PillTone = "accent" | "amber" | "red" | "neutral" | "leaf";

const TONE_CLASSES: Record<PillTone, string> = {
  accent: "bg-[var(--color-green-soft)] text-[var(--color-green)]",
  amber: "bg-[var(--color-amber-soft)] text-[var(--color-amber)]",
  red: "bg-[var(--color-red-soft)] text-[var(--color-red)]",
  neutral: "bg-[var(--color-gray-soft)] text-[var(--color-muted)]",
  leaf: "bg-[#eaf3df] text-[var(--color-horizon-near)]",
};

export function Pill({
  tone = "neutral",
  mono = false,
  className = "",
  children,
}: {
  tone?: PillTone;
  mono?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs leading-5 whitespace-nowrap shrink-0 ${
        mono ? "font-mono text-[11px]" : "font-medium"
      } ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function EligibilityPill({
  state,
  label,
}: {
  state: string;
  label?: string | null;
}) {
  const tone: PillTone =
    state === "clear"
      ? "accent"
      : state === "mismatch"
      ? "red"
      : "amber";

  return (
    <Pill tone={tone} mono>
      {label || state}
    </Pill>
  );
}

export function EvidencePill({ mark }: { mark: string }) {
  const tone: PillTone =
    mark === "confirmed"
      ? "accent"
      : mark === "inferred"
      ? "amber"
      : "neutral";

  return (
    <Pill tone={tone} mono>
      {mark}
    </Pill>
  );
}
