/**
 * Today — home screen.
 *
 * Tasks section uses today_only=true which the API resolves against
 * the current date and scheduled_for. Tasks pinned to a past date
 * do NOT appear here — they go to the Backlog section below.
 */
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { tasksApi, applicationsApi, jobsApi } from "@/lib/api";

// ISO date for today in the user's local timezone
function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const SPRING = { type: "spring", stiffness: 400, damping: 28 };

export default function TodayPage() {
  const qc = useQueryClient();
  const today = todayISO();

  // Tasks for today (scheduled_for == today, not done)
  const { data: todayTasks = [] } = useQuery({
    queryKey: ["tasks", "today"],
    queryFn: () => tasksApi.list({ today_only: true }),
    staleTime: 0,
  });

  // All open tasks — used to compute backlog (today=true, scheduled_for < today, not done)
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["tasks", "today"] });
    },
  });

  // Reschedule a backlog task to today
  const rescheduleToday = useMutation({
    mutationFn: (id: number) => tasksApi.update(id, { scheduled_for: today }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["tasks", "today"] });
    },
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
      <header className="mb-5">
        <p className="text-xs text-[var(--color-muted)] uppercase tracking-widest mb-1">Home</p>
        <h1 className="font-serif text-[2.15rem] leading-tight tracking-tight">Today</h1>
        <p className="text-xs text-[var(--color-muted)] mt-1">{today}</p>
      </header>

      {/* Today's tasks */}
      <Section title="Tasks" linkTo="/tasks" linkLabel="Board">
        {todayTasks.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">
            Nothing on today's list.{" "}
            <Link to="/tasks" className="text-[var(--color-green)]">Add on the board.</Link>
          </p>
        ) : (
          <ul className="space-y-2">
            {todayTasks.map((t) => (
              <motion.li
                key={t.id}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={SPRING}
                className="bg-white border border-[var(--color-line)] rounded-xl p-3 flex justify-between items-start gap-3"
              >
                <div>
                  <p className="text-sm font-medium">{t.title}</p>
                  <p className="text-xs text-[var(--color-muted)]">{t.category} · {t.column}</p>
                </div>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => moveTask.mutate({ id: t.id, column: "done" })}
                  className="text-xs border border-[var(--color-line)] rounded-full px-3 py-1 shrink-0 hover:border-[var(--color-green)] hover:text-[var(--color-green)] transition-colors"
                >
                  Done ✓
                </motion.button>
              </motion.li>
            ))}
          </ul>
        )}
      </Section>

      {/* Backlog — tasks that were Today on a previous day and weren't completed */}
      {backlogTasks.length > 0 && (
        <Section title={`Backlog (${backlogTasks.length})`} linkTo="/tasks" linkLabel="Board">
          <p className="text-xs text-[var(--color-muted)] mb-2">
            These were on Today on a previous day and are still open. Move them to today or leave them on the board.
          </p>
          <ul className="space-y-2">
            {backlogTasks.map((t) => (
              <li
                key={t.id}
                className="bg-white border border-[var(--color-line)] rounded-xl p-3 flex justify-between items-start gap-3"
              >
                <div>
                  <p className="text-sm font-medium">{t.title}</p>
                  <p className="text-xs text-[var(--color-muted)]">
                    {t.category} · was scheduled {t.scheduled_for}
                  </p>
                </div>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => rescheduleToday.mutate(t.id)}
                  className="text-xs border border-[var(--color-line)] rounded-full px-3 py-1 shrink-0 hover:border-[var(--color-green)] transition-colors"
                >
                  Move to today
                </motion.button>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* Follow-ups */}
      <Section title="Follow-ups" linkTo="/applications" linkLabel="Pipeline">
        {followUps.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">No follow-up dates set.</p>
        ) : (
          <ul className="space-y-2">
            {followUps.map((a) => {
              const job = jobMap[a.job_id];
              return (
                <li key={a.id}>
                  <Link
                    to={`/opportunities/${a.job_id}`}
                    className="block bg-white border border-[var(--color-line)] rounded-xl p-3 no-underline text-[var(--color-ink)] hover:border-[#cfc3b2] transition-colors"
                  >
                    <p className="text-sm font-medium">{job?.company ?? `Job #${a.job_id}`}</p>
                    <p className="text-xs text-[var(--color-muted)]">
                      {a.follow_up_date} · {a.status}
                    </p>
                    {a.note && <p className="text-xs mt-1">{a.note}</p>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      {/* Top matches */}
      <Section title="Top matches" linkTo="/opportunities" linkLabel="All listings">
        <p className="text-xs text-[var(--color-muted)] mb-2">
          Guidance scores — not a hiring probability.
        </p>
        {topJobs.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">
            No jobs yet.{" "}
            <Link to="/opportunities" className="text-[var(--color-green)]">Paste one.</Link>
          </p>
        ) : (
          <ul className="space-y-2">
            {topJobs.map((j) => (
              <li key={j.id}>
                <Link
                  to={`/opportunities/${j.id}`}
                  className="block bg-white border border-[var(--color-line)] rounded-xl p-3 no-underline text-[var(--color-ink)] hover:border-[#cfc3b2] transition-colors"
                >
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <p className="font-semibold text-sm">{j.company}</p>
                      <p className="text-xs text-[var(--color-muted)]">{j.title}</p>
                      {j.card_reason && <p className="text-xs mt-1">{j.card_reason}</p>}
                    </div>
                    {j.score != null && (
                      <span className="font-serif text-2xl leading-none shrink-0">{j.score}</span>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function Section({
  title,
  linkTo,
  linkLabel,
  children,
}: {
  title: string;
  linkTo: string;
  linkLabel: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4 mb-3">
      <div className="flex justify-between items-baseline mb-3">
        <h2 className="font-serif text-lg">{title}</h2>
        <Link to={linkTo} className="text-xs text-[var(--color-green)] no-underline hover:underline">
          {linkLabel}
        </Link>
      </div>
      {children}
    </section>
  );
}
