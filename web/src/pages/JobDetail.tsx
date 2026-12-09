/**
 * Job detail — score breakdown, track, follow-up, star rating, edit, delete.
 */
import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { jobsApi, applicationsApi, type ApplicationUpdate, type JobCreate } from "@/lib/api";

const STAGES = ["saved", "applied", "interview", "offer", "rejected"] as const;

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const jobId = Number(id);
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data: job, isLoading: jobLoading } = useQuery({
    queryKey: ["jobs", jobId],
    queryFn: () => jobsApi.get(jobId),
    enabled: !!jobId,
  });

  // Keep staleTime short so returning to this page always shows fresh data
  const { data: application, isLoading: appLoading } = useQuery({
    queryKey: ["applications", "job", jobId],
    queryFn: () => applicationsApi.getByJob(jobId).catch(() => null),
    enabled: !!jobId,
    staleTime: 0,
  });

  const trackJob = useMutation({
    mutationFn: () => applicationsApi.upsert({ job_id: jobId, status: "saved" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["applications", "job", jobId] }),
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
    onSuccess: () => qc.invalidateQueries({ queryKey: ["applications", "job", jobId] }),
  });

  const updateJob = useMutation({
    mutationFn: (data: Partial<JobCreate>) => jobsApi.update(jobId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["jobs", jobId] });
      qc.invalidateQueries({ queryKey: ["jobs"] });
      setEditing(false);
    },
  });

  const deleteJob = useMutation({
    mutationFn: () => jobsApi.delete(jobId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["jobs"] });
      navigate("/opportunities");
    },
  });

  if (jobLoading) return <p className="text-sm text-[var(--color-muted)] py-8">Loading…</p>;
  if (!job) return (
    <div className="py-8">
      <p className="text-sm text-[var(--color-muted)]">Job not found.</p>
      <Link to="/opportunities" className="text-sm text-[var(--color-green)]">← Opportunities</Link>
    </div>
  );

  return (
    <div>
      <div className="flex justify-between items-center mb-3">
        <Link to="/opportunities" className="text-xs text-[var(--color-green)] no-underline hover:underline">
          ← Opportunities
        </Link>
        <div className="flex gap-2">
          <button
            onClick={() => setEditing((e) => !e)}
            className="text-xs border border-[var(--color-line)] rounded-full px-3 py-1 hover:border-[var(--color-green)]"
          >
            {editing ? "Cancel" : "Edit"}
          </button>
          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              className="text-xs border border-[var(--color-line)] rounded-full px-3 py-1 hover:border-red-400 hover:text-red-600"
            >
              Delete
            </button>
          ) : (
            <span className="flex gap-1 items-center">
              <span className="text-xs text-[var(--color-muted)]">Delete this listing?</span>
              <button
                onClick={() => deleteJob.mutate()}
                className="text-xs bg-red-600 text-white rounded-full px-3 py-1"
              >
                Yes, delete
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="text-xs border border-[var(--color-line)] rounded-full px-3 py-1"
              >
                Cancel
              </button>
            </span>
          )}
        </div>
      </div>

      {/* Edit form */}
      <AnimatePresence>
        {editing && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <EditForm job={job} onSave={(data) => updateJob.mutate(data)} saving={updateJob.isPending} />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-[1fr_280px] gap-4 items-start max-md:grid-cols-1">
        {/* Main column */}
        <div className="space-y-3">
          <header>
            <p className="text-xs text-[var(--color-muted)] uppercase tracking-widest">{job.title}</p>
            <h1 className="font-serif text-[2.15rem] leading-tight tracking-tight">{job.company}</h1>
            {job.location && <p className="text-sm text-[var(--color-muted)]">{job.location}</p>}
          </header>

          {job.breakdown.length > 0 && (
            <section className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4">
              <h2 className="font-serif text-lg mb-3">Why this score</h2>
              {job.card_reason && (
                <p className="text-sm text-[var(--color-muted)] mb-3">{job.card_reason}</p>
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

          {job.gaps.length > 0 && (
            <section className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4">
              <h2 className="font-serif text-lg mb-3">Skill gap for this role</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--color-line)]">
                      {["Skill", "Ask", "Reading", "Detail"].map((h) => (
                        <th key={h} className="text-left py-2 pr-3 text-xs text-[var(--color-muted)] font-medium">{h}</th>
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

          {job.jd_text && (
            <section className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4">
              <h2 className="font-serif text-lg mb-2">Description</h2>
              <p className="text-sm whitespace-pre-wrap leading-relaxed">{job.jd_text}</p>
              {job.source_url && (
                <a
                  href={job.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[var(--color-green)] mt-3 inline-block break-all"
                >
                  {job.source_url}
                </a>
              )}
            </section>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-3">
          <section className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4">
            {job.score != null ? (
              <>
                <span className="font-serif text-[3rem] leading-none">{job.score}</span>
                <span className="block text-xs text-[var(--color-muted)] uppercase tracking-wide mb-2">Guidance</span>
              </>
            ) : (
              <span className="font-serif text-[3rem] leading-none text-[var(--color-muted)]">—</span>
            )}
            <div className="space-y-2 mt-1">
              <MetaRow label="Deadline" value={job.deadline_note ?? job.deadline ?? "Not stated"} />
              <MetaRow label="Stipend" value={job.stipend ?? "Not stated"} />
              {job.applicant_metric_text && (
                <MetaRow label="Applicants" value={job.applicant_metric_text} />
              )}
            </div>
          </section>

          {/* Pipeline — only render controls once application state is known */}
          <section className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4">
            <h2 className="font-serif text-lg mb-3">Pipeline</h2>
            {appLoading ? (
              <p className="text-xs text-[var(--color-muted)]">Loading…</p>
            ) : application ? (
              <PipelineControls
                application={application}
                onUpdate={(data) => updateApp.mutate(data)}
                onRemove={() => removeTracking.mutate()}
              />
            ) : (
              <div>
                <button
                  onClick={() => trackJob.mutate()}
                  disabled={trackJob.isPending}
                  className="bg-[var(--color-green)] text-[#f7f4ee] text-sm rounded-full px-5 py-2 w-full disabled:opacity-60"
                >
                  Track this listing
                </button>
                <p className="text-xs text-[var(--color-muted)] mt-2">
                  Creates a Saved entry. Nothing is sent to the employer.
                </p>
              </div>
            )}
          </section>

          {application && (
            <section className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4">
              <h2 className="font-serif text-lg mb-2">Your rating</h2>
              <div className="flex gap-1" role="radiogroup" aria-label="Personal rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <motion.button
                    key={n}
                    whileTap={{ scale: 0.88 }}
                    aria-pressed={application.rating_stars === n}
                    onClick={() => updateApp.mutate({ rating_stars: n })}
                    className={`w-9 h-9 rounded-lg border text-sm transition-colors ${
                      application.rating_stars === n
                        ? "bg-[var(--color-green-soft)] border-[var(--color-green)] text-[var(--color-green)]"
                        : "border-[var(--color-line)] hover:border-[#cfc3b2]"
                    }`}
                  >
                    {n}
                  </motion.button>
                ))}
              </div>
              <p className="text-xs text-[var(--color-muted)] mt-2">
                Stored here. The guidance score does not change.
              </p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

// ── Pipeline controls extracted so they only mount when application is loaded ──

function PipelineControls({
  application,
  onUpdate,
  onRemove,
}: {
  application: { id: number; status: string; follow_up_date: string | null; note: string | null };
  onUpdate: (data: ApplicationUpdate) => void;
  onRemove: () => void;
}) {
  // Local state mirrors the DB values so inputs feel instant (optimistic UX)
  const [note, setNote] = useState(application.note ?? "");
  const [followUp, setFollowUp] = useState(application.follow_up_date ?? "");

  // Keep local state in sync when DB data changes (e.g. after restart)
  const prevStatus = application.status;

  return (
    <div className="space-y-2">
      <label className="block text-xs text-[var(--color-muted)] mb-1">Stage</label>
      <select
        className="w-full bg-white border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm"
        value={application.status}
        onChange={(e) => onUpdate({ status: e.target.value })}
      >
        {STAGES.map((s) => (
          <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
        ))}
      </select>

      <label className="block text-xs text-[var(--color-muted)] mt-2 mb-1">Follow-up date</label>
      <input
        type="date"
        className="w-full bg-white border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm"
        value={followUp}
        onChange={(e) => {
          setFollowUp(e.target.value);
          onUpdate({ follow_up_date: e.target.value || undefined });
        }}
      />

      <label className="block text-xs text-[var(--color-muted)] mt-2 mb-1">Note</label>
      <textarea
        className="w-full bg-white border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm resize-none"
        rows={3}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => onUpdate({ note })}
        placeholder="Notes about this application…"
      />

      <button
        onClick={onRemove}
        className="text-xs text-[var(--color-muted)] hover:text-[var(--color-ink)] mt-1 block"
      >
        Remove from pipeline
      </button>
      <p className="text-xs text-[var(--color-muted)]">Nothing is submitted to an employer.</p>
    </div>
  );
}

// ── Edit form ──────────────────────────────────────────────────────────────────

function EditForm({
  job,
  onSave,
  saving,
}: {
  job: { company: string; title: string; location: string | null; source_url: string | null; deadline: string | null; stipend: string | null; jd_text: string | null };
  onSave: (data: Partial<JobCreate>) => void;
  saving: boolean;
}) {
  const [form, setForm] = useState({
    company: job.company,
    title: job.title,
    location: job.location ?? "",
    source_url: job.source_url ?? "",
    deadline: job.deadline ?? "",
    stipend: job.stipend ?? "",
    jd_text: job.jd_text ?? "",
  });

  return (
    <div className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4 mb-4 space-y-3">
      <h2 className="font-serif text-lg">Edit listing</h2>
      <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
        <EField label="Company" value={form.company} onChange={(v) => setForm((f) => ({ ...f, company: v }))} />
        <EField label="Title" value={form.title} onChange={(v) => setForm((f) => ({ ...f, title: v }))} />
        <EField label="Location" value={form.location} onChange={(v) => setForm((f) => ({ ...f, location: v }))} />
        <EField label="Source URL" value={form.source_url} onChange={(v) => setForm((f) => ({ ...f, source_url: v }))} />
        <EField label="Deadline (YYYY-MM-DD)" value={form.deadline} onChange={(v) => setForm((f) => ({ ...f, deadline: v }))} />
        <EField label="Stipend" value={form.stipend} onChange={(v) => setForm((f) => ({ ...f, stipend: v }))} />
      </div>
      <div>
        <label className="block text-xs text-[var(--color-muted)] mb-1">Description</label>
        <textarea
          className="w-full min-h-32 bg-white border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm resize-y"
          value={form.jd_text}
          onChange={(e) => setForm((f) => ({ ...f, jd_text: e.target.value }))}
        />
      </div>
      <button
        onClick={() => onSave(form)}
        disabled={saving}
        className="bg-[var(--color-green)] text-[#f7f4ee] text-sm rounded-full px-5 py-2 disabled:opacity-60"
      >
        {saving ? "Saving…" : "Save changes"}
      </button>
    </div>
  );
}

function EField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="block text-xs text-[var(--color-muted)] mb-1">{label}</label>
      <input
        type="text"
        className="w-full bg-white border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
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
