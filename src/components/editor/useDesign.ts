"use client";

// Editor state: the design, the selection, and undo/redo history.
// Designs are immutable; every change produces a new Design object, so
// history entries are cheap and stitch caches stay valid for untouched shapes.

import { useCallback, useMemo, useRef, useState } from "react";
import { emptyDesign, newId, transformShape, type Design, type Shape } from "@/lib/embroidery/design";
import { translate } from "@/lib/embroidery/geometry";

const MAX_HISTORY = 100;

export function useDesign(initial?: Design) {
  const [design, setDesignState] = useState<Design>(() => initial ?? emptyDesign());
  const [selection, setSelection] = useState<string[]>([]);
  const past = useRef<Design[]>([]);
  const future = useRef<Design[]>([]);
  const gestureStart = useRef<Design | null>(null);
  const current = useRef(design);
  // Mirrors the history stack sizes so undo/redo buttons re-render.
  const [hist, setHist] = useState({ undo: 0, redo: 0 });
  const syncHist = useCallback(() => setHist({ undo: past.current.length, redo: future.current.length }), []);

  const record = useCallback((before: Design) => {
    past.current.push(before);
    if (past.current.length > MAX_HISTORY) past.current.shift();
    future.current = [];
    syncHist();
  }, [syncHist]);

  /** Change the design as one undoable step. */
  const update = useCallback(
    (fn: (d: Design) => Design) => {
      const before = current.current;
      const after = fn(before);
      if (after === before) return;
      if (!gestureStart.current) record(before);
      current.current = after;
      setDesignState(after);
    },
    [record],
  );

  /** Live changes during a drag: one undo step for the whole gesture. */
  const beginGesture = useCallback(() => {
    gestureStart.current = current.current;
  }, []);
  const endGesture = useCallback(() => {
    const start = gestureStart.current;
    gestureStart.current = null;
    if (start && start !== current.current) record(start);
  }, [record]);

  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(current.current);
    current.current = prev;
    setDesignState(prev);
    syncHist();
  }, [syncHist]);

  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(current.current);
    current.current = next;
    setDesignState(next);
    syncHist();
  }, [syncHist]);

  /** Replace everything (new design / load) and clear history. */
  const reset = useCallback((d: Design) => {
    past.current = [];
    future.current = [];
    current.current = d;
    setDesignState(d);
    setSelection([]);
    syncHist();
  }, [syncHist]);

  const selected = useMemo(() => {
    const set = new Set(selection);
    return design.shapes.filter((s) => set.has(s.id));
  }, [design.shapes, selection]);

  // ---- Shape actions ----
  const updateShapes = useCallback(
    (ids: string[], fn: (s: Shape) => Shape) => {
      const set = new Set(ids);
      update((d) => ({ ...d, shapes: d.shapes.map((s) => (set.has(s.id) ? fn(s) : s)) }));
    },
    [update],
  );

  const deleteShapes = useCallback(
    (ids: string[]) => {
      const set = new Set(ids);
      update((d) => ({ ...d, shapes: d.shapes.filter((s) => !set.has(s.id) || s.locked) }));
      setSelection([]);
    },
    [update],
  );

  const duplicateShapes = useCallback(
    (ids: string[]) => {
      const set = new Set(ids);
      const copies: Shape[] = [];
      const groupMap = new Map<string, string>();
      const regroup = (g?: string) => {
        if (!g) return undefined;
        if (!groupMap.has(g)) groupMap.set(g, newId());
        return groupMap.get(g);
      };
      update((d) => {
        const shapes: Shape[] = [];
        for (const s of d.shapes) {
          shapes.push(s);
          if (set.has(s.id)) {
            const c = { ...transformShape(s, translate(3, 3)), id: newId(), name: `${s.name} copy`, locked: false, group: regroup(s.group) };
            copies.push(c);
            shapes.push(c);
          }
        }
        return { ...d, shapes };
      });
      setSelection(copies.map((c) => c.id));
    },
    [update],
  );

  /** Move shapes in the sewing order: to an index, or by a step (-1 / +1). */
  const reorder = useCallback(
    (ids: string[], to: number | "up" | "down" | "first" | "last") => {
      update((d) => {
        const set = new Set(ids);
        const moving = d.shapes.filter((s) => set.has(s.id));
        const rest = d.shapes.filter((s) => !set.has(s.id));
        let index: number;
        if (typeof to === "number") {
          // `to` is an index in the full list; convert to an index in `rest`.
          index = d.shapes.slice(0, to).filter((s) => !set.has(s.id)).length;
        } else if (to === "first") index = 0;
        else if (to === "last") index = rest.length;
        else {
          const first = d.shapes.findIndex((s) => set.has(s.id));
          const before = d.shapes.slice(0, first).filter((s) => !set.has(s.id)).length;
          index = Math.max(0, Math.min(rest.length, before + (to === "up" ? -1 : 1)));
        }
        return { ...d, shapes: [...rest.slice(0, index), ...moving, ...rest.slice(index)] };
      });
    },
    [update],
  );

  const setLive = useCallback((d: Design) => {
    current.current = d;
    setDesignState(d);
  }, []);

  return {
    design,
    selection,
    selected,
    setSelection,
    update,
    updateShapes,
    deleteShapes,
    duplicateShapes,
    reorder,
    beginGesture,
    endGesture,
    /** Set the design without recording history (inside a gesture). */
    setLive,
    undo,
    redo,
    reset,
    canUndo: hist.undo > 0,
    canRedo: hist.redo > 0,
  };
}

export type DesignStore = ReturnType<typeof useDesign>;
