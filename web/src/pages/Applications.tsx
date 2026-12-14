/**
 * Applications — 5-column Drag-and-Drop pipeline (Saved / Applied / Interview / Offer / Rejected).
 */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import { GripVertical } from "lucide-react";
import {
  applicationsApi,
  jobsApi,
  type Application,
  type ApplicationUpdate,
  type JobListItem,
} from "@/lib/api";
import {
  DragOverlayCard,
  EmptyState,
  KANBAN_DROP_ANIMATION,
  KanbanColumn,
  PageHeader,
  Pill,
  ScoreBadge,
  SelectMenu,
  SortableKanbanCard,
} from "@/components/ui";

const STAGES = [
  { key: "saved", label: "Saved" },
  { key: "applied", label: "Applied" },
  { key: "interview", label: "Interview" },
  { key: "offer", label: "Offer" },
  { key: "rejected", label: "Rejected" },
] as const;

const STAGE_OPTIONS = STAGES.map((s) => ({ value: s.key, label: s.label }));

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatShortDate(iso: string, today: string): string {
  if (iso === today) return "Today";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { day: "numeric", month: "short" });
}

export default function ApplicationsPage() {
  const qc = useQueryClient();
  const today = todayISO();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [lastDroppedId, setLastDroppedId] = useState<number | null>(null);

  useEffect(() => {
    if (lastDroppedId === null) return;
    const t = setTimeout(() => setLastDroppedId(null), 450);
    return () => clearTimeout(t);
  }, [lastDroppedId]);

  const { data: applications = [] } = useQuery({
    queryKey: ["applications"],
    queryFn: () => applicationsApi.list(),
    staleTime: 0,
  });

  const { data: jobs = [] } = useQuery({
    queryKey: ["jobs"],
    queryFn: () => jobsApi.list(),
  });

  const jobMap = Object.fromEntries(jobs.map((j) => [j.id, j]));

  const updateApp = useMutation({
    mutationFn: ({ id, data }: { id: number; data: ApplicationUpdate }) =>
      applicationsApi.update(id, data),
    onMutate: async ({ id, data }) => {
      await qc.cancelQueries({ queryKey: ["applications"] });
      const previous = qc.getQueryData<Application[]>(["applications"]);
      qc.setQueryData<Application[]>(["applications"], (old = []) =>
        old.map((a) => (a.id === id ? { ...a, ...data } : a))
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(["applications"], ctx.previous);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["applications"] });
    },
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const activeApp = activeId
    ? applications.find((a) => a.id === activeId) ?? null
    : null;
  const activeJob = activeApp ? jobMap[activeApp.job_id] : undefined;

  function handleDragStart(event: DragStartEvent) {
    setActiveId(Number(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const appId = Number(active.id);
    const overId = String(over.id);
    const app = applications.find((a) => a.id === appId);
    if (!app) return;

    const targetStage = STAGES.find((s) => s.key === overId);
    if (targetStage) {
      setLastDroppedId(appId);
      if (app.status !== targetStage.key) {
        updateApp.mutate({ id: appId, data: { status: targetStage.key } });
      }
      return;
    }

    const overApp = applications.find((a) => a.id === Number(overId));
    if (overApp) {
      setLastDroppedId(appId);
      if (app.status !== overApp.status) {
        updateApp.mutate({ id: appId, data: { status: overApp.status } });
      }
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Applications pipeline"
        title="One step at a time."
        subtitle={`${applications.length} tracked application${applications.length === 1 ? "" : "s"} across 5 stages. Drag cards between stages or use the quick menu.`}
      />

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5 items-start">
          {STAGES.map(({ key, label }) => {
            const cards = applications.filter((a) => a.status === key);
            return (
              <KanbanColumn
                key={key}
                columnKey={key}
                label={label}
                count={cards.length}
                itemIds={cards.map((c) => c.id)}
                isDraggingAny={activeId !== null}
              >
                {cards.length === 0 ? (
                  <EmptyState title="Empty" />
                ) : (
                  cards.map((app) => {
                    const job = jobMap[app.job_id];
                    return (
                      <SortableKanbanCard
                        key={app.id}
                        id={app.id}
                        justDropped={lastDroppedId === app.id}
                      >
                        {({ attributes, listeners }) => (
                          <div
                            {...attributes}
                            {...listeners}
                            className="rounded-lg bg-[var(--color-paper)] border border-[var(--color-line)] p-3 shadow-[0_1px_2px_rgba(15,42,68,0.03)] hover:border-[var(--color-green)]/40 hover:shadow-[0_4px_12px_rgba(15,42,68,0.07)] cursor-grab active:cursor-grabbing group transition-shadow"
                          >
                            <ApplicationCardBody
                              app={app}
                              job={job}
                              today={today}
                              onStatusChange={(status) =>
                                updateApp.mutate({ id: app.id, data: { status } })
                              }
                            />
                          </div>
                        )}
                      </SortableKanbanCard>
                    );
                  })
                )}
              </KanbanColumn>
            );
          })}
        </div>

        <DragOverlay dropAnimation={KANBAN_DROP_ANIMATION}>
          {activeApp && (
            <DragOverlayCard>
              <div className="rounded-lg bg-[var(--color-paper)] border-2 border-[var(--color-green)] p-3 shadow-[0_16px_36px_rgba(15,42,68,0.18)]">
                <ApplicationCardBody
                  app={activeApp}
                  job={activeJob}
                  today={today}
                  onStatusChange={() => {}}
                />
              </div>
            </DragOverlayCard>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

function ApplicationCardBody({
  app,
  job,
  today,
  onStatusChange,
}: {
  app: Application;
  job?: JobListItem;
  today: string;
  onStatusChange: (status: string) => void;
}) {
  const isDue = Boolean(app.follow_up_date && app.follow_up_date <= today);

  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0">
          <GripVertical className="w-3.5 h-3.5 text-[var(--color-muted)]/40 group-hover:text-[var(--color-muted)] shrink-0 transition-colors" />
          {job ? (
            <Link
              to={`/opportunities/${job.id}`}
              className="text-xs font-medium text-[var(--color-muted)] no-underline hover:text-[var(--color-green)] truncate"
            >
              {job.company}
            </Link>
          ) : (
            <span className="text-xs font-medium text-[var(--color-muted)]">
              Job #{app.job_id}
            </span>
          )}
        </div>
        {job && <ScoreBadge score={job.score} size="sm" />}
      </div>

      {job && (
        <Link
          to={`/opportunities/${job.id}`}
          className="block text-sm font-semibold text-[var(--color-ink)] mt-1 no-underline hover:text-[var(--color-green)] leading-snug"
        >
          {job.title}
        </Link>
      )}

      {app.note && (
        <p className="text-xs text-[var(--color-muted)] mt-1.5 line-clamp-2">
          {app.note}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--color-line)]/60">
        {app.follow_up_date ? (
          <span title={app.follow_up_date}>
            <Pill tone={isDue ? "amber" : "neutral"} mono>
              {formatShortDate(app.follow_up_date, today)}
            </Pill>
          </span>
        ) : (
          <span className="text-[11px] text-[var(--color-muted)]">No date</span>
        )}

        <SelectMenu
          ariaLabel={`Move ${job?.company ?? "application"} stage`}
          size="sm"
          tone="soft"
          value={app.status}
          options={STAGE_OPTIONS}
          onChange={onStatusChange}
        />
      </div>
    </>
  );
}
