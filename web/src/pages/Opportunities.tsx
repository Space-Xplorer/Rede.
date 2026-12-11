/**
 * Opportunities — manual Paste JD drawer, Refresh Pipeline trigger, Filter bar, and Job cards.
 */
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw, Plus, Search } from "lucide-react";
import { jobsApi, pipelineApi, type JobCreate } from "@/lib/api";
import {
  Button,
  Card,
  EmptyState,
  JobCard,
  PageHeader,
} from "@/components/ui";

const EMPTY_FORM: JobCreate = {
  company: "",
  title: "",
  location: "",
  season: "",
  family: "SWE",
  level: "intern",
  source_url: "",
  deadline: "",
  stipend: "",
  jd_text: "",
  eligibility: "needs-checking",
};

export default function OpportunitiesPage() {
  const qc = useQueryClient();
  const [pasteOpen, setPasteOpen] = useState(false);
  const [form, setForm] = useState<JobCreate>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof JobCreate, string>>>({});
  const [refreshMsg, setRefreshMsg] = useState<string | null>(null);
  const [refreshErr, setRefreshErr] = useState<string | null>(null);

  // Filters & sort
  const [search, setSearch] = useState("");
  const [familyFilter, setFamilyFilter] = useState("all");
  const [eligFilter, setEligFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"score" | "deadline" | "recent">("score");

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

  const refreshPipeline = useMutation({
    mutationFn: () => pipelineApi.refresh(),
    onSuccess: (res) => {
      setRefreshErr(null);
      const added = res.added ?? res.fetched ?? 0;
      setRefreshMsg(`Pipeline refreshed · ${added} listing${added === 1 ? "" : "s"} processed.`);
      qc.invalidateQueries({ queryKey: ["jobs"] });
    },
    onError: () => {
      setRefreshMsg(null);
      setRefreshErr("Pipeline refresh unavailable yet — paste a JD manually or check backend.");
    },
  });

  function validate(): boolean {
    const e: typeof errors = {};
    if (!form.company?.trim()) e.company = "Required";
    if (!form.title?.trim()) e.title = "Required";
    if (!form.jd_text?.trim()) e.jd_text = "Required";
    if (form.source_url && !/^https?:\/\//i.test(form.source_url)) {
      e.source_url = "Must start with http:// or https://";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    createJob.mutate(form);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs
      .filter((j) => {
        if (familyFilter !== "all" && j.family.toLowerCase() !== familyFilter.toLowerCase()) {
          return false;
        }
        if (eligFilter !== "all" && j.eligibility !== eligFilter) {
          return false;
        }
        if (q) {
          const hay = `${j.company} ${j.title} ${j.location ?? ""} ${j.card_reason ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "deadline") {
          return (a.deadline ?? "9999-99-99").localeCompare(b.deadline ?? "9999-99-99");
        }
        if (sortBy === "recent") {
          return b.id - a.id;
        }
        return (b.score ?? -1) - (a.score ?? -1);
      });
  }, [jobs, search, familyFilter, eligFilter, sortBy]);

  return (
    <div>
      <PageHeader
        eyebrow="Opportunities"
        title="Jobs worth your time."
        subtitle="A higher score is a closer fit on written reasons — never a hiring probability."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => setPasteOpen((o) => !o)}
            >
              <Plus className="w-4 h-4" />
              {pasteOpen ? "Close drawer" : "Paste JD / Add Job"}
            </Button>
            <Button
              variant="primary"
              disabled={refreshPipeline.isPending}
              onClick={() => refreshPipeline.mutate()}
            >
              <RefreshCw
                className={`w-4 h-4 ${refreshPipeline.isPending ? "animate-spin" : ""}`}
              />
              {refreshPipeline.isPending ? "Refreshing…" : "Refresh Pipeline"}
            </Button>
          </>
        }
      />

      {refreshMsg && (
        <div className="mb-4 rounded-xl bg-[var(--color-green-soft)] text-[var(--color-green)] px-4 py-2.5 text-xs font-medium">
          {refreshMsg}
        </div>
      )}
      {refreshErr && (
        <div className="mb-4 rounded-xl bg-[var(--color-amber-soft)] text-[var(--color-amber)] px-4 py-2.5 text-xs font-medium">
          {refreshErr}
        </div>
      )}

      {/* Collapsible Paste JD / Add Job Drawer */}
      <AnimatePresence initial={false}>
        {pasteOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden mb-5"
          >
            <Card className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="font-serif text-xl text-[var(--color-ink)]">
                  Paste JD / Add Job
                </h2>
                <span className="font-mono text-[11px] text-[var(--color-muted)]">
                  Manual entry · source_url is never auto-fetched
                </span>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {createJob.isError && (
                  <p className="text-xs text-[var(--color-red)]">
                    Could not save listing. Check required fields and try again.
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <Field
                    label="Company *"
                    error={errors.company}
                    value={form.company ?? ""}
                    onChange={(v) => setForm((f) => ({ ...f, company: v }))}
                    placeholder="e.g. Razorpay"
                  />
                  <Field
                    label="Title *"
                    error={errors.title}
                    value={form.title ?? ""}
                    onChange={(v) => setForm((f) => ({ ...f, title: v }))}
                    placeholder="e.g. Backend Engineering Intern"
                  />
                  <Field
                    label="Location"
                    value={form.location ?? ""}
                    onChange={(v) => setForm((f) => ({ ...f, location: v }))}
                    placeholder="Bengaluru / Remote"
                  />
                  <Field
                    label="Season"
                    value={form.season ?? ""}
                    onChange={(v) => setForm((f) => ({ ...f, season: v }))}
                    placeholder="Summer 2026"
                  />
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-muted)] mb-1">
                      Family
                    </label>
                    <select
                      className="w-full bg-[var(--color-paper)] border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm"
                      value={form.family ?? "SWE"}
                      onChange={(e) => setForm((f) => ({ ...f, family: e.target.value }))}
                    >
                      <option value="SWE">SWE</option>
                      <option value="AI">AI</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-muted)] mb-1">
                      Level
                    </label>
                    <select
                      className="w-full bg-[var(--color-paper)] border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm"
                      value={form.level ?? "intern"}
                      onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}
                    >
                      <option value="intern">intern</option>
                      <option value="senior">senior</option>
                      <option value="unknown">unknown</option>
                    </select>
                  </div>
                  <Field
                    label="Source URL"
                    error={errors.source_url}
                    value={form.source_url ?? ""}
                    onChange={(v) => setForm((f) => ({ ...f, source_url: v }))}
                    placeholder="https://company.com/jobs/123"
                  />
                  <Field
                    label="Deadline"
                    type="date"
                    value={form.deadline ?? ""}
                    onChange={(v) => setForm((f) => ({ ...f, deadline: v }))}
                  />
                  <Field
                    label="Stipend"
                    value={form.stipend ?? ""}
                    onChange={(v) => setForm((f) => ({ ...f, stipend: v }))}
                    placeholder="e.g. ₹45,000/mo"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-muted)] mb-1">
                    Job description (jd_text) *
                  </label>
                  <textarea
                    className="w-full min-h-32 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm resize-y"
                    value={form.jd_text ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, jd_text: e.target.value }))}
                    placeholder="Paste the raw job description text here. Stored locally on this machine."
                  />
                  {errors.jd_text && (
                    <p className="text-xs text-[var(--color-amber)] mt-1">
                      {errors.jd_text}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <p className="text-xs text-[var(--color-muted)]">
                    Saved locally as needs-checking until scored.
                  </p>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" onClick={() => setPasteOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" variant="primary" disabled={createJob.isPending}>
                      {createJob.isPending ? "Saving…" : "Save listing"}
                    </Button>
                  </div>
                </div>
              </form>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter Bar */}
      <Card className="px-4 py-3 mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-48">
          <Search className="w-4 h-4 text-[var(--color-muted)] shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, role, location, or reason…"
            className="w-full bg-transparent text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            aria-label="Filter by family"
            value={familyFilter}
            onChange={(e) => setFamilyFilter(e.target.value)}
            className="rounded-full bg-[var(--color-gray-soft)] px-3 py-1 text-xs font-medium text-[var(--color-ink)] border border-transparent cursor-pointer"
          >
            <option value="all">Family: All</option>
            <option value="SWE">SWE</option>
            <option value="AI">AI</option>
            <option value="Other">Other</option>
          </select>

          <select
            aria-label="Filter by eligibility"
            value={eligFilter}
            onChange={(e) => setEligFilter(e.target.value)}
            className="rounded-full bg-[var(--color-gray-soft)] px-3 py-1 text-xs font-medium text-[var(--color-ink)] border border-transparent cursor-pointer"
          >
            <option value="all">Eligibility: All</option>
            <option value="clear">clear</option>
            <option value="needs-checking">needs-checking</option>
            <option value="mismatch">mismatch</option>
          </select>

          <select
            aria-label="Sort listings"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "score" | "deadline" | "recent")}
            className="rounded-full bg-[var(--color-gray-soft)] px-3 py-1 text-xs font-medium text-[var(--color-ink)] border border-transparent cursor-pointer"
          >
            <option value="score">Sort: Score ↓</option>
            <option value="deadline">Sort: Deadline</option>
            <option value="recent">Sort: Recent</option>
          </select>
        </div>
      </Card>

      {/* Job Cards */}
      {isLoading ? (
        <p className="text-sm text-[var(--color-muted)] py-8">Loading listings…</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching opportunities"
          description="Try clearing your filters, pasting a job description, or refreshing the pipeline."
        />
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {filtered.map((job) => (
              <motion.li
                key={job.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
              >
                <JobCard job={job} />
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
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-muted)] mb-1">
        {label}
      </label>
      <input
        type={type}
        className="w-full bg-[var(--color-paper)] border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)]"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {error && <p className="text-xs text-[var(--color-amber)] mt-0.5">{error}</p>}
    </div>
  );
}
