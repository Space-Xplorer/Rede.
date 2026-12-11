/**
 * Applications — 5-column pipeline (Saved / Applied / Interview / Offer / Rejected).
 */
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { applicationsApi, jobsApi, type ApplicationUpdate } from "@/lib/api";
import { EmptyState, PageHeader, Pill, ScoreBadge, SelectMenu } from "@/components/ui";

const STAGES = [
  { key: "saved", label: "Saved" },
  { key: "applied", label: "Applied" },
  { key: "interview", label: "Interview" },
  { key: "offer", label: "Offer" },
  { key: "rejected", label: "Rejected" },
] as const;

const STAGE_OPTIONS = STAGES.map((s) => ({ value: s.key, label: s.label }));

function formatShortDate(iso: string, today: string): string {
  if (iso === today) return "Today";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { day: "numeric", month: "short" });
}

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function ApplicationsPage() {
  const qc = useQueryClient();
  const today = todayISO();

  const { data: applications = [] } = useQuery({
    queryKey: ["applications"],
    queryFn: () => applicationsApi.list(),
    staleTime: 0,
  });

  const { data: jobs = [] } = useQuery({
    queryKey: ["jobs"],
    queryFn: () => jobsApi.list(),
  });

  const jobMap = Object.fromEntries(jobs.map((j) => [j.id, j]));

  const updateApp = useMutation({
    mutationFn: ({ id, data }: { id: number; data: ApplicationUpdate }) =>
      applicationsApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["applications"] });
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Applications pipeline"
        title="One step at a time."
        subtitle={`${applications.length} tracked application${applications.length === 1 ? "" : "s"} across 5 stages. Nothing is ever sent to an employer.`}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5 items-start">
        {STAGES.map(({ key, label }) => {
          const cards = applications.filter((a) => a.status === key);
          return (
            <section
              key={key}
              className="rounded-xl bg-[var(--color-paper)]/85 border border-[var(--color-line)] p-3 min-h-44"
            >
              <div className="flex items-center justify-between mb-3 px-1">
                <h2 className="text-sm font-semibold text-[var(--color-ink)]">
                  {label}
                </h2>
                <span className="font-mono text-xs text-[var(--color-muted)] tabular-nums">
                  {cards.length}
                </span>
              </div>

              {cards.length === 0 ? (
                <EmptyState title="Empty" />
              ) : (
                <ul className="space-y-2.5">
                  {cards.map((app) => {
                    const job = jobMap[app.job_id];
                    const isDue = Boolean(app.follow_up_date && app.follow_up_date <= today);

                    return (
                      <motion.li
                        key={app.id}
                        layout
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.18 }}
                        className="rounded-lg bg-[var(--color-paper)] border border-[var(--color-line)] p-3 shadow-[0_1px_2px_rgba(15,42,68,0.03)]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          {job ? (
                            <Link
                              to={`/opportunities/${job.id}`}
                              className="text-xs font-medium text-[var(--color-muted)] no-underline hover:text-[var(--color-green)] truncate"
                            >
                              {job.company}
                            </Link>
                          ) : (
                            <span className="text-xs font-medium text-[var(--color-muted)]">
                              Job #{app.job_id}
                            </span>
                          )}
                          {job && <ScoreBadge score={job.score} size="sm" />}
                        </div>

                        {job && (
                          <Link
                            to={`/opportunities/${job.id}`}
                            className="block text-sm font-semibold text-[var(--color-ink)] mt-0.5 no-underline hover:text-[var(--color-green)] leading-snug"
                          >
                            {job.title}
                          </Link>
                        )}

                        {app.note && (
                          <p className="text-xs text-[var(--color-muted)] mt-1.5 line-clamp-2">
                            {app.note}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--color-line)]/60">
                          {app.follow_up_date ? (
                            <span title={app.follow_up_date}>
                              <Pill tone={isDue ? "amber" : "neutral"} mono>
                                {formatShortDate(app.follow_up_date, today)}
                              </Pill>
                            </span>
                          ) : (
                            <span className="text-[11px] text-[var(--color-muted)]">
                              No date
                            </span>
                          )}

                          <SelectMenu
                            ariaLabel={`Move ${job?.company ?? "application"} stage`}
                            size="sm"
                            tone="soft"
                            value={app.status}
                            options={STAGE_OPTIONS}
                            onChange={(status) =>
                              updateApp.mutate({
                                id: app.id,
                                data: { status },
                              })
                            }
                          />
                        </div>
                      </motion.li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
