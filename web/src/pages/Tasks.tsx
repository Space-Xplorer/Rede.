/**
 * Tasks — 3-column Drag-and-Drop Kanban (dnd-kit + Framer Motion).
 * Outer wrapper handles @dnd-kit transforms; inner surface handles hover/tap motion.
 */
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  closestCenter,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trash2 } from "lucide-react";
import { tasksApi, type Task, type TaskCreate } from "@/lib/api";
import { Button, Card, PageHeader, Pill } from "@/components/ui";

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
  const [newCategory, setNewCategory] = useState<(typeof CATEGORIES)[number]>("Applications");
  const [newToday, setNewToday] = useState(true);
  const [newScheduledFor, setNewScheduledFor] = useState("");
  const [addError, setAddError] = useState("");
  const [activeId, setActiveId] = useState<number | null>(null);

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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["tasks", "today"] });
    },
  });

  const toggleToday = useMutation({
    mutationFn: ({ id, today }: { id: number; today: boolean }) =>
      tasksApi.update(id, { today }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["tasks", "today"] });
    },
  });

  const deleteTask = useMutation({
    mutationFn: (id: number) => tasksApi.delete(id),
    onSuccess: () => {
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
      const task = tasks.find((t) => t.id === taskId);
      if (task && task.column !== targetColumn.key) {
        moveTask.mutate({ id: taskId, column: targetColumn.key });
      }
      return;
    }

    const overTask = tasks.find((t) => t.id === Number(overId));
    const task = tasks.find((t) => t.id === taskId);
    if (overTask && task && task.column !== overTask.column) {
      moveTask.mutate({ id: taskId, column: overTask.column });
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

          <select
            aria-label="Task category"
            className="bg-[var(--color-gray-soft)] rounded-lg px-3 py-2 text-xs font-medium text-[var(--color-ink)] cursor-pointer"
            value={newCategory}
            onChange={(e) =>
              setNewCategory(e.target.value as (typeof CATEGORIES)[number])
            }
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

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
          {COLUMNS.map(({ key, label }) => (
            <KanbanColumn
              key={key}
              columnKey={key}
              label={label}
              tasks={visibleTasks.filter((t) => t.column === key)}
              isDraggingAny={activeId !== null}
              onToggleToday={(id, today) => toggleToday.mutate({ id, today })}
              onDelete={(id) => deleteTask.mutate(id)}
            />
          ))}
        </div>

        <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.22,1,0.36,1)" }}>
          {activeTask && (
            <div className="rounded-lg bg-[var(--color-paper)] border-2 border-[var(--color-green)] p-3.5 shadow-xl scale-[1.02] rotate-1">
              <p className="text-sm font-medium text-[var(--color-ink)]">
                {activeTask.title}
              </p>
              <p className="text-xs text-[var(--color-muted)] mt-1">
                {activeTask.category}
              </p>
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

function KanbanColumn({
  columnKey,
  label,
  tasks,
  isDraggingAny,
  onToggleToday,
  onDelete,
}: {
  columnKey: string;
  label: string;
  tasks: Task[];
  isDraggingAny: boolean;
  onToggleToday: (id: number, today: boolean) => void;
  onDelete: (id: number) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: columnKey });

  return (
    <section
      ref={setNodeRef}
      className={`rounded-xl bg-[var(--color-paper)]/85 border p-4 min-h-64 transition-colors ${
        isOver
          ? "border-[var(--color-green)] bg-[var(--color-green-soft)]/30"
          : isDraggingAny
          ? "border-[var(--color-line)] border-dashed"
          : "border-[var(--color-line)]"
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-[var(--color-ink)]">{label}</h2>
        <span className="font-mono text-xs text-[var(--color-muted)] tabular-nums">
          {tasks.length}
        </span>
      </div>

      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <ul className="space-y-2.5">
          {tasks.map((task) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              onToggleToday={onToggleToday}
              onDelete={onDelete}
            />
          ))}
        </ul>
      </SortableContext>
    </section>
  );
}

function SortableTaskCard({
  task,
  onToggleToday,
  onDelete,
}: {
  task: Task;
  onToggleToday: (id: number, today: boolean) => void;
  onDelete: (id: number) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <li ref={setNodeRef} style={style}>
      <motion.div
        whileHover={{ y: -1 }}
        transition={{ duration: 0.14 }}
        className="rounded-lg bg-[var(--color-paper)] border border-[var(--color-line)] p-3.5 shadow-[0_1px_2px_rgba(15,42,68,0.03)] group"
      >
        <div className="flex items-start gap-2">
          <button
            type="button"
            aria-label="Drag task"
            {...attributes}
            {...listeners}
            className="mt-0.5 text-[var(--color-muted)]/60 hover:text-[var(--color-ink)] cursor-grab active:cursor-grabbing shrink-0"
          >
            <GripVertical className="w-4 h-4" />
          </button>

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
      </motion.div>
    </li>
  );
}
