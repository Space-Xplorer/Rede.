import { useEffect, useState } from "react";
import { animate } from "animejs";

export function ScoreBadge({
  score,
  size = "md",
}: {
  score: number | null;
  size?: "sm" | "md" | "lg";
}) {
  const [displayScore, setDisplayScore] = useState(score ?? 0);

  useEffect(() => {
    if (score == null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplayScore(score);
      return;
    }

    const counter = { val: 0 };
    const anim = animate(counter, {
      val: score,
      duration: 500,
      ease: "outExpo",
      onUpdate: () => setDisplayScore(Math.round(counter.val)),
    });

    return () => {
      anim.pause();
    };
  }, [score]);

  if (score == null) {
    if (size === "sm") {
      return (
        <span className="inline-flex items-center justify-center rounded-full bg-[var(--color-gray-soft)] text-[var(--color-muted)] font-mono text-[11px] px-2 py-0.5 whitespace-nowrap shrink-0">
          Unscored
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center rounded-lg bg-[var(--color-gray-soft)] text-[var(--color-muted)] font-mono text-[11px] px-2.5 py-1.5 whitespace-nowrap shrink-0">
        Unscored
      </span>
    );
  }

  if (size === "sm") {
    return (
      <span className="inline-flex items-center justify-center rounded-full bg-[var(--color-green-soft)] text-[var(--color-green)] font-mono text-xs font-medium px-2 py-0.5 tabular-nums shrink-0">
        {displayScore}
      </span>
    );
  }

  const dim = size === "lg" ? "w-16 h-16" : "w-14 h-14";
  const numCls = size === "lg" ? "text-[28px]" : "text-[22px]";

  return (
    <div
      className={`${dim} rounded-xl bg-[var(--color-green-soft)] text-[var(--color-green)] flex flex-col items-center justify-center shrink-0 tabular-nums`}
      title="Guidance match score (0–100) — not a hiring probability"
    >
      <span className={`font-serif ${numCls} leading-none`}>{displayScore}</span>
      <span className="text-[9px] font-semibold uppercase tracking-[0.08em] mt-1">
        Match
      </span>
    </div>
  );
}
