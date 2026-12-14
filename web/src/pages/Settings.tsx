/**
 * Settings — Watchlist (sources.yaml), LLM/Source status, JSON export, and data cleanup.
 */
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Download, Trash2 } from "lucide-react";
import { settingsApi, type SourcesConfig } from "@/lib/api";
import { Button, PageHeader, Pill, SectionCard } from "@/components/ui";

export default function SettingsPage() {
  const qc = useQueryClient();
  const { data: status } = useQuery({
    queryKey: ["settings", "status"],
    queryFn: () => settingsApi.status(),
  });
  const { data: sources } = useQuery({
    queryKey: ["settings", "sources"],
    queryFn: () => settingsApi.getSources(),
  });

  const [draft, setDraft] = useState<SourcesConfig | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (sources) setDraft(sources);
  }, [sources]);

  const saveSources = useMutation({
    mutationFn: (cfg: SourcesConfig) => settingsApi.updateSources(cfg),
    onSuccess: (res) => {
      qc.setQueryData(["settings", "sources"], res);
      setNotice("Saved sources.yaml watchlist.");
    },
  });

  const clearUntracked = useMutation({
    mutationFn: () => settingsApi.clearUntracked(),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["jobs"] });
      qc.invalidateQueries({ queryKey: ["settings", "status"] });
      setNotice(`Cleared ${res.deleted} untracked fetched listing(s). Saved & pasted jobs preserved.`);
    },
  });

  async function handleExport() {
    const payload = await settingsApi.exportJson();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rede-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Workspace Control"
        title="Settings"
        subtitle="Manage your ATS watchlist (sources.yaml), inspect integrations, and export your local data."
      />

      {notice && (
        <div className="mb-4 rounded-xl bg-[var(--color-green-soft)] text-[var(--color-green)] px-4 py-2.5 text-xs font-medium">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard eyebrow="Integrations" title="System status">
          {status ? (
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between py-1 border-b border-[var(--color-line)]/50">
                <span className="text-[var(--color-muted)]">Groq LLM</span>
                <Pill tone={status.groq_configured ? "accent" : "amber"}>
                  {status.groq_configured ? `Active · ${status.groq_primary_model}` : "API key not set"}
                </Pill>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--color-line)]/50">
                <span className="text-[var(--color-muted)]">ATS Feeds (Greenhouse/Lever/Ashby/Remotive)</span>
                <Pill tone="accent">Active · Zero-key</Pill>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--color-line)]/50">
                <span className="text-[var(--color-muted)]">MCP Server (/mcp)</span>
                <Pill tone={status.mcp_enabled ? "accent" : "neutral"}>
                  {status.mcp_enabled ? "Enabled" : "Disabled"}
                </Pill>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-[var(--color-muted)]">Local SQLite records</span>
                <span className="font-mono text-xs text-[var(--color-ink)]">
                  {status.jobs_count} jobs · {status.applications_count} apps · {status.tasks_count} tasks
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[var(--color-muted)]">Loading status…</p>
          )}
        </SectionCard>

        <SectionCard eyebrow="OD-11 · Data Control" title="Backup & cleanup">
          <div className="space-y-3">
            <p className="text-xs text-[var(--color-muted)]">
              Export your entire local workspace (jobs, applications, notes, ratings, tasks) as portable JSON, or prune untracked discovery listings.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={handleExport}>
                <Download className="w-4 h-4" /> Export JSON backup
              </Button>
              <Button
                variant="secondary"
                disabled={clearUntracked.isPending}
                onClick={() => clearUntracked.mutate()}
              >
                <Trash2 className="w-4 h-4" />
                {clearUntracked.isPending ? "Clearing…" : "Clear untracked jobs"}
              </Button>
            </div>
          </div>
        </SectionCard>

        {draft && (
          <SectionCard
            eyebrow="sources.yaml"
            title="Fetch limits & keyword filters"
            className="lg:col-span-2"
            action={
              <Button
                variant="primary"
                size="sm"
                disabled={saveSources.isPending}
                onClick={() => saveSources.mutate(draft)}
              >
                {saveSources.isPending ? "Saving…" : "Save watchlist"}
              </Button>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <label className="block">
                <span className="text-xs text-[var(--color-muted)]">Max jobs per company</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={draft.max_jobs_per_board}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      max_jobs_per_board: Math.max(1, Number(e.target.value) || 15),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-ink)]"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[var(--color-muted)]">Max total per refresh</span>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={draft.max_total_per_refresh}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      max_total_per_refresh: Math.max(1, Number(e.target.value) || 60),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-ink)]"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs text-[var(--color-muted)]">
                  Title keywords (comma-separated)
                </span>
                <input
                  type="text"
                  value={draft.title_keywords.join(", ")}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      title_keywords: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-ink)]"
                />
              </label>
            </div>
          </SectionCard>
        )}
      </div>
    </div>
  );
}
