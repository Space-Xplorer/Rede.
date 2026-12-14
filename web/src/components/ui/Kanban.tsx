import { useEffect, useRef, type ReactNode } from "react";
import { animate } from "animejs";
import { useDroppable, type DropAnimation } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export const KANBAN_SPRING = {
  type: "spring" as const,
  stiffness: 500,
  damping: 26,
  mass: 0.8,
};

/**
 * Disable @dnd-kit's built-in dropAnimation so the overlay hands off
 * instantaneously at the drop point without flying back to the old base rect.
 */
export const KANBAN_DROP_ANIMATION: DropAnimation | null = null;

export function KanbanColumn({
  columnKey,
  label,
  count,
  itemIds,
  isDraggingAny,
  children,
}: {
  columnKey: string;
  label: string;
  count: number;
  itemIds: (string | number)[];
  isDraggingAny: boolean;
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: columnKey });

  return (
    <section
      ref={setNodeRef}
      className={`rounded-xl border p-3.5 min-h-48 transition-all duration-150 ${
        isOver
          ? "bg-[var(--color-green-soft)]/50 border-[var(--color-green)] shadow-[0_6px_20px_rgba(30,95,168,0.10)]"
          : isDraggingAny
          ? "bg-[var(--color-paper)]/85 border-dashed border-[var(--color-green)]/40"
          : "bg-[var(--color-paper)]/85 border-[var(--color-line)]"
      }`}
    >
      <div className="flex items-center justify-between mb-3 px-0.5">
        <h2 className="text-sm font-semibold text-[var(--color-ink)]">{label}</h2>
        <span className="font-mono text-xs text-[var(--color-muted)] tabular-nums">
          {count}
        </span>
      </div>

      <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
        <ul className="space-y-2.5">{children}</ul>
      </SortableContext>
    </section>
  );
}

export function SortableKanbanCard({
  id,
  justDropped = false,
  children,
}: {
  id: string | number;
  justDropped?: boolean;
  children: (dragProps: {
    attributes: ReturnType<typeof useSortable>["attributes"];
    listeners: ReturnType<typeof useSortable>["listeners"];
    isDragging: boolean;
  }) => ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!justDropped || !cardRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const anim = animate(cardRef.current, {
      rotate: [2.6, -1.7, 0.7, 0],
      scale: [1.04, 0.985, 1.01, 1],
      duration: 420,
      ease: "outQuad",
    });

    return () => {
      anim.pause();
    };
  }, [justDropped]);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: justDropped ? "none" : transition,
    opacity: isDragging ? 0.22 : 1,
  };

  return (
    <li ref={setNodeRef} style={style}>
      <div
        ref={cardRef}
        className="transition-transform duration-150 hover:-translate-y-0.5"
      >
        {children({ attributes, listeners, isDragging })}
      </div>
    </li>
  );
}

/**
 * Anime.js-powered DragOverlay card: snappy pickup pop + gentle organic wobble while held.
 */
export function DragOverlayCard({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const pop = animate(ref.current, {
      scale: [1, 1.04],
      duration: 160,
      ease: "outBack(1.8)",
    });

    const wobble = animate(ref.current, {
      rotate: [-2, 1.6],
      duration: 520,
      alternate: true,
      loop: true,
      ease: "inOutSine",
    });

    return () => {
      pop.pause();
      wobble.pause();
    };
  }, []);

  return (
    <div ref={ref} className="pointer-events-none">
      {children}
    </div>
  );
}
