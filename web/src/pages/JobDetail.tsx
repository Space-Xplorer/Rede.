/**
 * Job detail — Explainable Match Panel, Skill Gaps table, Pipeline Controls,
 * Edit/Delete actions, and Untrusted Full JD Viewer.
 */
import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { ExternalLink, ShieldAlert } from "lucide-react";
import {
  jobsApi,
  applicationsApi,
  type ApplicationUpdate,
  type Job,
  type JobCreate,
} from "@/lib/api";
import {
  Button,
  Card,
  EvidencePill,
  ScoreBadge,
  SectionCard,
  StarRating,
} from "@/components/ui";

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

  const { data: application, isLoading: appLoading } = useQuery({
    queryKey: ["applications", "job", jobId],
    queryFn: () => applicationsApi.getByJob(jobId).catch(() => null),
    enabled: !!jobId,
    staleTime: 0,
  });

  const trackJob = useMutation({
    mutationFn: () => applicationsApi.upsert({ job_id: jobId, status: "saved" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["applications", "job", jobId] });
      qc.invalidateQueries({ queryKey: ["applications"] });
    },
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["applications", "job", jobId] });
      qc.invalidateQueries({ queryKey: ["applications"] });
    },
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

  if (jobLoading) {
    return <p className="text-sm text-[var(--color-muted)] py-8">Loading…</p>;
  }

  if (!job) {
    return (
      <div className="py-8">
        <p className="text-sm text-[var(--color-muted)]">Job not found.</p>
        <Link to="/opportunities" className="text-sm text-[var(--color-green)]">
          ← Opportunities
        </Link>
      </div>
    );
  }

  const safeUrl =
    job.source_url && /^https?:\/\//i.test(job.source_url) ? job.source_url : null;

  const eyebrowParts = [
    job.company,
    job.location,
    job.season,
    job.stipend,
  ]
    .filter(Boolean)
    .join(" · ")
    .toUpperCase();

  return (
    <div>
      {/* Top breadcrumb + Edit/Delete */}
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <Link
          to="/opportunities"
          className="text-xs font-medium text-[var(--color-green)] no-underline hover:underline"
        >
          ← Back to Opportunities
        </Link>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => setEditing((e) => !e)}>
            {editing ? "Cancel" : "Edit"}
          </Button>
          {!confirmDelete ? (
            <Button size="sm" variant="destructive" onClick={() => setConfirmDelete(true)}>
              Delete
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <span className="text-xs text-[var(--color-muted)]">Delete?</span>
              <Button size="sm" variant="destructive" onClick={() => deleteJob.mutate()}>
                Yes, delete
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Button>
            </span>
          )}
        </div>
      </div>

      {/* Header */}
      <header className="mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-muted)] mb-1">
          {eyebrowParts}
        </p>
        <h1 className="font-serif text-[32px] leading-10 tracking-[-0.02em] text-[var(--color-ink)]">
          {job.title}
        </h1>
        {safeUrl && (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 mt-1.5 font-mono text-xs text-[var(--color-green)] hover:underline break-all"
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            {safeUrl}
            <span className="text-[var(--color-muted)]">(manual link · never auto-fetched)</span>
          </a>
        )}
      </header>

      {/* Collapsible Edit Form */}
      <AnimatePresence>
        {editing && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden mb-5"
          >
            <EditForm
              job={job}
              onSave={(data) => updateJob.mutate(data)}
              saving={updateJob.isPending}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2-Column Editorial Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.65fr_1fr] gap-5 items-start">
        {/* Main Column */}
        <div className="space-y-5">
          {/* Explainable Match Panel */}
          <Card className="p-5 sm:p-6">
            <div className="flex items-start gap-4 mb-5">
              <ScoreBadge score={job.score} size="lg" />
              <div className="min-w-0 flex-1">
                <h2 className="font-serif text-[22px] leading-7 text-[var(--color-ink)]">
                  Why this fits you
                </h2>
                <p className="text-sm text-[var(--color-muted)] mt-1 leading-relaxed">
                  {job.card_reason ??
                    "Score and written breakdown appear once the listing is evaluated against your profile.yaml."}
                </p>
              </div>
            </div>

            {job.breakdown.length > 0 && (
              <div className="border-t border-[var(--color-line)] pt-3 divide-y divide-[var(--color-line)]/70">
                {job.breakdown.map((row, i) => (
                  <div
                    key={i}
                    className="py-3 grid grid-cols-1 sm:grid-cols-[150px_1fr_auto] gap-2 sm:gap-4 items-center"
                  >
                    <p className="text-sm font-medium text-[var(--color-ink)]">
                      {row.label}
                    </p>
                    <p className="text-[13px] text-[var(--color-muted)]">{row.text}</p>
                    <div className="justify-self-start sm:justify-self-end">
                      <EvidencePill mark={row.mark} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Skill Gaps Table */}
          {job.gaps.length > 0 && (
            <SectionCard title="Skill gaps">
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--color-line)]">
                      {["Skill", "Ask", "Reading", "Detail"].map((h) => (
                        <th
                          key={h}
                          className="text-left py-2 pr-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-muted)]"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-line)]/70">
                    {job.gaps.map((g, i) => (
                      <tr key={i}>
                        <td className="py-2.5 pr-3 font-medium text-[var(--color-ink)]">
                          {g.skill}
                        </td>
                        <td className="py-2.5 pr-3 text-[var(--color-muted)]">{g.ask}</td>
                        <td className="py-2.5 pr-3">
                          <EvidencePill mark={g.reading} />
                        </td>
                        <td className="py-2.5 text-[var(--color-muted)]">{g.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>
          )}

          {/* Untrusted Full JD Viewer */}
          {job.jd_text && (
            <SectionCard
              title="Full job description"
              action={
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--color-amber)]">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Untrusted reference text · never auto-fetched
                </span>
              }
            >
              <div className="rounded-lg bg-[var(--color-gray-soft)] border border-[var(--color-line)] p-4 max-h-96 overflow-y-auto">
                <p className="text-sm text-[var(--color-ink)] whitespace-pre-wrap leading-relaxed">
                  {job.jd_text}
                </p>
              </div>
            </SectionCard>
          )}
        </div>

        {/* Sidebar: Key Facts + Pipeline Controls */}
        <aside className="space-y-5">
          <Card className="p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-muted)] mb-3">
              Listing facts
            </p>
            <dl className="space-y-2 text-sm">
              <FactRow label="Deadline" value={job.deadline_note ?? job.deadline ?? "Not stated"} />
              <FactRow label="Stipend" value={job.stipend ?? "Not stated"} />
              <FactRow label="Family" value={job.family} />
              <FactRow label="Level" value={job.level_label ?? job.level} />
              {job.applicant_metric_text && (
                <FactRow label="Applicants" value={job.applicant_metric_text} />
              )}
            </dl>
          </Card>

          <SectionCard eyebrow="Pipeline controls" title="Application & notes">
            {appLoading ? (
              <p className="text-xs text-[var(--color-muted)]">Loading…</p>
            ) : application ? (
              <PipelineControls
                application={application}
                saving={updateApp.isPending}
                onUpdate={(data) => updateApp.mutate(data)}
                onRemove={() => removeTracking.mutate()}
              />
            ) : (
              <div>
                <Button
                  variant="primary"
                  className="w-full"
                  disabled={trackJob.isPending}
                  onClick={() => trackJob.mutate()}
                >
                  {trackJob.isPending ? "Saving…" : "Track this listing"}
                </Button>
                <p className="text-xs text-[var(--color-muted)] mt-2.5">
                  Creates a Saved entry locally. Nothing is ever sent to an employer.
                </p>
              </div>
            )}
          </SectionCard>
        </aside>
      </div>
    </div>
  );
}

function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 py-1 border-b border-[var(--color-line)]/50 last:border-0">
      <dt className="text-xs text-[var(--color-muted)]">{label}</dt>
      <dd className="text-xs font-medium text-[var(--color-ink)] text-right">{value}</dd>
    </div>
  );
}

function PipelineControls({
  application,
  saving,
  onUpdate,
  onRemove,
}: {
  application: {
    id: number;
    status: string;
    follow_up_date: string | null;
    note: string | null;
    rating_stars: number | null;
    rating_reason: string | null;
  };
  saving: boolean;
  onUpdate: (data: ApplicationUpdate) => void;
  onRemove: () => void;
}) {
  const [note, setNote] = useState(application.note ?? "");
  const [followUp, setFollowUp] = useState(application.follow_up_date ?? "");
  const [ratingReason, setRatingReason] = useState(application.rating_reason ?? "");

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-muted)] mb-1">
          Stage
        </label>
        <select
          className="w-full bg-[var(--color-paper)] border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm"
          value={application.status}
          onChange={(e) => onUpdate({ status: e.target.value })}
        >
          {STAGES.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-muted)] mb-1">
          Follow-up date
        </label>
        <input
          type="date"
          className="w-full bg-[var(--color-paper)] border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm"
          value={followUp}
          onChange={(e) => setFollowUp(e.target.value)}
        />
      </div>

      <div>
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-muted)] mb-1">
          Note
        </label>
        <textarea
          className="w-full min-h-20 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm resize-y"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Interview prep, referral contact, cover note…"
        />
      </div>

      <div>
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-muted)] mb-1">
          Personal rating
        </label>
        <StarRating
          value={application.rating_stars}
          onChange={(stars) => onUpdate({ rating_stars: stars })}
        />
        <input
          type="text"
          className="w-full mt-2 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-lg px-3 py-1.5 text-xs"
          value={ratingReason}
          onChange={(e) => setRatingReason(e.target.value)}
          placeholder="Why this rating? (stored locally)"
        />
      </div>

      <div className="flex items-center justify-between gap-2 pt-2">
        <Button
          variant="primary"
          size="sm"
          disabled={saving}
          onClick={() =>
            onUpdate({
              follow_up_date: followUp || undefined,
              note: note || undefined,
              rating_reason: ratingReason || undefined,
            })
          }
        >
          {saving ? "Saving…" : "Save pipeline update"}
        </Button>
        <Button variant="ghost" size="sm" onClick={onRemove}>
          Untrack
        </Button>
      </div>
    </div>
  );
}

