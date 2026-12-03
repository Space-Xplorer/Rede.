import { useQuery } from "@tanstack/react-query";
import { tasksApi, applicationsApi, jobsApi } from "@/lib/api";

export default function TodayPage() {
  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks", "today"],
    queryFn: () => tasksApi.list({ today_only: true }),
  });

  const { data: applications = [] } = useQuery({
    queryKey: ["applications"],
    queryFn: () => applicationsApi.list(),
  });

  const { data: jobs = [] } = useQuery({
    queryKey: ["jobs"],
    queryFn: () => jobsApi.list(),
  });

  const topJobs = [...jobs]
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
    .slice(0, 3);

  const followUps = applications
    .filter((a) => a.follow_up_date)
    .sort((a, b) => (a.follow_up_date! > b.follow_up_date! ? 1 : -1));

  return (
    <div>
      <header className="mb-5">
        <p className="text-xs text-[var(--color-muted)] uppercase tracking-widest mb-1">
          Home
        </p>
        <h1 className="font-serif text-[2.15rem] leading-tight tracking-tight">
          Today
        </h1>
      </header>

      {/* Tasks */}
      <section className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4 mb-3">
        <h2 className="font-serif text-lg mb-3">Tasks</h2>
        {tasks.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">
            No tasks on today's list yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {tasks.map((t) => (
              <li
                key={t.id}
                className="border border-[var(--color-line)] rounded-xl p-3 bg-white/60"
              >
                <p className="font-medium text-sm">{t.title}</p>
                <p className="text-xs text-[var(--color-muted)]">{t.category}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Follow-ups */}
      <section className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4 mb-3">
        <h2 className="font-serif text-lg mb-3">Follow-ups</h2>
        {followUps.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">
            No follow-up dates set.
          </p>
        ) : (
          <ul className="space-y-2">
            {followUps.map((a) => (
              <li
                key={a.id}
                className="border border-[var(--color-line)] rounded-xl p-3 bg-white/60"
              >
                <p className="font-medium text-sm">{a.follow_up_date}</p>
                <p className="text-xs text-[var(--color-muted)]">{a.status}</p>
                {a.note && <p className="text-xs mt-1">{a.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Top matches */}
      <section className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4 mb-3">
        <h2 className="font-serif text-lg mb-1">Top matches</h2>
        <p className="text-xs text-[var(--color-muted)] mb-3">
          Guidance scores — not a hiring probability.
        </p>
        {topJobs.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">No jobs yet.</p>
        ) : (
          <ul className="space-y-2">
            {topJobs.map((j) => (
              <li
                key={j.id}
                className="border border-[var(--color-line)] rounded-xl p-3 bg-white/60 flex justify-between"
              >
                <div>
                  <p className="font-medium text-sm">{j.company}</p>
                  <p className="text-xs text-[var(--color-muted)]">{j.title}</p>
                  {j.card_reason && (
                    <p className="text-xs mt-1">{j.card_reason}</p>
                  )}
                </div>
                {j.score != null && (
                  <span className="font-serif text-2xl leading-none self-start">
                    {j.score}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
