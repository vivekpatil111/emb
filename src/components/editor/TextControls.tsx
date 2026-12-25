"use client";

import { useEffect, useRef, useState } from "react";
import type { FillShape, Shape, TextSpec } from "@/lib/embroidery/design";
import { ensureFont, textRings } from "@/lib/embroidery/lettering";
import { FONTS } from "./fonts";
import { Segmented, Slider, Toggle } from "./ui";

/** Rebuild a text shape's outlines after its spec changed. */
export async function regenerateText(shape: FillShape, patch: Partial<TextSpec>): Promise<FillShape | null> {
  if (!shape.text) return null;
  const text = { ...shape.text, ...patch };
  await ensureFont(text);
  const rings = textRings(text);
  // Empty text keeps the old outline so the shape stays selectable.
  return { ...shape, text, rings: rings.length ? rings : shape.rings, name: text.value.trim() ? `Text: ${text.value.split("\n")[0].slice(0, 24)}` : shape.name };
}

export default function TextControls({ shape, apply }: { shape: FillShape & { text: TextSpec }; apply: (id: string, fn: (s: Shape) => Shape) => void }) {
  const spec = shape.text;
  const [draft, setDraft] = useState(spec.value);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);
  const shapeRef = useRef(shape);
  useEffect(() => {
    shapeRef.current = shape;
  });

  // A different shape (or undo) replaced the text: show it.
  const [lastValue, setLastValue] = useState(spec.value);
  const [lastId, setLastId] = useState(shape.id);
  if (lastValue !== spec.value || lastId !== shape.id) {
    setLastValue(spec.value);
    setLastId(shape.id);
    setDraft(spec.value);
  }

  const change = async (patch: Partial<TextSpec>) => {
    const n = ++seq.current;
    setBusy(true);
    const next = await regenerateText(shapeRef.current, patch);
    setBusy(false);
    if (!next || n !== seq.current) return; // a newer edit won
    apply(shape.id, (s) => (s.kind === "fill" ? { ...s, text: next.text, rings: next.rings, name: next.name } : s));
  };

  // Commit typing after a short pause.
  useEffect(() => {
    if (draft === spec.value) return;
    const t = setTimeout(() => change({ value: draft }), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  return (
    <div className="space-y-4">
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={Math.min(4, draft.split("\n").length + 1)}
        placeholder="Type your text"
        className="w-full resize-none rounded-lg border border-ink/15 bg-white px-2.5 py-2 text-base outline-none focus:border-coral"
        style={{ fontFamily: spec.font, fontWeight: spec.bold ? 700 : 400, fontStyle: spec.italic ? "italic" : "normal" }}
        data-text-input
      />
      <label className="block space-y-1.5">
        <span className="flex items-center justify-between text-sm font-medium">
          Font {busy && <span className="text-xs font-normal text-ink/40">updating…</span>}
        </span>
        <select
          value={spec.font}
          onChange={(e) => change({ font: e.target.value })}
          className="w-full rounded-lg border border-ink/15 bg-white px-2 py-1.5 text-sm outline-none focus:border-coral"
        >
          {(["Sans", "Block", "Serif", "Script"] as const).map((k) => (
            <optgroup key={k} label={k}>
              {FONTS.filter((f) => f.kind === k).map((f) => (
                <option key={f.label} value={f.family}>
                  {f.label}
                </option>
              ))}
            </optgroup>
          ))}
          {!FONTS.some((f) => f.family === spec.font) && <option value={spec.font}>{spec.font}</option>}
        </select>
      </label>
      <Slider
        label="Letter height"
        value={spec.height}
        min={5}
        max={80}
        step={0.5}
        unit=" mm"
        hint={spec.height < 7 ? "Fill lettering under 7 mm may lose detail" : "Height of a capital letter"}
        onChange={(v) => change({ height: v })}
      />
      <div className="grid grid-cols-2 gap-3">
        <Toggle label="Bold" checked={spec.bold} onChange={(v) => change({ bold: v })} />
        <Toggle label="Italic" checked={spec.italic} onChange={(v) => change({ italic: v })} />
      </div>
      <Slider label="Letter spacing" value={spec.letterSpacing} min={-2} max={10} step={0.1} unit=" mm" onChange={(v) => change({ letterSpacing: v })} />
      {spec.value.includes("\n") && (
        <>
          <Slider label="Line spacing" value={spec.lineSpacing} min={1.1} max={3} step={0.05} unit="×" onChange={(v) => change({ lineSpacing: v })} />
          <Segmented
            value={spec.align}
            options={[
              ["left", "Left"],
              ["center", "Centre"],
              ["right", "Right"],
            ]}
            onChange={(v) => change({ align: v })}
          />
        </>
      )}
    </div>
  );
}
