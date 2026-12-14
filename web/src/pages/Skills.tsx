/**
 * Skills — Evidence inventory from profile.yaml + upskilling tasks linked by goal_id.
 */
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { profileApi, tasksApi } from "@/lib/api";
import { Button, EvidencePill, PageHeader, Pill, SectionCard } from "@/components/ui";

export default function SkillsPage() {
  const qc = useQueryClient();
  const [goalSkill, setGoalSkill] = useState("");
  const [createdMsg, setCreatedMsg] = useState<string | null>(null);

  const { data: profileData } = useQuery({
    queryKey: ["profile"],
    queryFn: () => profileApi.get(),
  });
  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks"],
    queryFn: () => tasksApi.list({ category: "Learning" }),
  });

  const addStudyTask = useMutation({
    mutationFn: (skill: string) =>
      tasksApi.create({
        title: `Practice & build evidence for ${skill}`,
        category: "Learning",
        today: false,
        goal_id: `skill:${skill.toLowerCase()}`,
      }),
    onSuccess: (_res, skill) => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      setCreatedMsg(`Added Learning task for "${skill}" to your Tasks board.`);
      setGoalSkill("");
    },
  });

  const skills = profileData?.profile.skills ?? [];
  const prioritySkills = new Set(
    (profileData?.profile.scoring.priority_skills ?? []).map((s) => s.toLowerCase())
  );

  return (
    <div>
      <PageHeader
        eyebrow="Growth & Evidence"
        title="Skills"
        subtitle="Your recorded skill evidence from profile.yaml and linked Learning tasks."
      />

      {createdMsg && (
        <div className="mb-4 rounded-xl bg-[var(--color-green-soft)] text-[var(--color-green)] px-4 py-2.5 text-xs font-medium">
          {createdMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-5 items-start">
        <SectionCard
          eyebrow="profile.yaml"
          title={`Skill inventory (${skills.length})`}
          action={
            <Link to="/profile" className="text-xs font-medium text-[var(--color-green)] hover:underline">
              Edit in Profile →
            </Link>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {skills.map((sk) => (
              <div
                key={sk.name}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium text-[var(--color-ink)] truncate">
                      {sk.name}
                    </span>
                    {prioritySkills.has(sk.name.toLowerCase()) && (
                      <Pill tone="accent">Priority</Pill>
                    )}
                  </div>
                </div>
                <EvidencePill mark={sk.evidence} />
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard eyebrow="Upskilling" title="Learning tasks">
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              placeholder="Skill to practice (e.g. Kubernetes)"
              value={goalSkill}
              onChange={(e) => setGoalSkill(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && goalSkill.trim() && addStudyTask.mutate(goalSkill.trim())
              }
              className="flex-1 rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-1.5 text-sm text-[var(--color-ink)]"
            />
            <Button
              variant="primary"
              size="sm"
              disabled={!goalSkill.trim() || addStudyTask.isPending}
              onClick={() => addStudyTask.mutate(goalSkill.trim())}
            >
              <Plus className="w-4 h-4" /> Add
            </Button>
          </div>

          {tasks.length === 0 ? (
            <p className="text-xs text-[var(--color-muted)]">
              No Learning tasks yet. Add a skill above to create a linked study card on Tasks.
            </p>
          ) : (
            <ul className="space-y-2">
              {tasks.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-2 border-b border-[var(--color-line)]/60 pb-2 last:border-0"
                >
                  <Link to="/tasks" className="text-sm text-[var(--color-ink)] hover:underline truncate">
                    {t.title}
                  </Link>
                  <Pill tone={t.column === "done" ? "accent" : "neutral"} mono>
                    {t.column}
                  </Pill>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
