/**
 * Today — home screen.
 * Tasks use today_only=true; past-dated Today tasks appear in Overdue / Backlog.
 */
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Sparkles } from "lucide-react";
import { agentApi, tasksApi, applicationsApi, jobsApi, type Task } from "@/lib/api";
import {
  Button,
  EmptyState,
  JobCard,
  PageHeader,
  Pill,
  SectionCard,
} from "@/components/ui";

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formattedDateHeading(): string {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).toUpperCase();
}

const SPRING = { type: "spring" as const, stiffness: 420, damping: 30 };

export default function TodayPage() {
  const qc = useQueryClient();
  const today = todayISO();
  const [backlogOpen, setBacklogOpen] = useState(true);

  const { data: todayTasks = [] } = useQuery({
    queryKey: ["tasks", "today"],
    queryFn: () => tasksApi.list({ today_only: true }),
    staleTime: 0,
  });

  const { data: allTasks = [] } = useQuery({
    queryKey: ["tasks"],
    queryFn: () => tasksApi.list(),
    staleTime: 0,
  });

  const backlogTasks = allTasks.filter(
    (t) =>
      t.today &&
      t.scheduled_for &&
      t.scheduled_for < today &&
      t.column !== "done"
  );

  const { data: applications = [] } = useQuery({
    queryKey: ["applications"],
    queryFn: () => applicationsApi.list(),
  });

  const { data: jobs = [] } = useQuery({
    queryKey: ["jobs"],
    queryFn: () => jobsApi.list(),
  });

  const moveTask = useMutation({
    mutationFn: ({ id, column }: { id: number; column: string }) =>
      tasksApi.update(id, { column }),
    onMutate: async ({ id, column }) => {
      await qc.cancelQueries({ queryKey: ["tasks"] });
      const prevAll = qc.getQueryData<Task[]>(["tasks"]);
      const prevToday = qc.getQueryData<Task[]>(["tasks", "today"]);
      qc.setQueryData<Task[]>(["tasks"], (old = []) =>
        old.map((t) => (t.id === id ? { ...t, column } : t))
      );
      qc.setQueryData<Task[]>(["tasks", "today"], (old = []) =>
        column === "done"
          ? old.filter((t) => t.id !== id)
          : old.map((t) => (t.id === id ? { ...t, column } : t))
      );
      return { prevAll, prevToday };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prevAll) qc.setQueryData(["tasks"], ctx.prevAll);
      if (ctx?.prevToday) qc.setQueryData(["tasks", "today"], ctx.prevToday);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["tasks", "today"] });
    },
  });

  const rescheduleToday = useMutation({
    mutationFn: (id: number) => tasksApi.update(id, { scheduled_for: today }),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ["tasks"] });
      const prevAll = qc.getQueryData<Task[]>(["tasks"]);
      const prevToday = qc.getQueryData<Task[]>(["tasks", "today"]);
      qc.setQueryData<Task[]>(["tasks"], (old = []) =>
        old.map((t) => (t.id === id ? { ...t, scheduled_for: today } : t))
      );
      const moved = prevAll?.find((t) => t.id === id);
      if (moved) {
        qc.setQueryData<Task[]>(["tasks", "today"], (old = []) =>
          old.some((t) => t.id === id)
            ? old.map((t) => (t.id === id ? { ...t, scheduled_for: today } : t))
            : [...old, { ...moved, scheduled_for: today }]
        );
      }
      return { prevAll, prevToday };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prevAll) qc.setQueryData(["tasks"], ctx.prevAll);
      if (ctx?.prevToday) qc.setQueryData(["tasks", "today"], ctx.prevToday);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["tasks", "today"] });
    },
  });

  const planDay = useMutation({
    mutationFn: () => agentApi.planDay(),
  });

  const topJobs = [...jobs]
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
    .slice(0, 3);

  const followUps = applications
    .filter((a) => a.follow_up_date)
    .sort((a, b) => (a.follow_up_date! > b.follow_up_date! ? 1 : -1))
    .slice(0, 5);

  const jobMap = Object.fromEntries(jobs.map((j) => [j.id, j]));

  return (
    <div>
      <PageHeader
        eyebrow={formattedDateHeading()}
        title="Good morning."
        subtitle={`Calm focus for ${today}: ${todayTasks.length} scheduled task${todayTasks.length === 1 ? "" : "s"}, ${followUps.length} follow-up${followUps.length === 1 ? "" : "s"}, ${topJobs.length} top match${topJobs.length === 1 ? "" : "es"}.`}
        actions={
          <Button
            variant="secondary"
            disabled={planDay.isPending}
            onClick={() => planDay.mutate()}
          >
            <Sparkles className="w-4 h-4" />
            {planDay.isPending ? "Planning…" : "Plan my day"}
          </Button>
        }
      />

      {planDay.data && (
        <SectionCard
          eyebrow={planDay.data.used_llm ? "Day Planner · Groq" : "Day Planner · Local"}
          title="Suggested plan"
          className="mb-5"
        >
          <p className="text-sm text-[var(--color-ink)] whitespace-pre-wrap leading-relaxed">
            {planDay.data.plan}
          </p>
        </SectionCard>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.65fr_1fr] gap-5 items-start">
        {/* Main Column */}
        <div className="space-y-5">
          <SectionCard
            eyebrow="Focus"
            title="Today's focus"
            linkTo="/tasks"
            linkLabel="Board"
          >
            {todayTasks.length === 0 ? (
              <EmptyState
                title="Nothing on today's list"
                description="Pin a task to Today on your Kanban board when you're ready."
                action={
                  <Link
                    to="/tasks"
                    className="text-xs font-medium text-[var(--color-green)] no-underline hover:underline"
                  >
                    Open Tasks board →
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-[var(--color-line)]/70">
                <AnimatePresence initial={false}>
                  {todayTasks.map((t) => (
                    <motion.li
                      key={t.id}
                      layout
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={SPRING}
                      className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.88 }}
                          onClick={() => moveTask.mutate({ id: t.id, column: "done" })}
                          aria-label={`Mark "${t.title}" done`}
                          className="w-5 h-5 rounded-md border border-[var(--color-line)] bg-[var(--color-paper)] hover:border-[var(--color-green)] flex items-center justify-center shrink-0 cursor-pointer transition-colors group"
                        >
                          <Check className="w-3 h-3 text-transparent group-hover:text-[var(--color-green)] transition-colors" />
                        </motion.button>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--color-ink)] truncate">
                            {t.title}
                          </p>
                          <p className="text-xs text-[var(--color-muted)]">
                            {t.column}
                            {t.scheduled_for ? ` · ${t.scheduled_for}` : ""}
                          </p>
                        </div>
                      </div>
                      <Pill tone="accent" mono>
                        {t.category}
                      </Pill>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}

            {/* Overdue / Backlog */}
            {backlogTasks.length > 0 && (
              <div className="mt-4 rounded-xl bg-[var(--color-amber-soft)] border border-[var(--color-amber)]/20 p-3">
                <button
                  type="button"
                  onClick={() => setBacklogOpen((o) => !o)}
                  className="w-full flex items-center justify-between text-xs font-medium text-[var(--color-amber)] cursor-pointer"
                >
                  <span>
                    Overdue / Backlog · {backlogTasks.length} open task
                    {backlogTasks.length === 1 ? "" : "s"} from earlier
                  </span>
                  <span className="font-mono">{backlogOpen ? "Hide" : "Review"}</span>
                </button>

                <AnimatePresence initial={false}>
                  {backlogOpen && (
                    <motion.ul
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18 }}
                      className="mt-2.5 space-y-2 overflow-hidden"
                    >
                      {backlogTasks.map((t) => (
                        <li
                          key={t.id}
                          className="rounded-lg bg-[var(--color-paper)] border border-[var(--color-line)] px-3 py-2 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[var(--color-ink)] truncate">
                              {t.title}
                            </p>
                            <p className="text-[11px] text-[var(--color-muted)]">
                              {t.category} · was {t.scheduled_for}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => rescheduleToday.mutate(t.id)}
                          >
                            Move to today
                          </Button>
                        </li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>
            )}
          </SectionCard>

          <SectionCard
            eyebrow="Picked for you"
            title="Top scored matches"
            linkTo="/opportunities"
            linkLabel="All opportunities"
          >
            <p className="text-xs text-[var(--color-muted)] mb-3">
              Guidance scores (0–100) reflect written profile alignment — never a hiring probability.
            </p>
            {topJobs.length === 0 ? (
              <EmptyState
                title="No opportunities yet"
                description="Paste a job description or refresh your pipeline to see scored matches."
                action={
                  <Link
                    to="/opportunities"
                    className="text-xs font-medium text-[var(--color-green)] no-underline hover:underline"
                  >
                    Go to Opportunities →
                  </Link>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {topJobs.map((j) => (
                  <JobCard key={j.id} job={j} />
                ))}
              </div>
            )}
          </SectionCard>
        </div>

        {/* Right Sidebar */}
        <SectionCard
          eyebrow="Coming up"
          title="Follow-up reminders"
          linkTo="/applications"
          linkLabel="Pipeline"
        >
          {followUps.length === 0 ? (
            <EmptyState
              title="No follow-ups scheduled"
              description="Set a follow-up date on any tracked job to see reminders here."
            />
          ) : (
            <ul className="divide-y divide-[var(--color-line)]/70">
              {followUps.map((a) => {
                const job = jobMap[a.job_id];
                const isDue = a.follow_up_date! <= today;
                return (
                  <li key={a.id} className="py-3 first:pt-1 last:pb-1">
                    <Link
                      to={`/opportunities/${a.job_id}`}
                      className="flex items-start gap-3 no-underline text-[var(--color-ink)] group"
                    >
                      <span
                        className={`font-mono text-[11px] w-20 shrink-0 pt-0.5 tabular-nums ${
                          isDue
                            ? "text-[var(--color-amber)] font-semibold"
                            : "text-[var(--color-muted)]"
                        }`}
                      >
                        {a.follow_up_date === today ? "Today" : a.follow_up_date}
                      </span>
                      <span
                        className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                          isDue
                            ? "bg-[var(--color-amber)]"
                            : "bg-[var(--color-green)]"
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium group-hover:text-[var(--color-green)] transition-colors truncate">
                          {job?.company ?? `Job #${a.job_id}`}
                        </p>
                        <p className="text-xs text-[var(--color-muted)] truncate">
                          {job?.title ? `${job.title} · ` : ""}
                          {a.status}
                        </p>
                        {a.note && (
                          <p className="text-xs text-[var(--color-muted)] mt-1 line-clamp-2">
                            {a.note}
                          </p>
                        )}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
