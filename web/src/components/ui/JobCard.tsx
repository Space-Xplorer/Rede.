import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import type { JobListItem } from "@/lib/api";
import { ScoreBadge } from "./ScoreBadge";
import { EligibilityPill, Pill, type PillTone } from "./Pill";

function formatRecency(postedAt: string | null): { label: string; tone: PillTone } | null {
  if (!postedAt) return null;
  const ts = Date.parse(postedAt);
  if (Number.isNaN(ts)) return null;
  const hours = Math.max(0, Math.floor((Date.now() - ts) / 3_600_000));
  if (hours < 24) return { label: "New · <24h", tone: "accent" };
  const days = Math.floor(hours / 24);
  if (days <= 2) return { label: `New · ${days}d`, tone: "accent" };
  if (days <= 7) return { label: `Recent · ${days}d`, tone: "leaf" };
  if (days <= 30) return { label: `${days}d ago`, tone: "neutral" };
  return { label: `${days}d+ ago`, tone: "amber" };
}

export function JobCard({ job }: { job: JobListItem }) {
  const recency = formatRecency(job.posted_at);
  const sourceText = [
    job.is_pasted ? "Pasted JD" : (job.source_label ?? "Fetched"),
    job.location,
    job.deadline ? `Due ${job.deadline}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link
        to={`/opportunities/${job.id}`}
        className="flex items-center gap-4 sm:gap-5 rounded-xl border border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-4 no-underline text-[var(--color-ink)] hover:border-[var(--color-green)]/40 hover:shadow-[0_4px_14px_rgba(15,42,68,0.06)] transition-all"
      >
        <ScoreBadge score={job.score} />

        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold leading-snug text-[var(--color-ink)] truncate">
            {job.title} <span className="font-normal text-[var(--color-muted)]">· {job.company}</span>
          </p>

          {job.card_reason && (
            <p className="text-[13px] text-[var(--color-muted)] mt-0.5 line-clamp-1">
              {job.card_reason}
            </p>
          )}

          <div className="flex items-center gap-2 flex-wrap mt-2">
            <EligibilityPill state={job.eligibility} label={job.eligibility_label} />
            {recency && (
              <Pill tone={recency.tone} mono>
                {recency.label}
              </Pill>
            )}
            <Pill tone="neutral" mono>
              {sourceText}
            </Pill>
            {job.stipend && (
              <Pill tone="accent" mono>
                {job.stipend}
              </Pill>
            )}
            {job.level_label && (
              <Pill tone="neutral" mono>
                {job.level_label}
              </Pill>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
