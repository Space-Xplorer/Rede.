export function StarRating({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (stars: number) => void;
}) {
  const current = value ?? 0;

  return (
    <div
      className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-paper)] border border-[var(--color-line)] px-3 py-1.5"
      role="radiogroup"
      aria-label="Rating"
    >
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= current;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={n === current}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => onChange(n)}
            className={`text-lg leading-none cursor-pointer transition-transform hover:scale-110 ${
              filled ? "text-[var(--color-amber)]" : "text-[var(--color-line)]"
            }`}
          >
            ★
          </button>
        );
      })}
      <span className="ml-2 font-mono text-xs text-[var(--color-muted)] tabular-nums">
        {current > 0 ? `${current} / 5` : "Unrated"}
      </span>
    </div>
  );
}
