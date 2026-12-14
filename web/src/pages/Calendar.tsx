/**
 * Calendar — Month grid & upcoming schedule combining task scheduled_for dates
 * and application follow_up_date reminders. Local-first, zero external OAuth.
 */
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { applicationsApi, jobsApi, tasksApi } from "@/lib/api";
import { Button, Card, EmptyState, PageHeader, Pill, SectionCard } from "@/components/ui";

interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  kind: "task" | "follow-up";
  title: string;
  href: string;
  done?: boolean;
}

export default function CalendarPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth()); // 0-indexed

  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks"],
    queryFn: () => tasksApi.list(),
  });
  const { data: applications = [] } = useQuery({
    queryKey: ["applications"],
    queryFn: () => applicationsApi.list(),
  });
  const { data: jobs = [] } = useQuery({
    queryKey: ["jobs"],
    queryFn: () => jobsApi.list(),
  });

  const jobMap = useMemo(() => Object.fromEntries(jobs.map((j) => [j.id, j])), [jobs]);

  const events = useMemo(() => {
    const out: CalendarEvent[] = [];
    for (const t of tasks) {
      if (t.scheduled_for) {
        out.push({
          id: `task-${t.id}`,
          date: t.scheduled_for,
          kind: "task",
          title: t.title,
          href: "/tasks",
          done: t.column === "done",
        });
      }
    }
    for (const a of applications) {
      if (a.follow_up_date) {
        const j = jobMap[a.job_id];
        out.push({
          id: `app-${a.id}`,
          date: a.follow_up_date,
          kind: "follow-up",
          title: j ? `${j.company} · ${j.title}` : `Application #${a.job_id}`,
          href: `/opportunities/${a.job_id}`,
        });
      }
    }
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }, [tasks, applications, jobMap]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of events) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [events]);

  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = new Date(year, month, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;

  function prevMonth() {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  }

  const upcoming = events.filter((e) => e.date >= todayIso && !e.done).slice(0, 10);

  return (
    <div>
      <PageHeader
        eyebrow="Schedule"
        title="Calendar"
        subtitle="Task scheduled dates and application follow-up reminders from your local workspace."
        actions={
          <div className="flex items-center gap-1.5">
            <Button variant="secondary" size="sm" onClick={prevMonth} aria-label="Previous month">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setYear(now.getFullYear());
                setMonth(now.getMonth());
              }}
            >
              Today
            </Button>
            <Button variant="secondary" size="sm" onClick={nextMonth} aria-label="Next month">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1.7fr_1fr] gap-5 items-start">
        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-serif text-xl text-[var(--color-ink)]">{monthLabel}</h2>
            <span className="font-mono text-xs text-[var(--color-muted)]">
              {events.length} dated item{events.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--color-muted)] mb-1">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
              <div key={`pad-${idx}`} className="min-h-20 rounded-lg bg-[var(--color-bg)]/40" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              const dayEvents = eventsByDate.get(iso) ?? [];
              const isToday = iso === todayIso;
              return (
                <div
                  key={iso}
                  className={`min-h-20 rounded-lg border p-1.5 text-left ${
                    isToday
                      ? "border-[var(--color-green)] bg-[var(--color-green-soft)]/40"
                      : "border-[var(--color-line)]/70 bg-[var(--color-paper)]"
                  }`}
                >
                  <div className="text-[11px] font-mono text-[var(--color-muted)] mb-1">{day}</div>
                  <div className="space-y-1">
                    {dayEvents.slice(0, 2).map((ev) => (
                      <Link
                        key={ev.id}
                        to={ev.href}
                        className={`block truncate rounded px-1 py-0.5 text-[10px] no-underline ${
                          ev.kind === "follow-up"
                            ? "bg-[var(--color-amber-soft)] text-[var(--color-amber)]"
                            : "bg-[var(--color-green-soft)] text-[var(--color-green)]"
                        } ${ev.done ? "line-through opacity-60" : ""}`}
                      >
                        {ev.title}
                      </Link>
                    ))}
                    {dayEvents.length > 2 && (
                      <span className="block text-[10px] text-[var(--color-muted)]">
                        +{dayEvents.length - 2} more
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <SectionCard eyebrow="Agenda" title="Upcoming reminders">
          {upcoming.length === 0 ? (
            <EmptyState
              title="Clear schedule ahead"
              description="Add scheduled dates on Tasks or follow-up dates on tracked Applications."
            />
          ) : (
            <ul className="space-y-2.5">
              {upcoming.map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-center justify-between gap-2 border-b border-[var(--color-line)]/60 pb-2 last:border-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <Link
                      to={ev.href}
                      className="text-sm font-medium text-[var(--color-ink)] hover:underline truncate block"
                    >
                      {ev.title}
                    </Link>
                    <span className="font-mono text-[11px] text-[var(--color-muted)]">{ev.date}</span>
                  </div>
                  <Pill tone={ev.kind === "follow-up" ? "amber" : "accent"}>
                    {ev.kind === "follow-up" ? "Follow-up" : "Task"}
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
