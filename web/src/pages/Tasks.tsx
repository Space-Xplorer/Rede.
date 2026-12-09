/**
 * Tasks — Kanban board with drag-and-drop (dnd-kit) + spring animations (Framer Motion).
 *
 * Drag feel: cards lift with a subtle scale+shadow, snap into place with a
 * spring bounce ("puppy-like"). Drop targets highlight as you hover.
 */
import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence, Reorder } from "framer-motion";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { tasksApi, type Task, type TaskCreate } from "@/lib/api";

const COLUMNS = [
  { key: "todo", label: "To do" },
  { key: "doing", label: "Doing" },
  { key: "done", label: "Done" },
] as const;

type ColumnKey = (typeof COLUMNS)[number]["key"];
const CATEGORIES = ["Applications", "Learning", "Projects", "Admin"] as const;

// Spring config — snappy, slightly bouncy
const SPRING = { type: "spring", stiffness: 500, damping: 30 };

export default function TasksPage() {
  const qc = useQueryClient();
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<(typeof CATEGORIES)[number]>("Admin");
  const [newToday, setNewToday] = useState(false);
  const [addError, setAddError] = useState("");
  const [activeId, setActiveId] = useState<number | null>(null);

  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks"],
    queryFn: () => tasksApi.list(),
  });

  const createTask = useMutation({
    mutationFn: (data: TaskCreate) => tasksApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["tasks", "today"] });
      setNewTitle("");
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

  const deleteTask = useMutation({
    mutationFn: (id: number) => tasksApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["tasks", "today"] });
    },
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const activeTask = activeId ? tasks.find((t) => t.id === activeId) ?? null : null;

  function handleDragStart(event: DragStartEvent) {
    setActiveId(Number(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const taskId = Number(active.id);
    // over.id is either a task id (sortable) or a column key (droppable area)
    const overId = String(over.id);
    const targetColumn = COLUMNS.find((c) => c.key === overId);

    if (targetColumn) {
      const task = tasks.find((t) => t.id === taskId);
      if (task && task.column !== targetColumn.key) {
        moveTask.mutate({ id: taskId, column: targetColumn.key });
      }
    } else {
      // Dropped onto another task — find that task's column
      const overTask = tasks.find((t) => t.id === Number(overId));
      const task = tasks.find((t) => t.id === taskId);
      if (overTask && task && task.column !== overTask.column) {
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
    createTask.mutate({ title: newTitle.trim(), category: newCategory, today: newToday });
  }

  return (
    <div>
      <header className="mb-5">
        <p className="text-xs text-[var(--color-muted)] uppercase tracking-widest mb-1">Board</p>
        <h1 className="font-serif text-[2.15rem] leading-tight tracking-tight">Tasks</h1>
      </header>

      {/* Add task */}
      <form
        onSubmit={handleAdd}
        className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4 mb-5"
      >
        <div className="flex gap-2 flex-wrap">
          <input
            type="text"
            className="flex-1 min-w-48 bg-white border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm"
            placeholder="New task…"
            value={newTitle}
            onChange={(e) => { setNewTitle(e.target.value); setAddError(""); }}
          />
          <select
            className="bg-white border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as (typeof CATEGORIES)[number])}
          >
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <label className="flex items-center gap-1.5 text-sm cursor-pointer select-none">
            <input type="checkbox" checked={newToday} onChange={(e) => setNewToday(e.target.checked)} />
            On Today
          </label>
          <motion.button
            type="submit"
            disabled={createTask.isPending}
            whileTap={{ scale: 0.95 }}
            className="bg-[var(--color-green)] text-[#f7f4ee] text-sm rounded-full px-5 py-2 disabled:opacity-60"
          >
            Add
          </motion.button>
        </div>
        {addError && <p className="text-xs text-[var(--color-amber)] mt-1.5">{addError}</p>}
      </form>

      {/* Board */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-3 gap-3 max-md:grid-cols-1 items-start">
          {COLUMNS.map(({ key, label }) => {
            const columnTasks = tasks.filter((t) => t.column === key);
            return (
              <Column
                key={key}
                columnKey={key}
                label={label}
                tasks={columnTasks}
                isDragTarget={activeId !== null}
                onDelete={(id) => deleteTask.mutate(id)}
                onMove={(id, col) => moveTask.mutate({ id, column: col })}
                activeId={activeId}
              />
            );
          })}
        </div>

        {/* Ghost card while dragging */}
        <DragOverlay dropAnimation={{ duration: 200, easing: "cubic-bezier(0.18,0.67,0.6,1.22)" }}>
          {activeTask && (
            <div className="bg-white border-2 border-[var(--color-green)] rounded-xl p-3 shadow-xl rotate-1 scale-105 opacity-95">
              <p className="text-sm font-medium">{activeTask.title}</p>
              <p className="text-xs text-[var(--color-muted)]">{activeTask.category}</p>
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

// ── Column ─────────────────────────────────────────────────────────────────────

function Column({
  columnKey,
  label,
  tasks,
  isDragTarget,
  onDelete,
  onMove,
  activeId,
}: {
  columnKey: ColumnKey;
  label: string;
  tasks: Task[];
  isDragTarget: boolean;
  onDelete: (id: number) => void;
  onMove: (id: number, col: string) => void;
  activeId: number | null;
}) {
  const { setNodeRef, isOver } = useSortable({
    id: columnKey,
    disabled: true, // columns aren't sortable themselves
  } as Parameters<typeof useSortable>[0]);

  // We use a simple droppable by giving the column a data-id for DnD detection
  return (
    <section
      ref={setNodeRef}
      data-column={columnKey}
      className={`bg-[var(--color-paper)] border rounded-2xl p-3 min-h-36 transition-colors ${
        isDragTarget && isOver
          ? "border-[var(--color-green)] bg-[var(--color-green-soft)]"
          : "border-[var(--color-line)]"
      }`}
    >
      <h2 className="text-xs font-medium uppercase tracking-widest text-[var(--color-muted)] mb-3 flex justify-between">
        <span>{label}</span>
        <span className="font-normal">{tasks.length}</span>
      </h2>

      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <AnimatePresence initial={false}>
          {tasks.map((task) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              currentColumn={columnKey}
              onDelete={onDelete}
              onMove={onMove}
              isDragging={activeId === task.id}
            />
          ))}
        </AnimatePresence>
        {tasks.length === 0 && (
          <p className="text-xs text-[var(--color-muted)] text-center py-4">
            {isDragTarget ? "Drop here" : "Empty"}
          </p>
        )}
      </SortableContext>
    </section>
  );
}

// ── Sortable task card ─────────────────────────────────────────────────────────

function SortableTaskCard({
  task,
  currentColumn,
  onDelete,
  onMove,
  isDragging,
}: {
  task: Task;
  currentColumn: ColumnKey;
  onDelete: (id: number) => void;
  onMove: (id: number, col: string) => void;
  isDragging: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging: dndIsDragging } =
    useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: dndIsDragging ? 0.3 : 1, // fade the original while dragging
  };

  const otherColumns = COLUMNS.filter((c) => c.key !== currentColumn);

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      layout
      initial={{ opacity: 0, scale: 0.95, y: 6 }}
      animate={{ opacity: dndIsDragging ? 0.3 : 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: -4 }}
      transition={SPRING}
      className="bg-white border border-[var(--color-line)] rounded-xl p-3 mb-2 cursor-grab active:cursor-grabbing select-none"
      {...attributes}
      {...listeners}
    >
      <p className="text-sm font-medium leading-snug">{task.title}</p>
      <p className="text-xs text-[var(--color-muted)] mt-0.5">
        {task.category}{task.today ? " · On Today" : ""}
      </p>

      {/* Controls — stop drag propagation so clicks register */}
      <div
        className="flex gap-1 mt-2 flex-wrap"
        onPointerDown={(e) => e.stopPropagation()}
      >
        {otherColumns.map((col) => (
          <motion.button
            key={col.key}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.93 }}
            onClick={(e) => { e.stopPropagation(); onMove(task.id, col.key); }}
            className="text-xs border border-[var(--color-line)] rounded-full px-2 py-0.5 hover:border-[var(--color-green)] transition-colors"
          >
            → {col.label}
          </motion.button>
        ))}
        <motion.button
          whileTap={{ scale: 0.88 }}
          onClick={(e) => { e.stopPropagation(); onDelete(task.id); }}
          className="text-xs text-[var(--color-muted)] hover:text-red-500 ml-auto transition-colors"
        >
          ✕
        </motion.button>
      </div>
    </motion.div>
  );
}
