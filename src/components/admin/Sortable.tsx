"use client";

import { createContext, useContext, useId, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/admin/kit";

/**
 * Drag-and-drop reordering for admin lists.
 *
 * Rows are dragged by their grip handle only, so inputs, selects and buttons inside a row keep
 * working normally. Mouse, touch (press and hold briefly) and keyboard all work: focus a handle,
 * press Space or Enter to pick the row up, the arrow keys to move it, Space/Enter to drop, Esc to cancel.
 *
 *   <SortableList ids={rows.map((r) => r.id)} onReorder={(from, to) => setRows((a) => arrayMove(a, from, to))}>
 *     {rows.map((r) => (
 *       <SortableItem key={r.id} id={r.id} className="…">
 *         <DragHandle label={`Move ${r.title}`} /> …row content…
 *       </SortableItem>
 *     ))}
 *   </SortableList>
 */

export { arrayMove };

let keySeq = 0;
/** A client-only id for a row that has none, so it keeps its identity while being dragged. */
export const rowKey = () => `row-${++keySeq}-${Math.random().toString(36).slice(2, 7)}`;

type HandleCtx = { attributes: Record<string, unknown>; listeners: Record<string, unknown> | undefined; attach: (el: HTMLElement | null) => void; disabled: boolean };
const Handle = createContext<HandleCtx | null>(null);

export function SortableList({
  ids,
  onReorder,
  children,
  layout = "list",
  disabled = false,
  itemLabel = "item",
}: {
  ids: UniqueIdentifier[];
  /** Called once per drop with the old and new index (only when the position changed). */
  onReorder: (from: number, to: number) => void;
  children: ReactNode;
  /** "grid" for tiles that wrap (image galleries); "list" for rows. */
  layout?: "list" | "grid";
  disabled?: boolean;
  /** Used in screen-reader announcements, e.g. "video" → "Picked up video 3." */
  itemLabel?: string;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const pos = (id: UniqueIdentifier) => ids.indexOf(id) + 1;
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = ids.indexOf(e.active.id);
    const to = ids.indexOf(e.over.id);
    if (from >= 0 && to >= 0) onReorder(from, to);
  };
  return (
    <DndContext
      id={useId()}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        screenReaderInstructions: { draggable: "To reorder, press Space or Enter to pick up, use the arrow keys to move, then Space or Enter to drop. Press Escape to cancel." },
        announcements: {
          onDragStart: ({ active }) => `Picked up ${itemLabel} ${pos(active.id)} of ${ids.length}.`,
          onDragOver: ({ over }) => (over ? `Moved to position ${pos(over.id)} of ${ids.length}.` : undefined),
          onDragEnd: ({ over }) => (over ? `Dropped at position ${pos(over.id)} of ${ids.length}.` : "Dropped."),
          onDragCancel: () => "Reordering cancelled.",
        },
      }}
    >
      <SortableContext items={ids} strategy={layout === "grid" ? rectSortingStrategy : verticalListSortingStrategy} disabled={disabled}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

export function SortableItem({
  id,
  children,
  className,
  as: Tag = "li",
  disabled = false,
}: {
  id: UniqueIdentifier;
  children: ReactNode;
  className?: string;
  as?: "li" | "div";
  disabled?: boolean;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });
  const style: CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    position: "relative",
    zIndex: isDragging ? 20 : undefined,
  };
  return (
    <Handle.Provider value={{ attributes: attributes as unknown as Record<string, unknown>, listeners, attach: setActivatorNodeRef, disabled }}>
      <Tag ref={setNodeRef} style={style} className={cn(className, isDragging && "shadow-2xl ring-2 ring-accent/60 opacity-95")}>
        {children}
      </Tag>
    </Handle.Provider>
  );
}

/** The grip that starts a drag. Must be inside a SortableItem. */
export function DragHandle({ label, className }: { label: string; className?: string }) {
  const ctx = useContext(Handle);
  if (!ctx || ctx.disabled) return null;
  /* eslint-disable react-hooks/refs -- dnd-kit's activator ref callback and event listeners are
     handlers passed through context, not ref values read during render (compiler false positive). */
  return (
    <button
      type="button"
      ref={ctx.attach}
      {...ctx.attributes}
      {...ctx.listeners}
      aria-label={`${label} — drag, or press Space then the arrow keys, to reorder`}
      title="Drag to reorder"
      className={cn(
        "grid h-9 w-7 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted hover:bg-bg-2 hover:text-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent active:cursor-grabbing",
        className,
      )}
    >
      <GripVertical className="size-4" aria-hidden />
    </button>
  );
  /* eslint-enable react-hooks/refs */
}

/**
 * A server-rendered list that is reordered by dragging and saved straight away through `save`
 * (a server action that receives the full new order of ids). The new order shows immediately;
 * if saving fails it snaps back and the error is shown.
 */
export function SortableRows({
  rows,
  save,
  listClassName,
  itemClassName,
  ordered = false,
  ariaLabel,
  itemLabel,
  disabled = false,
}: {
  rows: { id: string; label: string; content: ReactNode }[];
  save: (ids: string[]) => Promise<{ ok: boolean; error?: string }>;
  listClassName?: string;
  itemClassName?: string;
  ordered?: boolean;
  ariaLabel?: string;
  itemLabel?: string;
  disabled?: boolean;
}) {
  const serverIds = rows.map((r) => r.id);
  const serverKey = serverIds.join("|");
  const [state, setState] = useState({ key: serverKey, ids: serverIds });
  // Adopt the server's order whenever it changes (after a save or another edit refreshes the page).
  let ids = state.ids;
  if (state.key !== serverKey) {
    ids = serverIds;
    setState({ key: serverKey, ids: serverIds });
  }
  const [, start] = useTransition();
  const toast = useToast();
  const byId = new Map(rows.map((r) => [r.id, r]));
  const visible = ids.filter((id) => byId.has(id));
  const List = ordered ? "ol" : "ul";
  return (
    <SortableList
      ids={visible}
      itemLabel={itemLabel}
      disabled={disabled}
      onReorder={(from, to) => {
        const prev = visible;
        const next = arrayMove(visible, from, to);
        setState((s) => ({ ...s, ids: next }));
        start(async () => {
          const r = await save(next);
          if (!r.ok) {
            setState((s) => ({ ...s, ids: prev }));
            toast({ tone: "error", text: r.error ?? "Couldn't save the new order." });
          }
        });
      }}
    >
      <List className={listClassName} aria-label={ariaLabel}>
        {visible.map((id) => {
          const r = byId.get(id)!;
          return (
            <SortableItem key={id} id={id} className={itemClassName} disabled={disabled}>
              <DragHandle label={`Move ${r.label}`} className="-ml-1" />
              {r.content}
            </SortableItem>
          );
        })}
      </List>
    </SortableList>
  );
}
