/**
 * Tasks — 3-column Drag-and-Drop Kanban using shared bouncy Kanban primitives.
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
import { GripVertical, Trash2 } from "lucide-react";
import { tasksApi, type Task, type TaskCreate } from "@/lib/api";
import {
  Button,
  Card,
  DragOverlayCard,
  EmptyState,
  KANBAN_DROP_ANIMATION,
  KanbanColumn,
  PageHeader,
  Pill,
  SelectMenu,
  SortableKanbanCard,
} from "@/components/ui";

const COLUMNS = [
  { key: "todo", label: "To do" },
  { key: "doing", label: "Doing" },
  { key: "done", label: "Done" },
] as const;

const CATEGORIES = ["Applications", "Learning", "Projects", "Admin"] as const;

export default function TasksPage() {
  const qc = useQueryClient();
  const [catFilter, setCatFilter] = useState<string>("All");
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] =
    useState<(typeof CATEGORIES)[number]>("Applications");
  const [newToday, setNewToday] = useState(true);
  const [newScheduledFor, setNewScheduledFor] = useState("");
  const [addError, setAddError] = useState("");
  const [activeId, setActiveId] = useState<number | null>(null);
  const [lastDroppedId, setLastDroppedId] = useState<number | null>(null);

  useEffect(() => {
    if (lastDroppedId === null) return;
    const t = setTimeout(() => setLastDroppedId(null), 450);
    return () => clearTimeout(t);
  }, [lastDroppedId]);

  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks"],
    queryFn: () => tasksApi.list(),
    staleTime: 0,
  });

  const createTask = useMutation({
    mutationFn: (data: TaskCreate) => tasksApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["tasks", "today"] });
      setNewTitle("");
      setNewScheduledFor("");
      setAddError("");
    },
  });

  const moveTask = useMutation({
    mutationFn: ({ id, column }: { id: number; column: string }) =>
      tasksApi.update(id, { column }),
    onMutate: async ({ id, column }) => {
      await qc.cancelQueries({ queryKey: ["tasks"] });
      const previous = qc.getQueryData<Task[]>(["tasks"]);
      qc.setQueryData<Task[]>(["tasks"], (old = []) =>
        old.map((t) => (t.id === id ? { ...t, column } : t))
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(["tasks"], ctx.previous);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["tasks", "today"] });
    },
  });

  const toggleToday = useMutation({
    mutationFn: ({ id, today }: { id: number; today: boolean }) =>
      tasksApi.update(id, { today }),
    onMutate: async ({ id, today }) => {
      await qc.cancelQueries({ queryKey: ["tasks"] });
      const previous = qc.getQueryData<Task[]>(["tasks"]);
      qc.setQueryData<Task[]>(["tasks"], (old = []) =>
        old.map((t) => (t.id === id ? { ...t, today } : t))
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(["tasks"], ctx.previous);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["tasks", "today"] });
    },
  });

  const deleteTask = useMutation({
    mutationFn: (id: number) => tasksApi.delete(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ["tasks"] });
      const previous = qc.getQueryData<Task[]>(["tasks"]);
      qc.setQueryData<Task[]>(["tasks"], (old = []) =>
        old.filter((t) => t.id !== id)
      );
      return { previous };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(["tasks"], ctx.previous);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["tasks", "today"] });
    },
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const visibleTasks =
    catFilter === "All"
      ? tasks
      : tasks.filter((t) => t.category.toLowerCase() === catFilter.toLowerCase());

  const activeTask = activeId ? tasks.find((t) => t.id === activeId) ?? null : null;

  function handleDragStart(event: DragStartEvent) {
    setActiveId(Number(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const taskId = Number(active.id);
    const overId = String(over.id);
    const targetColumn = COLUMNS.find((c) => c.key === overId);

    if (targetColumn) {
      setLastDroppedId(taskId);
      const task = tasks.find((t) => t.id === taskId);
      if (task && task.column !== targetColumn.key) {
        moveTask.mutate({ id: taskId, column: targetColumn.key });
      }
      return;
    }

    const overTask = tasks.find((t) => t.id === Number(overId));
    const task = tasks.find((t) => t.id === taskId);
    if (overTask && task) {
      setLastDroppedId(taskId);
      if (task.column !== overTask.column) {
        moveTask.mutate({ id: taskId, column: overTask.column });
      }
    }
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) {
      setAddError("Title is required");
      return;
    }
    createTask.mutate({
      title: newTitle.trim(),
      category: newCategory,
      today: newToday,
      scheduled_for: newScheduledFor || undefined,
    });
  }

  return (
    <div>
      <PageHeader
        eyebrow="Tasks · Drag & Drop Kanban"
        title="Small actions, real progress."
        actions={
          <div className="flex items-center gap-1.5 flex-wrap">
            {["All", ...CATEGORIES].map((cat) => {
              const active = catFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                    active
                      ? "bg-[var(--color-green-soft)] text-[var(--color-green)]"
                      : "bg-[var(--color-gray-soft)] text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        }
      />

      {/* Add-task bar */}
      <Card className="p-3.5 mb-5">
        <form onSubmit={handleAdd} className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            className="flex-1 min-w-52 bg-[var(--color-paper)] border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)]"
            placeholder="Add a task (e.g. Follow up with Razorpay)…"
            value={newTitle}
            onChange={(e) => {
              setNewTitle(e.target.value);
              setAddError("");
            }}
          />

          <SelectMenu
            ariaLabel="Task category"
            tone="soft"
            value={newCategory}
            options={CATEGORIES.map((c) => ({ value: c, label: c }))}
            onChange={(c) => setNewCategory(c as (typeof CATEGORIES)[number])}
          />

          <input
            type="date"
            aria-label="Scheduled date"
            className="bg-[var(--color-gray-soft)] rounded-lg px-2.5 py-2 text-xs text-[var(--color-ink)]"
            value={newScheduledFor}
            onChange={(e) => setNewScheduledFor(e.target.value)}
          />

          <label className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-[var(--color-gray-soft)] text-xs font-medium text-[var(--color-ink)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={newToday}
              onChange={(e) => setNewToday(e.target.checked)}
            />
            Today
          </label>

          <Button type="submit" variant="primary" size="md" disabled={createTask.isPending}>
            {createTask.isPending ? "Adding…" : "Add task"}
          </Button>
        </form>
        {addError && <p className="text-xs text-[var(--color-amber)] mt-1.5">{addError}</p>}
      </Card>

      {/* 3-Column Board */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
          {COLUMNS.map(({ key, label }) => {
            const colTasks = visibleTasks.filter((t) => t.column === key);
            return (
              <KanbanColumn
                key={key}
                columnKey={key}
                label={label}
                count={colTasks.length}
                itemIds={colTasks.map((t) => t.id)}
                isDraggingAny={activeId !== null}
              >
                {colTasks.length === 0 ? (
                  <EmptyState title="Empty" />
                ) : (
                  colTasks.map((task) => (
                    <SortableKanbanCard
                      key={task.id}
                      id={task.id}
                      justDropped={lastDroppedId === task.id}
                    >
                      {({ attributes, listeners }) => (
                        <div
                          {...attributes}
                          {...listeners}
                          className="rounded-lg bg-[var(--color-paper)] border border-[var(--color-line)] p-3.5 shadow-[0_1px_2px_rgba(15,42,68,0.03)] hover:border-[var(--color-green)]/40 hover:shadow-[0_4px_12px_rgba(15,42,68,0.07)] cursor-grab active:cursor-grabbing group transition-shadow"
                        >
                          <TaskCardBody
                            task={task}
                            onToggleToday={(id, today) => toggleToday.mutate({ id, today })}
                            onDelete={(id) => deleteTask.mutate(id)}
                          />
                        </div>
                      )}
                    </SortableKanbanCard>
                  ))
                )}
              </KanbanColumn>
            );
          })}
        </div>

        <DragOverlay dropAnimation={KANBAN_DROP_ANIMATION}>
          {activeTask && (
            <DragOverlayCard>
              <div className="rounded-lg bg-[var(--color-paper)] border-2 border-[var(--color-green)] p-3.5 shadow-[0_16px_36px_rgba(15,42,68,0.18)]">
                <TaskCardBody
                  task={activeTask}
                  onToggleToday={() => {}}
                  onDelete={() => {}}
                />
              </div>
            </DragOverlayCard>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

function TaskCardBody({
  task,
  onToggleToday,
  onDelete,
}: {
  task: Task;
  onToggleToday: (id: number, today: boolean) => void;
  onDelete: (id: number) => void;
}) {
  return (
    <>
      <div className="flex items-start gap-2">
        <GripVertical className="mt-0.5 w-4 h-4 text-[var(--color-muted)]/40 group-hover:text-[var(--color-muted)] shrink-0 transition-colors" />

        <p
          className={`text-sm font-medium flex-1 leading-snug ${
            task.column === "done"
              ? "line-through text-[var(--color-muted)]"
              : "text-[var(--color-ink)]"
          }`}
        >
          {task.title}
        </p>

        <button
          type="button"
          aria-label={`Delete task ${task.title}`}
          onClick={() => onDelete(task.id)}
          className="opacity-0 group-hover:opacity-100 text-[var(--color-muted)] hover:text-[var(--color-red)] transition-opacity cursor-pointer shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="mt-2.5 flex items-center gap-1.5 flex-wrap pl-6">
        <Pill tone="neutral" mono>
          {task.category}
        </Pill>

        <button
          type="button"
          onClick={() => onToggleToday(task.id, !task.today)}
          className="cursor-pointer"
          title="Toggle Today flag"
        >
          <Pill tone={task.today ? "accent" : "neutral"} mono>
            {task.today ? "Today" : "Pin Today"}
          </Pill>
        </button>

        {task.scheduled_for && (
          <Pill tone="neutral" mono>
            {task.scheduled_for}
          </Pill>
        )}

        {task.completed_at && (
          <Pill tone="leaf" mono>
            Done {task.completed_at.slice(0, 10)}
          </Pill>
        )}

        {task.job_id && (
          <Link to={`/opportunities/${task.job_id}`} className="no-underline">
            <Pill tone="accent" mono>
              Job #{task.job_id}
            </Pill>
          </Link>
        )}

        {task.goal_id && (
          <Pill tone="amber" mono>
            Goal: {task.goal_id}
          </Pill>
        )}
      </div>
    </>
  );
}
