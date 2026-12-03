/**
 * Opportunities page — slice 1 of milestone 1.
 * Paste a JD + source link → save → list updates.
 */
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { jobsApi, type JobCreate } from "@/lib/api";

const EMPTY_FORM: JobCreate = {
  company: "",
  title: "",
  location: "",
  source_url: "",
  jd_text: "",
  eligibility: "needs-checking",
};

export default function OpportunitiesPage() {
  const qc = useQueryClient();
  const [pasteOpen, setPasteOpen] = useState(false);
  const [form, setForm] = useState<JobCreate>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof JobCreate, string>>>({});

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ["jobs"],
    queryFn: () => jobsApi.list(),
  });

  const createJob = useMutation({
    mutationFn: (data: JobCreate) => jobsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["jobs"] });
      setForm(EMPTY_FORM);
      setPasteOpen(false);
      setErrors({});
    },
  });

  function validate(): boolean {
    const e: typeof errors = {};
    if (!form.company?.trim()) e.company = "Required";
    if (!form.title?.trim()) e.title = "Required";
    if (!form.jd_text?.trim()) e.jd_text = "Required";
    if (form.source_url && !form.source_url.startsWith("http")) {
      e.source_url = "Must start with http or https";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    createJob.mutate(form);
  }

  const sorted = [...jobs].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));

  return (
    <div>
      <header className="mb-5 max-w-2xl">
        <p className="text-xs text-[var(--color-muted)] uppercase tracking-widest mb-1">
          Listings
        </p>
        <h1 className="font-serif text-[2.15rem] leading-tight tracking-tight">
          Opportunities
        </h1>
        <p className="text-sm text-[var(--color-muted)] mt-1">
          A higher score is a closer fit on the written reasons — not a chance
          of being hired.
        </p>
      </header>

      {/* Paste panel */}
      <div className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl mb-4 overflow-hidden">
        <button
          className="w-full text-left px-4 py-3 text-sm font-medium flex justify-between items-center"
          onClick={() => setPasteOpen((o) => !o)}
        >
          <span>Paste a job description</span>
          <span className="text-[var(--color-muted)]">{pasteOpen ? "−" : "+"}</span>
        </button>

        <AnimatePresence>
          {pasteOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <form onSubmit={handleSubmit} className="px-4 pb-4 space-y-3">
                {createJob.isError && (
                  <p className="text-sm text-[var(--color-amber)]">
                    Something went wrong. Try again.
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <Field
                    label="Company *"
                    error={errors.company}
                    value={form.company ?? ""}
                    onChange={(v) => setForm((f) => ({ ...f, company: v }))}
                  />
                  <Field
                    label="Title *"
                    error={errors.title}
                    value={form.title ?? ""}
                    onChange={(v) => setForm((f) => ({ ...f, title: v }))}
                  />
                  <Field
                    label="Location"
                    value={form.location ?? ""}
                    onChange={(v) => setForm((f) => ({ ...f, location: v }))}
                  />
                  <Field
                    label="Source URL"
                    error={errors.source_url}
                    value={form.source_url ?? ""}
                    onChange={(v) => setForm((f) => ({ ...f, source_url: v }))}
                    placeholder="https://company.com/jobs/123"
                    hint="Stored and displayed. Never fetched."
                  />
                </div>

                <div>
                  <label className="block text-xs text-[var(--color-muted)] mb-1">
                    Description *
                  </label>
                  <textarea
                    className="w-full min-h-32 bg-white border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm resize-y"
                    value={form.jd_text ?? ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, jd_text: e.target.value }))
                    }
                    placeholder="Paste the full description. Stays on this machine."
                  />
                  {errors.jd_text && (
                    <p className="text-xs text-[var(--color-amber)] mt-0.5">
                      {errors.jd_text}
                    </p>
                  )}
                </div>

                <p className="text-xs text-[var(--color-muted)]">
                  Saved locally. Marked Needs checking — no model runs until
                  you connect one.
                </p>

                <button
                  type="submit"
                  disabled={createJob.isPending}
                  className="bg-[var(--color-green)] text-[#f7f4ee] text-sm rounded-full px-5 py-2 disabled:opacity-50"
                >
                  {createJob.isPending ? "Saving…" : "Save listing"}
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Job list */}
      {isLoading ? (
        <p className="text-sm text-[var(--color-muted)]">Loading…</p>
      ) : sorted.length === 0 ? (
        <p className="text-sm text-[var(--color-muted)]">
          No listings yet. Paste one above.
        </p>
      ) : (
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {sorted.map((job) => (
              <motion.li
                key={job.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
              >
                <Link
                  to={`/opportunities/${job.id}`}
                  className="block border border-[var(--color-line)] rounded-2xl p-4 bg-[var(--color-paper)] hover:border-[#cfc3b2] transition-colors no-underline text-[var(--color-ink)]"
                >
                  <div className="flex justify-between gap-4">
                    <div>
                      <p className="font-semibold">{job.company}</p>
                      <p className="text-sm text-[var(--color-muted)]">{job.title}</p>
                      {job.location && (
                        <p className="text-xs text-[var(--color-muted)] mt-0.5">
                          {job.location}
                          {job.deadline ? ` · Deadline ${job.deadline}` : ""}
                        </p>
                      )}
                      {job.card_reason && (
                        <p className="text-sm mt-1">{job.card_reason}</p>
                      )}
                      <div className="flex gap-1.5 flex-wrap mt-2">
                        <EligChip state={job.eligibility} label={job.eligibility_label} />
                        {job.level_label && (
                          <span className="text-xs border border-[var(--color-line)] rounded-full px-2 py-0.5">
                            {job.level_label}
                          </span>
                        )}
                      </div>
                    </div>
                    {job.score != null && (
                      <div className="text-right shrink-0">
                        <span className="font-serif text-[1.8rem] leading-none block">
                          {job.score}
                        </span>
                        <span className="text-[0.72rem] text-[var(--color-muted)] uppercase tracking-wide">
                          Guidance
                        </span>
                      </div>
                    )}
                  </div>
                </Link>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  error,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <div>
      <label className="block text-xs text-[var(--color-muted)] mb-1">{label}</label>
      <input
        type="text"
        className="w-full bg-white border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {hint && <p className="text-xs text-[var(--color-muted)] mt-0.5">{hint}</p>}
      {error && <p className="text-xs text-[var(--color-amber)] mt-0.5">{error}</p>}
    </div>
  );
}

function EligChip({
  state,
  label,
}: {
  state: string;
  label: string | null;
}) {
  const cls =
    state === "needs-checking"
      ? "bg-[var(--color-amber-soft)] text-[var(--color-amber)] border-[#e4d2ae]"
      : state === "mismatch"
      ? "bg-[var(--color-gray-soft)] text-[var(--color-ink)]"
      : "text-[var(--color-muted)]";
  return (
    <span
      className={`text-xs border rounded-full px-2 py-0.5 border-[var(--color-line)] ${cls}`}
    >
      {label ?? state}
    </span>
  );
}
