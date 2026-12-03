/**
 * Job detail — score breakdown, track, follow-up, star rating.
 * Slice 1 (paste + reopen) and slice 2 (track) land here.
 */
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { jobsApi, applicationsApi, type ApplicationUpdate } from "@/lib/api";

const STAGES = ["saved", "applied", "interview", "offer", "rejected"] as const;

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const jobId = Number(id);
  const qc = useQueryClient();

  const { data: job, isLoading } = useQuery({
    queryKey: ["jobs", jobId],
    queryFn: () => jobsApi.get(jobId),
    enabled: !!jobId,
  });

  const { data: application } = useQuery({
    queryKey: ["applications", "job", jobId],
    queryFn: () => applicationsApi.getByJob(jobId).catch(() => null),
    enabled: !!jobId,
  });

  const trackJob = useMutation({
    mutationFn: () =>
      applicationsApi.upsert({ job_id: jobId, status: "saved" }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["applications", "job", jobId] }),
  });

  const updateApp = useMutation({
    mutationFn: (data: ApplicationUpdate) =>
      applicationsApi.update(application!.id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["applications", "job", jobId] });
      qc.invalidateQueries({ queryKey: ["applications"] });
    },
  });

  const removeTracking = useMutation({
    mutationFn: () => applicationsApi.delete(application!.id),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["applications", "job", jobId] }),
  });

  if (isLoading) return <p className="text-sm text-[var(--color-muted)]">Loading…</p>;
  if (!job) return <p className="text-sm text-[var(--color-muted)]">Job not found.</p>;

  return (
    <div>
      <p className="text-xs mb-3">
        <Link
          to="/opportunities"
          className="text-[var(--color-green)] no-underline hover:underline"
        >
          ← Opportunities
        </Link>
      </p>

      <div className="grid grid-cols-[1fr_280px] gap-4 items-start max-md:grid-cols-1">
        {/* Main */}
        <div className="space-y-3">
          <header>
            <p className="text-xs text-[var(--color-muted)] uppercase tracking-widest">
              {job.title}
            </p>
            <h1 className="font-serif text-[2.15rem] leading-tight tracking-tight">
              {job.company}
            </h1>
          </header>

          {/* Score breakdown */}
          {job.breakdown.length > 0 && (
            <section className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4">
              <h2 className="font-serif text-lg mb-3">Why this score</h2>
              {job.card_reason && (
                <p className="text-sm text-[var(--color-muted)] mb-3">
                  {job.card_reason}
                </p>
              )}
              <div className="space-y-3">
                {job.breakdown.map((row, i) => (
                  <div key={i} className="grid grid-cols-[9.5rem_1fr] gap-3 max-sm:grid-cols-1">
                    <div>
                      <p className="text-sm font-medium">{row.label}</p>
                      <span className={`inline-block mt-1 text-xs rounded-full px-2 py-0.5 border ${markClass(row.mark)}`}>
                        {row.mark}
                      </span>
                    </div>
                    <p className="text-sm">{row.text}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Gaps */}
          {job.gaps.length > 0 && (
            <section className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4">
              <h2 className="font-serif text-lg mb-3">Skill gap for this role</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--color-line)]">
                      {["Skill", "Ask", "Reading", "Detail"].map((h) => (
                        <th key={h} className="text-left py-2 pr-3 text-xs text-[var(--color-muted)] font-medium">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {job.gaps.map((g, i) => (
                      <tr key={i} className="border-b border-[var(--color-line)]">
                        <td className="py-2 pr-3">{g.skill}</td>
                        <td className="py-2 pr-3 text-[var(--color-muted)]">{g.ask}</td>
                        <td className="py-2 pr-3 text-[var(--color-muted)]">{g.reading}</td>
                        <td className="py-2 text-[var(--color-muted)]">{g.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* JD text */}
          {job.jd_text && (
            <section className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4">
              <h2 className="font-serif text-lg mb-2">Description</h2>
              <p className="text-sm whitespace-pre-wrap">{job.jd_text}</p>
              {job.source_url && (
                <a
                  href={job.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[var(--color-green)] mt-2 inline-block"
                >
                  {job.source_url}
                </a>
              )}
            </section>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-3">
          {/* Score */}
          <section className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4">
            {job.score != null ? (
              <>
                <span className="font-serif text-[3rem] leading-none">{job.score}</span>
                <span className="block text-xs text-[var(--color-muted)] uppercase tracking-wide">
                  Guidance
                </span>
              </>
            ) : (
              <span className="font-serif text-[3rem] leading-none text-[var(--color-muted)]">—</span>
            )}
            <div className="mt-2 space-y-1">
              <MetaRow label="Deadline" value={job.deadline_note ?? job.deadline ?? "Not stated"} />
              <MetaRow label="Stipend" value={job.stipend ?? "Not stated"} />
              {job.applicant_metric_text && (
                <MetaRow label="Applicants" value={job.applicant_metric_text} />
              )}
            </div>
          </section>

          {/* Pipeline */}
          <section className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4">
            <h2 className="font-serif text-lg mb-3">Pipeline</h2>
            {application ? (
              <div className="space-y-2">
                <label className="block text-xs text-[var(--color-muted)] mb-1">
                  Stage
                </label>
                <select
                  className="w-full bg-white border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm"
                  value={application.status}
                  onChange={(e) =>
                    updateApp.mutate({ status: e.target.value })
                  }
                >
                  {STAGES.map((s) => (
                    <option key={s} value={s}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>

                <label className="block text-xs text-[var(--color-muted)] mt-2 mb-1">
                  Follow-up date
                </label>
                <input
                  type="date"
                  className="w-full bg-white border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm"
                  value={application.follow_up_date ?? ""}
                  onChange={(e) =>
                    updateApp.mutate({ follow_up_date: e.target.value || undefined })
                  }
                />

                <label className="block text-xs text-[var(--color-muted)] mt-2 mb-1">
                  Note
                </label>
                <textarea
                  className="w-full bg-white border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm resize-none"
                  rows={3}
                  value={application.note ?? ""}
                  onChange={(e) => updateApp.mutate({ note: e.target.value })}
                />

                <button
                  onClick={() => removeTracking.mutate()}
                  className="text-xs text-[var(--color-muted)] hover:text-[var(--color-ink)] mt-1"
                >
                  Remove from pipeline
                </button>
                <p className="text-xs text-[var(--color-muted)]">
                  Nothing is submitted to an employer.
                </p>
              </div>
            ) : (
              <div>
                <button
                  onClick={() => trackJob.mutate()}
                  disabled={trackJob.isPending}
                  className="bg-[var(--color-green)] text-[#f7f4ee] text-sm rounded-full px-5 py-2 w-full"
                >
                  Track this listing
                </button>
                <p className="text-xs text-[var(--color-muted)] mt-2">
                  Creates a Saved entry. Nothing is sent to the employer.
                </p>
              </div>
            )}
          </section>

          {/* Rating */}
          {application && (
            <section className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4">
              <h2 className="font-serif text-lg mb-2">Your rating</h2>
              <div className="flex gap-1" role="radiogroup" aria-label="Personal rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    aria-pressed={application.rating_stars === n}
                    onClick={() => updateApp.mutate({ rating_stars: n })}
                    className={`w-9 h-9 rounded-lg border text-sm transition-colors ${
                      application.rating_stars === n
                        ? "bg-[var(--color-green-soft)] border-[var(--color-green)] text-[var(--color-green)]"
                        : "border-[var(--color-line)] hover:border-[#cfc3b2]"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[var(--color-muted)] mt-2">
                Stored here. The guidance score does not change. A low rating is
                not a lifetime block.
              </p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-[var(--color-muted)]">{label}</p>
      <p className="text-sm">{value}</p>
    </div>
  );
}

function markClass(mark: string): string {
  const m = mark.toLowerCase();
  if (m.includes("need") || m.includes("not scored")) return "bg-[var(--color-amber-soft)] text-[var(--color-amber)] border-[#e4d2ae]";
  if (m.includes("weak") || m.includes("mismatch")) return "bg-[var(--color-gray-soft)] border-[var(--color-line)]";
  if (m.includes("partial") || m.includes("course")) return "bg-white border-[var(--color-line)]";
  return "bg-[var(--color-green-soft)] text-[var(--color-green)] border-[#c9ddd2]";
}
