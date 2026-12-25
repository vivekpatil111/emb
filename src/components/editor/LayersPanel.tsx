"use client";

import { useState, type MouseEvent } from "react";
import { shapeLabel, type Shape } from "@/lib/embroidery/design";
import type { DesignStore } from "./useDesign";

function KindIcon({ s }: { s: Shape }) {
  const style = s.kind === "outline" ? s.outline.style : s.kind === "column" ? "satin" : s.text ? "text" : "fill";
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-ink/45" aria-hidden>
      {style === "fill" && <path d="M2 4h12M2 7h12M2 10h12M2 13h12" stroke="currentColor" strokeWidth="1.4" />}
      {style === "satin" && <path d="M2 12 L4 4 L6 12 L8 4 L10 12 L12 4 L14 12" fill="none" stroke="currentColor" strokeWidth="1.3" />}
      {style === "run" && <path d="M2 8h3M7 8h3M12 8h2" stroke="currentColor" strokeWidth="1.6" />}
      {style === "triple" && <path d="M2 6h12M2 8h12M2 10h12" stroke="currentColor" strokeWidth="1" />}
      {style === "zigzag" && <path d="M2 10 L5 6 L8 10 L11 6 L14 10" fill="none" stroke="currentColor" strokeWidth="1.3" />}
      {style === "estitch" && <path d="M2 12h12M4 12V5M8 12V5M12 12V5" fill="none" stroke="currentColor" strokeWidth="1.3" />}
      {style === "text" && <path d="M3 3.5 H13 M8 3.5 V13 M6 13 H10" fill="none" stroke="currentColor" strokeWidth="1.5" />}
    </svg>
  );
}

export default function LayersPanel({ store }: { store: DesignStore }) {
  const { design, selection, setSelection, updateShapes, reorder } = store;
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropAt, setDropAt] = useState<number | null>(null);
  const [anchor, setAnchor] = useState<number | null>(null);
  const sel = new Set(selection);

  const click = (e: MouseEvent, s: Shape, i: number) => {
    if (e.shiftKey && anchor !== null) {
      const [a, b] = [Math.min(anchor, i), Math.max(anchor, i)];
      setSelection(design.shapes.slice(a, b + 1).map((x) => x.id));
    } else if (e.metaKey || e.ctrlKey) {
      setSelection(sel.has(s.id) ? selection.filter((x) => x !== s.id) : [...selection, s.id]);
      setAnchor(i);
    } else {
      setSelection([s.id]);
      setAnchor(i);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-ink/50">Sequence</h2>
        <div className="flex gap-1 text-xs">
          <button title="Sew earlier" disabled={!selection.length} onClick={() => reorder(selection, "up")} className="rounded px-1.5 py-0.5 hover:bg-ink/5 disabled:opacity-30">↑</button>
          <button title="Sew later" disabled={!selection.length} onClick={() => reorder(selection, "down")} className="rounded px-1.5 py-0.5 hover:bg-ink/5 disabled:opacity-30">↓</button>
        </div>
      </div>
      {design.shapes.length === 0 ? (
        <p className="px-4 py-6 text-sm text-ink/45">No shapes yet. Auto digitize an image to get started.</p>
      ) : (
        <ol className="min-h-0 flex-1 overflow-y-auto py-1" onDragLeave={() => setDropAt(null)}>
          {design.shapes.map((s, i) => {
            const prev = design.shapes[i - 1];
            const colorBreak = prev && prev.color.toLowerCase() !== s.color.toLowerCase();
            return (
              <li
                key={s.id}
                draggable
                onDragStart={(e) => {
                  setDragId(s.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  const r = e.currentTarget.getBoundingClientRect();
                  setDropAt(e.clientY < r.top + r.height / 2 ? i : i + 1);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragId && dropAt !== null) reorder(sel.has(dragId) ? selection : [dragId], dropAt);
                  setDragId(null);
                  setDropAt(null);
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setDropAt(null);
                }}
                className="relative"
              >
                {dropAt === i && <div className="absolute inset-x-2 -top-px h-0.5 rounded bg-coral" />}
                {dropAt === i + 1 && i === design.shapes.length - 1 && <div className="absolute inset-x-2 -bottom-px h-0.5 rounded bg-coral" />}
                {colorBreak && <div className="mx-4 my-1 border-t border-dashed border-ink/10" title="Thread change" />}
                <div
                  onClick={(e) => click(e, s, i)}
                  className={`group mx-2 flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${
                    sel.has(s.id) ? "bg-coral/10 text-ink" : "hover:bg-ink/5"
                  } ${s.visible ? "" : "opacity-45"}`}
                >
                  <span className="h-4 w-4 shrink-0 rounded-full border border-ink/15" style={{ background: s.color }} />
                  <KindIcon s={s} />
                  <span className="min-w-0 flex-1 truncate" title={`${s.name} · ${shapeLabel(s)}`}>
                    {s.name}
                  </span>
                  <button
                    title={s.locked ? "Unlock" : "Lock"}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateShapes([s.id], (x) => ({ ...x, locked: !x.locked }));
                    }}
                    className={`text-xs ${s.locked ? "text-ink/70" : "text-ink/30 opacity-0 group-hover:opacity-100"}`}
                  >
                    {s.locked ? "🔒" : "🔓"}
                  </button>
                  <button
                    title={s.visible ? "Hide" : "Show"}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateShapes([s.id], (x) => ({ ...x, visible: !x.visible }));
                    }}
                    className={`text-xs ${s.visible ? "text-ink/30 opacity-0 group-hover:opacity-100" : "text-ink/70"}`}
                  >
                    {s.visible ? "👁" : "⊘"}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <p className="border-t border-ink/10 px-4 py-2 text-xs text-ink/45">Top sews first. Drag to change the order.</p>
    </div>
  );
}
