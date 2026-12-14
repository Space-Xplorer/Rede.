/**
 * Profile & Resume — editable context stored in profile.yaml.
 * Feeds the deterministic BaseScorer and Groq LLM explanation layer.
 */
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import {
  profileApi,
  type EvidenceLevel,
  type ProfileConfig,
} from "@/lib/api";
import {
  Button,
  EvidencePill,
  PageHeader,
  Pill,
  SectionCard,
  SelectMenu,
} from "@/components/ui";

const EVIDENCE_OPTIONS: { value: EvidenceLevel; label: string }[] = [
  { value: "production", label: "Production" },
  { value: "project", label: "Project" },
  { value: "coursework", label: "Coursework" },
  { value: "none", label: "None" },
];

const LEVEL_OPTIONS = [
  { value: "fresher", label: "Fresher" },
  { value: "intern", label: "Intern" },
  { value: "junior", label: "Junior" },
  { value: "mid", label: "Mid" },
  { value: "senior", label: "Senior" },
];

function splitCsv(val: string): string[] {
  return val
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function ProfilePage() {
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["profile"],
    queryFn: () => profileApi.get(),
  });

  const [draft, setDraft] = useState<ProfileConfig | null>(null);
  const [newSkill, setNewSkill] = useState("");
  const [newEvidence, setNewEvidence] = useState<EvidenceLevel>("project");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (data?.profile) {
      setDraft(data.profile);
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: (p: ProfileConfig) => profileApi.update(p),
    onSuccess: (res) => {
      qc.setQueryData(["profile"], res);
      setErrorMsg(null);
      setSavedMsg("Saved to profile.yaml — scorer and LLM will use this context on next run.");
    },
    onError: () => {
      setSavedMsg(null);
      setErrorMsg("Could not save profile. Check required fields.");
    },
  });

  if (isLoading || !draft) {
    return (
      <div className="py-16 text-center text-sm text-[var(--color-muted)]">
        Loading profile context…
      </div>
    );
  }

  if (isError) {
    return (
      <div className="py-16 text-center text-sm text-[var(--color-amber)]">
        Could not load profile.yaml. Copy profile.example.yaml to profile.yaml first.
      </div>
    );
  }

  function addSkill() {
    if (!draft) return;
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    if (draft.skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      setNewSkill("");
      return;
    }
    setDraft({
      ...draft,
      skills: [...draft.skills, { name: trimmed, evidence: newEvidence }],
    });
    setNewSkill("");
  }

  function removeSkill(name: string) {
    if (!draft) return;
    setDraft({
      ...draft,
      skills: draft.skills.filter((s) => s.name !== name),
    });
  }

  return (
    <div>
      <PageHeader
        eyebrow="Matching Context"
        title="Profile & Resume"
        subtitle="Editable profile.yaml context used by the deterministic scorer and Groq LLM explainer."
        actions={
          <div className="flex items-center gap-2">
            {data?.is_example && <Pill tone="amber">Using example template</Pill>}
            <Button
              variant="primary"
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate(draft)}
            >
              {saveMutation.isPending ? "Saving…" : "Save profile"}
            </Button>
          </div>
        }
      />

      {savedMsg && (
        <div className="mb-4 rounded-lg border border-[var(--color-green)]/25 bg-[var(--color-green-soft)] px-4 py-2.5 text-sm text-[var(--color-green)]">
          {savedMsg}
        </div>
      )}
      {errorMsg && (
        <div className="mb-4 rounded-lg border border-[var(--color-amber)]/30 bg-[var(--color-amber-soft)] px-4 py-2.5 text-sm text-[var(--color-amber)]">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Identity & Education */}
        <SectionCard eyebrow="Identity" title="Candidate & Education">
          <div className="space-y-3 text-sm">
            <label className="block">
              <span className="text-xs text-[var(--color-muted)]">Full Name</span>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-ink)]"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[var(--color-muted)]">Degree</span>
              <input
                type="text"
                value={draft.education.degree}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    education: { ...draft.education, degree: e.target.value },
                  })
                }
                className="mt-1 w-full rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-ink)]"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-[var(--color-muted)]">Institution</span>
                <input
                  type="text"
                  value={draft.education.institution}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      education: { ...draft.education, institution: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-ink)]"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[var(--color-muted)]">Graduation Year</span>
                <input
                  type="number"
                  min={2020}
                  max={2035}
                  value={draft.education.graduation_year}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      education: {
                        ...draft.education,
                        graduation_year: Number(e.target.value) || 2027,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-ink)]"
                />
              </label>
            </div>
          </div>
        </SectionCard>

        {/* Target Preferences & Interests */}
        <SectionCard eyebrow="Preferences" title="Target Roles & Interests">
          <div className="space-y-3 text-sm">
            <div>
              <span className="text-xs text-[var(--color-muted)] block mb-1">Target Level</span>
              <SelectMenu
                value={draft.target.level}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    target: {
                      ...draft.target,
                      level: v as ProfileConfig["target"]["level"],
                    },
                  })
                }
                options={LEVEL_OPTIONS}
              />
            </div>
            <label className="block">
              <span className="text-xs text-[var(--color-muted)]">
                Preferred Domains / Interests (comma-separated)
              </span>
              <input
                type="text"
                value={draft.target.domains.join(", ")}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    target: { ...draft.target, domains: splitCsv(e.target.value) },
                  })
                }
                className="mt-1 w-full rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-ink)]"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[var(--color-muted)]">
                Excluded Domains (comma-separated)
              </span>
              <input
                type="text"
                value={draft.target.domains_excluded.join(", ")}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    target: {
                      ...draft.target,
                      domains_excluded: splitCsv(e.target.value),
                    },
                  })
                }
                className="mt-1 w-full rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-ink)]"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[var(--color-muted)]">
                Preferred Locations (comma-separated)
              </span>
              <input
                type="text"
                value={draft.target.locations.join(", ")}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    target: { ...draft.target, locations: splitCsv(e.target.value) },
                  })
                }
                className="mt-1 w-full rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-ink)]"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[var(--color-muted)]">
                Preferred Companies (comma-separated)
              </span>
              <input
                type="text"
                value={(draft.scoring.preferred_companies ?? []).join(", ")}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    scoring: {
                      ...draft.scoring,
                      preferred_companies: splitCsv(e.target.value),
                    },
                  })
                }
                placeholder="e.g. Razorpay, Postman, Groww"
                className="mt-1 w-full rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-ink)]"
              />
            </label>
          </div>
        </SectionCard>

        {/* Skills & Evidence */}
        <SectionCard
          eyebrow="Evidence"
          title={`Skills (${draft.skills.length})`}
          className="lg:col-span-2"
        >
          <div className="flex flex-wrap gap-2 mb-4">
            <input
              type="text"
              placeholder="Add skill (e.g. LangGraph, FastAPI)"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addSkill()}
              className="flex-1 min-w-[200px] rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-1.5 text-sm text-[var(--color-ink)]"
            />
            <SelectMenu
              value={newEvidence}
              onChange={(v) => setNewEvidence(v as EvidenceLevel)}
              options={EVIDENCE_OPTIONS}
            />
            <Button variant="secondary" onClick={addSkill}>
              <Plus className="w-4 h-4 mr-1" /> Add skill
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {draft.skills.map((skill) => (
              <div
                key={skill.name}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--color-ink)] truncate">
                    {skill.name}
                  </div>
                  <div className="mt-0.5">
                    <EvidencePill mark={skill.evidence} />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeSkill(skill.name)}
                  className="text-[var(--color-muted)] hover:text-[var(--color-ink)] p-1"
                  aria-label={`Remove ${skill.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
