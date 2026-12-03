/**
 * Tasks — Kanban board (To do / Doing / Done) with categories.
 * Slice 3 of milestone 1.
 */
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { tasksApi, type TaskCreate } from "@/lib/api";

const COLUMNS = [
  { key: "todo", label: "To do" },
  { key: "doing", label: "Doing" },
  { key: "done", label: "Done" },
] as const;

const CATEGORIES = ["Applications", "Learning", "Projects", "Admin"] as const;

export default function TasksPage() {
  const qc = useQueryClient();
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<typeof CATEGORIES[number]>("Admin");
  const [newToday, setNewToday] = useState(false);
  const [addError, setAddError] = useState("");

  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks"],
    queryFn: () => tasksApi.list(),
  });

  const createTask = useMutation({
    mutationFn: (data: TaskCreate) => tasksApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      setNewTitle("");
      setAddError("");
    },
  });

  const moveTask = useMutation({
    mutationFn: ({ id, column }: { id: number; column: string }) =>
      tasksApi.update(id, { column }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });

  const deleteTask = useMutation({
    mutationFn: (id: number) => tasksApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });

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
    });
  }

  return (
    <div>
      <header className="mb-5">
        <p className="text-xs text-[var(--color-muted)] uppercase tracking-widest mb-1">
          Board
        </p>
        <h1 className="font-serif text-[2.15rem] leading-tight tracking-tight">
          Tasks
        </h1>
      </header>

      {/* Add task */}
      <form
        onSubmit={handleAdd}
        className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-4 mb-4"
      >
        <div className="flex gap-2 flex-wrap">
          <input
            type="text"
            className="flex-1 min-w-48 bg-white border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm"
            placeholder="Task title"
            value={newTitle}
            onChange={(e) => { setNewTitle(e.target.value); setAddError(""); }}
          />
          <select
            className="bg-white border border-[var(--color-line)] rounded-lg px-3 py-2 text-sm"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as typeof newCategory)}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <label className="flex items-center gap-1.5 text-sm">
            <input
              type="checkbox"
              checked={newToday}
              onChange={(e) => setNewToday(e.target.checked)}
            />
            On Today
          </label>
          <button
            type="submit"
            disabled={createTask.isPending}
            className="bg-[var(--color-green)] text-[#f7f4ee] text-sm rounded-full px-5 py-2"
          >
            Add
          </button>
        </div>
        {addError && <p className="text-xs text-[var(--color-amber)] mt-1">{addError}</p>}
      </form>

      {/* Board */}
      <div className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
        {COLUMNS.map(({ key, label }) => (
          <section
            key={key}
            className="bg-[var(--color-paper)] border border-[var(--color-line)] rounded-2xl p-3 min-h-32"
          >
            <h2 className="text-xs font-medium uppercase tracking-widest text-[var(--color-muted)] mb-3">
              {label}
            </h2>
            <ul className="space-y-2">
              {tasks
                .filter((t) => t.column === key)
                .map((task) => (
                  <li
                    key={task.id}
                    className="bg-white border border-[var(--color-line)] rounded-xl p-3"
                  >
                    <p className="text-sm font-medium">{task.title}</p>
                    <p className="text-xs text-[var(--color-muted)]">
                      {task.category}
                      {task.today ? " · On Today" : ""}
                    </p>
                    <div className="flex gap-1 mt-2 flex-wrap">
                      {COLUMNS.filter((c) => c.key !== key).map((col) => (
                        <button
                          key={col.key}
                          onClick={() => moveTask.mutate({ id: task.id, column: col.key })}
                          className="text-xs border border-[var(--color-line)] rounded-full px-2 py-0.5 hover:border-[var(--color-green)]"
                        >
                          → {col.label}
                        </button>
                      ))}
                      <button
                        onClick={() => deleteTask.mutate(task.id)}
                        className="text-xs text-[var(--color-muted)] hover:text-red-600 ml-auto"
                      >
                        ✕
                      </button>
                    </div>
                  </li>
                ))}
              {tasks.filter((t) => t.column === key).length === 0 && (
                <p className="text-xs text-[var(--color-muted)]">Empty</p>
              )}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