function EditForm({
  job,
  onSave,
  saving,
}: {
  job: Job;
  onSave: (data: Partial<JobCreate>) => void;
  saving: boolean;
}) {
  const [company, setCompany] = useState(job.company);
  const [title, setTitle] = useState(job.title);
  const [location, setLocation] = useState(job.location ?? "");
  const [deadline, setDeadline] = useState(job.deadline ?? "");
  const [stipend, setStipend] = useState(job.stipend ?? "");
  const [sourceUrl, setSourceUrl] = useState(job.source_url ?? "");

  return (
    <Card className="p-5 space-y-3">
      <h3 className="font-serif text-lg text-[var(--color-ink)]">Edit listing</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <EditField label="Company" value={company} onChange={setCompany} />
        <EditField label="Title" value={title} onChange={setTitle} />
        <EditField label="Location" value={location} onChange={setLocation} />
        <EditField label="Deadline" value={deadline} onChange={setDeadline} type="date" />
        <EditField label="Stipend" value={stipend} onChange={setStipend} />
        <EditField label="Source URL" value={sourceUrl} onChange={setSourceUrl} />
      </div>
      <div className="flex justify-end">
        <Button
          variant="primary"
          size="sm"
          disabled={saving}
          onClick={() =>
            onSave({
              company,
              title,
              location: location || undefined,
              deadline: deadline || undefined,
              stipend: stipend || undefined,
              source_url: sourceUrl || undefined,
            })
          }
        >
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </Card>
  );
}

function EditField({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <div>
      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-muted)] mb-1">
        {label}
      </label>
      <input
        type={type}
        className="w-full bg-[var(--color-paper)] border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
