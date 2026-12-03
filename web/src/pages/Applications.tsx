/**
 * Applications — pipeline Kanban (Saved / Applied / Interview / Offer / Rejected).
 */
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { applicationsApi, jobsApi, type ApplicationUpdate } from "@/lib/api";

const STAGES = [
  { key: "saved", label: "Saved" },
  { key: "applied", label: "Applied" },
  { key: "interview", label: "Interview" },
  { key: "offer", label: "Offer" },
  { key: "rejected", label: "Rejected" },
] as const;

export default function ApplicationsPage() {
  const qc = useQueryClient();

  const { data: applications = [] } = useQuery({
    queryKey: ["applications"],
    queryFn: () => applicationsApi.list(),
  });

  const { data: jobs = [] } = useQuery({
    queryKey: ["jobs"],
    queryFn: () => jobsApi.list(),
  });

  const jobMap = Object.fromEntries(jobs.map((j) => [j.id, j]));

  const updateApp = useMutation({
    mutationFn: ({ id, data }: { id: number; data: ApplicationUpdate }) =>
      applicationsApi.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["applications"] }),
  });

  return (
    <div>
      <header className="mb-5">
        <p className="text-xs text-[var(--color-muted)] uppercase tracking-widest mb-1">
          Manual pipeline
        </p>
        <h1 className="font-serif text-[2.15rem] leading-tight tracking-tight">
          Applications
        </h1>
        <p className="text-sm text-[var(--color-muted)] mt-1">
          Statuses are your notes. Nothing is sent to an employer.
        </p>
      </header>

      <div className="grid grid-cols-5 gap-3 overflow-x-auto pb-2 max-lg:grid-cols-1">
        {STAGES.map(({ key, label }) => {
          const cards = applications.filter((a) => a.status === key);
          return (
            <section
              key={key}
              className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-3 min-h-32"
            >
              <h2 className="text-xs font-medium uppercase tracking-widest text-[var(--color-muted)] mb-3">
                {label}
              </h2>
              {cards.length === 0 ? (
                <p className="text-xs text-[var(--color-muted)]">Empty</p>
              ) : (
                <ul className="space-y-2">
                  {cards.map((app) => {
                    const job = jobMap[app.job_id];
                    return (
                      <li
                        key={app.id}
                        className="bg-white border border-[var(--color-line)] rounded-xl p-3"
                      >
                        {job ? (
                          <Link
                            to={`/opportunities/${job.id}`}
                            className="font-medium text-sm no-underline text-[var(--color-ink)] hover:underline"
                          >
                            {job.company}
                          </Link>
                        ) : (
                          <p className="font-medium text-sm">Job #{app.job_id}</p>
                        )}
                        {job && (
                          <p className="text-xs text-[var(--color-muted)]">{job.title}</p>
                        )}
                        {app.note && (
                          <p className="text-xs mt-1">{app.note}</p>
                        )}
                        {app.follow_up_date && (
                          <p className="text-xs text-[var(--color-muted)] mt-1">
                            Follow-up {app.follow_up_date}
                          </p>
                        )}
                        <select
                          className="w-full mt-2 bg-white border border-[var(--color-line)] rounded-lg px-2 py-1 text-xs"
                          value={app.status}
                          onChange={(e) =>
                            updateApp.mutate({
                              id: app.id,
                              data: { status: e.target.value },
                            })
                          }
                        >
                          {STAGES.map((s) => (
                            <option key={s.key} value={s.key}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </li>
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
