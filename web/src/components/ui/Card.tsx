import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function Card({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`bg-[var(--color-paper)] border border-[var(--color-line)] rounded-xl shadow-[0_1px_3px_rgba(15,42,68,0.04)] ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionCard({
  eyebrow,
  title,
  action,
  linkTo,
  linkLabel,
  className = "",
  children,
}: {
  eyebrow?: string;
  title: string;
  action?: ReactNode;
  linkTo?: string;
  linkLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={`p-5 sm:p-6 ${className}`}>
      <div className="flex items-baseline justify-between gap-3 mb-4">
        <div>
          {eyebrow && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-muted)] mb-0.5">
              {eyebrow}
            </p>
          )}
          <h2 className="font-serif text-[22px] leading-7 text-[var(--color-ink)]">
            {title}
          </h2>
        </div>
        {action}
        {!action && linkTo && linkLabel && (
          <Link
            to={linkTo}
            className="text-xs font-medium text-[var(--color-green)] no-underline hover:underline shrink-0"
          >
            {linkLabel} →
          </Link>
        )}
      </div>
      {children}
    </Card>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-muted)] mb-1">
            {eyebrow}
          </p>
        )}
        <h1 className="font-serif text-[32px] leading-10 tracking-[-0.02em] text-[var(--color-ink)]">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-[var(--color-muted)] mt-1">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
    </header>
  );
}
