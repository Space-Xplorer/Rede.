/**
 * Habits — Weekly 7-day grid (Done / Missed / Paused / Open) with streak display.
 * If a week contains a Paused day, streak is shown as "Withheld" (per SRS/README).
 */
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { habitsApi, type HabitStatus } from "@/lib/api";
import { Button, Card, EmptyState, PageHeader, Pill } from "@/components/ui";

const NEXT_STATUS: Record<HabitStatus, HabitStatus> = {
  open: "done",
  done: "missed",
  missed: "paused",
  paused: "open",
};

const CELL_STYLE: Record<HabitStatus, string> = {
  done: "bg-[var(--color-green)] text-white border-[var(--color-green)]",
  missed: "bg-[var(--color-amber-soft)] text-[var(--color-amber)] border-[var(--color-amber)]/30",
  paused: "bg-[var(--color-gray-soft)] text-[var(--color-muted)] border-[var(--color-line)]",
  open: "bg-[var(--color-paper)] text-[var(--color-muted)] border-[var(--color-line)]",
};

const CELL_SYMBOL: Record<HabitStatus, string> = {
  done: "✓",
  missed: "×",
  paused: "⏸",
  open: "·",
};

export default function HabitsPage() {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");

  const { data: habits = [], isLoading } = useQuery({
    queryKey: ["habits"],
    queryFn: () => habitsApi.list(),
  });

  const createHabit = useMutation({
    mutationFn: (t: string) => habitsApi.create(t),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["habits"] });
      setTitle("");
    },
  });

  const toggleDay = useMutation({
    mutationFn: ({ id, date, status }: { id: number; date: string; status: HabitStatus }) =>
      habitsApi.log(id, date, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["habits"] });
    },
  });

  const deleteHabit = useMutation({
    mutationFn: (id: number) => habitsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["habits"] });
    },
  });

  const dates = habits[0] ? Object.keys(habits[0].days) : [];

  return (
    <div>
      <PageHeader
        eyebrow="Daily Consistency"
        title="Habits"
        subtitle="Click any day cell to cycle Open → Done → Missed → Paused. A paused week withholds streak."
      />

      <Card className="p-4 mb-5">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="New habit (e.g. Solve 2 DSA problems, Apply to 1 role)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) =>
              e.key === "Enter" && title.trim() && createHabit.mutate(title.trim())
            }
            className="flex-1 rounded-lg border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-ink)]"
          />
          <Button
            variant="primary"
            disabled={!title.trim() || createHabit.isPending}
            onClick={() => createHabit.mutate(title.trim())}
          >
            <Plus className="w-4 h-4" /> Add habit
          </Button>
        </div>
      </Card>

      {isLoading ? (
        <p className="text-sm text-[var(--color-muted)] py-8">Loading habits…</p>
      ) : habits.length === 0 ? (
        <EmptyState
          title="No habits yet"
          description="Add a daily habit above to start tracking your 7-day consistency grid."
        />
      ) : (
        <Card className="p-4 sm:p-5 overflow-x-auto">
          <table className="w-full text-sm border-collapse min-w-[560px]">
            <thead>
              <tr className="border-b border-[var(--color-line)] text-left text-[11px] uppercase tracking-wider text-[var(--color-muted)]">
                <th className="py-2 pr-4 font-semibold">Habit</th>
                {dates.map((d) => (
                  <th key={d} className="py-2 px-1.5 text-center font-mono">
                    {d.slice(5)}
                  </th>
                ))}
                <th className="py-2 pl-4 text-right font-semibold">Streak</th>
                <th className="py-2 pl-2 w-8" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)]/60">
              {habits.map((h) => (
                <tr key={h.id}>
                  <td className="py-3 pr-4 font-medium text-[var(--color-ink)]">{h.title}</td>
                  {dates.map((d) => {
                    const st = (h.days[d] ?? "open") as HabitStatus;
                    return (
                      <td key={d} className="py-2 px-1.5 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            toggleDay.mutate({
                              id: h.id,
                              date: d,
                              status: NEXT_STATUS[st],
                            })
                          }
                          title={`${d}: ${st} (click to cycle)`}
                          className={`w-8 h-8 rounded-lg border text-xs font-mono transition-colors ${CELL_STYLE[st]}`}
                        >
                          {CELL_SYMBOL[st]}
                        </button>
                      </td>
                    );
                  })}
                  <td className="py-3 pl-4 text-right">
                    {h.streak_withheld ? (
                      <Pill tone="neutral">Withheld</Pill>
                    ) : (
                      <Pill tone="accent" mono>
                        {h.streak ?? 0}d
                      </Pill>
                    )}
                  </td>
                  <td className="py-3 pl-2 text-right">
                    <button
                      type="button"
                      onClick={() => deleteHabit.mutate(h.id)}
                      className="text-[var(--color-muted)] hover:text-[var(--color-ink)] p-1"
                      aria-label={`Delete ${h.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
