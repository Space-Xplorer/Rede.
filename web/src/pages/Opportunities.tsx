/**
 * Opportunities — manual Paste JD drawer, Refresh Pipeline trigger, Filter bar, and Job cards.
 */
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw, Plus, Search, Building2, List, ChevronDown, ChevronUp } from "lucide-react";
import { jobsApi, pipelineApi, profileApi, type JobCreate, type JobListItem } from "@/lib/api";
import {
  Button,
  Card,
  EmptyState,
  JobCard,
  PageHeader,
  Pill,
  ScoreBadge,
  SelectMenu,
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
  const [sortBy, setSortBy] = useState<"score" | "recency" | "deadline" | "recent">("score");
  const [viewMode, setViewMode] = useState<"grouped" | "individual">("grouped");

  const { data: profileData } = useQuery({
    queryKey: ["profile"],
    queryFn: () => profileApi.get(),
  });
  const preferredSet = useMemo(
    () =>
      new Set(
        (profileData?.profile.scoring.preferred_companies ?? []).map((c) => c.toLowerCase())
      ),
    [profileData]
  );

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
      const pruned = res.pruned ?? 0;
      setRefreshMsg(
        `Pipeline refreshed · ${added} live listing${added === 1 ? "" : "s"} loaded${
          pruned > 0 ? ` (${pruned} stale untracked pruned)` : ""
        }.`
      );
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
        if (sortBy === "recency") {
          return (b.posted_at ?? "").localeCompare(a.posted_at ?? "");
        }
        if (sortBy === "deadline") {
          return (a.deadline ?? "9999-99-99").localeCompare(b.deadline ?? "9999-99-99");
        }
        if (sortBy === "recent") {
          return b.id - a.id;
        }
        return (b.score ?? -1) - (a.score ?? -1);
      });
  }, [jobs, search, familyFilter, eligFilter, sortBy]);

  const companyGroups = useMemo(() => {
    const map = new Map<string, { company: string; jobs: JobListItem[] }>();
    for (const j of filtered) {
      const key = j.company.trim().toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.jobs.push(j);
      } else {
        map.set(key, { company: j.company, jobs: [j] });
      }
    }
    const groups = Array.from(map.values());
    groups.sort((a, b) => {
      const aPref = preferredSet.has(a.company.toLowerCase()) ? 1 : 0;
      const bPref = preferredSet.has(b.company.toLowerCase()) ? 1 : 0;
      if (aPref !== bPref) return bPref - aPref;
      const aTop = Math.max(...a.jobs.map((j) => j.score ?? -1));
      const bTop = Math.max(...b.jobs.map((j) => j.score ?? -1));
      return bTop - aTop;
    });
    return groups;
  }, [filtered, preferredSet]);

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
                    <SelectMenu
                      ariaLabel="Job family"
                      className="w-full"
                      value={form.family ?? "SWE"}
                      options={[
                        { value: "SWE", label: "SWE" },
                        { value: "AI", label: "AI" },
                        { value: "Other", label: "Other" },
                      ]}
                      onChange={(family) => setForm((f) => ({ ...f, family }))}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-muted)] mb-1">
                      Level
                    </label>
                    <SelectMenu
                      ariaLabel="Job level"
                      className="w-full"
                      value={form.level ?? "intern"}
                      options={[
                        { value: "intern", label: "intern" },
                        { value: "senior", label: "senior" },
                        { value: "unknown", label: "unknown" },
                      ]}
                      onChange={(level) => setForm((f) => ({ ...f, level }))}
                    />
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
          <SelectMenu
            ariaLabel="Filter by family"
            size="sm"
            tone="soft"
            value={familyFilter}
            options={[
              { value: "all", label: "Family: All" },
              { value: "SWE", label: "Family: SWE" },
              { value: "AI", label: "Family: AI" },
              { value: "Other", label: "Family: Other" },
            ]}
            onChange={setFamilyFilter}
          />

          <SelectMenu
            ariaLabel="Filter by eligibility"
            size="sm"
            tone="soft"
            value={eligFilter}
            options={[
              { value: "all", label: "Eligibility: All" },
              { value: "clear", label: "clear" },
              { value: "needs-checking", label: "needs-checking" },
              { value: "mismatch", label: "mismatch" },
            ]}
            onChange={setEligFilter}
          />

          <SelectMenu
            ariaLabel="Sort listings"
            size="sm"
            tone="soft"
            value={sortBy}
            options={[
              { value: "score", label: "Sort: Score ↓" },
              { value: "recency", label: "Sort: Newest posted ↓" },
              { value: "deadline", label: "Sort: Deadline" },
              { value: "recent", label: "Sort: Recently added" },
            ]}
            onChange={(v) => setSortBy(v as "score" | "recency" | "deadline" | "recent")}
          />

          <div className="inline-flex rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("grouped")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs transition-colors ${
                viewMode === "grouped"
                  ? "bg-[var(--color-paper)] text-[var(--color-ink)] font-medium shadow-xs"
                  : "text-[var(--color-muted)] hover:text-[var(--color-ink)]"
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              By company
            </button>
            <button
              type="button"
              onClick={() => setViewMode("individual")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs transition-colors ${
                viewMode === "individual"
                  ? "bg-[var(--color-paper)] text-[var(--color-ink)] font-medium shadow-xs"
                  : "text-[var(--color-muted)] hover:text-[var(--color-ink)]"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Individual
            </button>
          </div>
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
      ) : viewMode === "grouped" ? (
        <div className="space-y-4">
          {companyGroups.map((group) => (
            <CompanyGroupCard
              key={group.company.toLowerCase()}
              company={group.company}
              jobs={group.jobs}
              isPreferred={preferredSet.has(group.company.toLowerCase())}
            />
          ))}
        </div>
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

function CompanyGroupCard({
  company,
  jobs,
  isPreferred,
}: {
  company: string;
  jobs: JobListItem[];
  isPreferred: boolean;
}) {
  const [expanded, setExpanded] = useState(jobs.length <= 2);
  const topScore = Math.max(...jobs.map((j) => j.score ?? -1));
  const preview = expanded ? jobs : jobs.slice(0, 2);

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <ScoreBadge score={topScore >= 0 ? topScore : null} />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-serif text-xl text-[var(--color-ink)] truncate">
                {company}
              </h2>
              {isPreferred && <Pill tone="accent">Preferred</Pill>}
              <Pill tone="neutral" mono>
                {jobs.length} role{jobs.length === 1 ? "" : "s"}
              </Pill>
            </div>
            <p className="text-xs text-[var(--color-muted)] mt-0.5 truncate">
              {[...new Set(jobs.map((j) => j.location).filter(Boolean))].slice(0, 3).join(" · ") ||
                "Location varies"}
            </p>
          </div>
        </div>

        {jobs.length > 2 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded((e) => !e)}
          >
            {expanded ? (
              <>
                <ChevronUp className="w-4 h-4" /> Collapse
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" /> Show all {jobs.length}
              </>
            )}
          </Button>
        )}
      </div>

      <ul className="space-y-2.5">
        {preview.map((job) => (
          <li key={job.id}>
            <JobCard job={job} />
          </li>
        ))}
      </ul>
    </Card>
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
