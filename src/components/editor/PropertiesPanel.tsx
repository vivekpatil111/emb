"use client";

import { useMemo } from "react";
import {
  HOOPS,
  shapeBox,
  type Backdrop,
  type ColumnShape,
  type FillPattern,
  transformShape,
  type FillShape,
  type HoopId,
  type OutlineShape,
  type Shape,
} from "@/lib/embroidery/design";
import { scaleAbout, translate, unionBox, type Box } from "@/lib/embroidery/geometry";
import { DEFAULT_FILL, DEFAULT_OUTLINE, newId, type UnderlayType } from "@/lib/embroidery/design";
import { BROTHER_THREADS, nearestBrother } from "@/lib/embroidery/formats/pes";
import type { DigitizeResult } from "@/lib/embroidery/types";
import { smoothShape } from "@/lib/embroidery/shapes";
import { autoAngle, toColumn } from "@/lib/embroidery/smartstitch";
import type { QualityIssue } from "@/lib/embroidery/quality";
import TextControls from "./TextControls";
import { NumberField, Section, Segmented, Slider, Toggle } from "./ui";
import type { DesignStore } from "./useDesign";

export function designWarnings(plan: DigitizeResult, hoop: HoopId): string[] {
  const s = plan.stats;
  const out: string[] = [];
  if (!plan.stitches.length) return out;
  const h = HOOPS[hoop];
  const fits = (s.widthMm <= h.w && s.heightMm <= h.h) || (s.widthMm <= h.h && s.heightMm <= h.w);
  if (!fits) out.push(`The design (${s.widthMm.toFixed(0)} × ${s.heightMm.toFixed(0)} mm) is bigger than the ${h.w} × ${h.h} mm hoop.`);
  if (s.trims > 150) out.push(`${s.trims} trims: many small separate areas. Use fewer colours or more clean-up when auto digitizing.`);
  if (s.stitchCount > 60000) out.push(`${s.stitchCount.toLocaleString()} stitches will take a long time to sew.`);
  return out;
}

interface PanelProps {
  store: DesignStore;
  plan: DigitizeResult;
  onEditPoints: () => void;
  onCutHole: (id: string) => void;
  onAddBackdrop: () => void;
  onNotice?: (message: string) => void;
  issues?: QualityIssue[];
  showIssues?: boolean;
  onShowIssues?: (v: boolean) => void;
}

function BackdropControls({ bd, onChange, onAdd }: { bd: Backdrop | null | undefined; onChange: (b: Backdrop | null) => void; onAdd: () => void }) {
  if (!bd)
    return (
      <div className="space-y-2">
        <p className="text-xs text-ink/50">Place an image under your design to trace it by hand or with Click to stitch.</p>
        <button onClick={onAdd} className="w-full rounded-lg border border-ink/15 py-1.5 text-sm hover:bg-ink/5">Add tracing image</button>
      </div>
    );
  return (
    <div className="space-y-3">
      <Toggle label="Show image" checked={bd.visible} onChange={(v) => onChange({ ...bd, visible: v })} />
      <Slider label="Opacity" value={Math.round(bd.opacity * 100)} min={10} max={100} step={5} unit="%" onChange={(v) => onChange({ ...bd, opacity: v / 100 })} />
      <Slider
        label="Image width"
        value={Math.round(bd.w)}
        min={10}
        max={400}
        step={1}
        unit=" mm"
        onChange={(v) => {
          const k = v / bd.w;
          const cx = bd.x + bd.w / 2;
          const cy = bd.y + bd.h / 2;
          onChange({ ...bd, w: v, h: bd.h * k, x: cx - v / 2, y: cy - (bd.h * k) / 2 });
        }}
      />
      <div className="grid grid-cols-2 gap-2 text-sm">
        <button onClick={onAdd} className="rounded-lg border border-ink/15 py-1.5 hover:bg-ink/5">Replace</button>
        <button onClick={() => onChange(null)} className="rounded-lg border border-red-200 py-1.5 text-red-700 hover:bg-red-50">Remove</button>
      </div>
    </div>
  );
}

type AlignKey = "left" | "hcenter" | "right" | "top" | "vcenter" | "bottom";
const ALIGN: [AlignKey, string][] = [
  ["left", "⇤ Left"],
  ["hcenter", "↔ Centre"],
  ["right", "Right ⇥"],
  ["top", "⤒ Top"],
  ["vcenter", "↕ Middle"],
  ["bottom", "Bottom ⤓"],
];

export default function PropertiesPanel({ store, plan, onEditPoints, onCutHole, onAddBackdrop, onNotice, issues = [], showIssues = false, onShowIssues }: PanelProps) {
  const { design, selected, update, updateShapes, setSelection } = store;
  const ids = selected.map((s) => s.id);
  const fills = selected.filter((s): s is FillShape => s.kind === "fill");
  const outlines = selected.filter((s): s is OutlineShape => s.kind === "outline");
  const columns = selected.filter((s): s is ColumnShape => s.kind === "column");
  const designColors = useMemo(() => [...new Set(design.shapes.map((s) => s.color.toLowerCase()))], [design.shapes]);

  if (!selected.length) {
    const warnings = designWarnings(plan, design.hoop);
    const st = plan.stats;
    return (
      <div>
        <Section title="Design">
          <label className="block text-sm">
            <span className="font-medium">Name</span>
            <input
              value={design.name}
              onChange={(e) => update((d) => ({ ...d, name: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-ink/15 bg-white px-2.5 py-1.5 outline-none focus:border-coral"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium">Hoop</span>
            <select
              value={design.hoop}
              onChange={(e) => update((d) => ({ ...d, hoop: e.target.value as HoopId }))}
              className="mt-1 w-full rounded-lg border border-ink/15 bg-white px-2 py-1.5 outline-none focus:border-coral"
            >
              {Object.entries(HOOPS).map(([id, h]) => (
                <option key={id} value={id}>
                  {h.label}
                </option>
              ))}
            </select>
          </label>
        </Section>
        <Section title="Tracing image">
          <BackdropControls bd={design.backdrop} onChange={(b) => update((d) => ({ ...d, backdrop: b }))} onAdd={onAddBackdrop} />
        </Section>
        {plan.stitches.length > 0 && (
          <Section title="Summary">
            <dl className="grid grid-cols-2 gap-y-1.5 text-sm">
              <dt className="text-ink/55">Size</dt>
              <dd className="text-right tabular-nums">{st.widthMm.toFixed(1)} × {st.heightMm.toFixed(1)} mm</dd>
              <dt className="text-ink/55">Stitches</dt>
              <dd className="text-right tabular-nums">{st.stitchCount.toLocaleString()}</dd>
              <dt className="text-ink/55">Colour changes</dt>
              <dd className="text-right tabular-nums">{st.colorChanges}</dd>
              <dt className="text-ink/55">Trims</dt>
              <dd className="text-right tabular-nums">{st.trims}</dd>
              <dt className="text-ink/55">Sew time</dt>
              <dd className="text-right tabular-nums">≈ {Math.max(1, Math.round(st.stitchCount / 700 + st.colorChanges * 0.5))} min</dd>
            </dl>
            {warnings.map((w) => (
              <p key={w} className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">⚠ {w}</p>
            ))}
          </Section>
        )}
        {plan.stitches.length > 0 && (
          <Section
            title="Quality check"
            action={
              issues.length ? (
                <button onClick={() => onShowIssues?.(!showIssues)} className={`rounded px-1.5 py-0.5 text-xs font-medium ${showIssues ? "bg-red-600 text-white" : "text-red-700 hover:bg-red-50"}`}>
                  {showIssues ? "Hide marks" : "Show on design"}
                </button>
              ) : undefined
            }
          >
            {issues.length === 0 ? (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-900">✓ No sewing problems found: no dense spots, satin widths are fine, no tiny shapes.</p>
            ) : (
              <ul className="space-y-2">
                {issues.map((it) => (
                  <li key={it.kind} className="rounded-lg border border-red-200 bg-red-50/60 px-3 py-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-red-800">{it.title}</span>
                      {it.shapeIds.length > 0 && (
                        <button
                          onClick={() => {
                            setSelection(it.shapeIds);
                            onShowIssues?.(true);
                          }}
                          className="shrink-0 rounded px-1.5 py-0.5 font-medium text-red-700 hover:bg-red-100"
                        >
                          Select {it.shapeIds.length > 1 ? `(${it.shapeIds.length})` : ""}
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-ink/65">{it.advice}</p>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}
        {plan.threads.length > 0 && (
          <Section title="Thread order">
            <ol className="space-y-1.5">
              {plan.threads.map((t, i) => (
                <li key={i} className="flex items-center gap-3 text-sm">
                  <span className="w-4 text-right tabular-nums text-ink/40">{i + 1}</span>
                  <span className="h-5 w-5 rounded-full border border-ink/15" style={{ background: t.hex }} />
                  <span className="min-w-0 flex-1">
                    <span className="font-mono text-xs uppercase text-ink/70">{t.hex}</span>
                    <span className="block truncate text-xs text-ink/45">Brother: {BROTHER_THREADS[nearestBrother(t)].name}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Section>
        )}
      </div>
    );
  }

  const one = selected.length === 1 ? selected[0] : null;
  let box: Box | null = null;
  for (const s of selected) box = unionBox(box, shapeBox(s));
  const b = box!;
  const locked = selected.some((s) => s.locked);
  const setFill = (patch: Partial<FillShape["fill"]>) =>
    updateShapes(fills.map((s) => s.id), (s) => (s.kind === "fill" ? { ...s, fill: { ...s.fill, ...patch } } : s));
  const setColumn = (patch: Partial<ColumnShape["column"]>) =>
    updateShapes(columns.map((s) => s.id), (s) => (s.kind === "column" ? { ...s, column: { ...s.column, ...patch } } : s));
  const setOutline = (patch: Partial<OutlineShape["outline"]>) =>
    updateShapes(outlines.map((s) => s.id), (s) => (s.kind === "outline" ? { ...s, outline: { ...s.outline, ...patch } } : s));
  const transformAll = (m: Parameters<typeof transformShape>[1]) => updateShapes(ids, (s) => (s.locked ? s : transformShape(s, m)));

  // Grouped shapes align as one unit.
  const units = (() => {
    const m = new Map<string, Shape[]>();
    for (const s of selected) {
      const k = s.group ?? s.id;
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return [...m.values()].map((list) => {
      let ub: Box | null = null;
      for (const s of list) ub = unionBox(ub, shapeBox(s));
      return { ids: new Set(list.map((s) => s.id)), box: ub! };
    });
  })();
  const grouped = units.length === 1;
  const moveUnits = (delta: (u: (typeof units)[number]) => [number, number]) => {
    const moves = new Map<string, [number, number]>();
    for (const u of units) for (const id of u.ids) moves.set(id, delta(u));
    updateShapes(ids, (s) => {
      const d = moves.get(s.id);
      return d && !s.locked && (d[0] || d[1]) ? transformShape(s, translate(d[0], d[1])) : s;
    });
  };
  const align = (k: AlignKey) =>
    moveUnits(({ box: u }) => {
      switch (k) {
        case "left": return [b.minX - u.minX, 0];
        case "hcenter": return [(b.minX + b.maxX) / 2 - (u.minX + u.maxX) / 2, 0];
        case "right": return [b.maxX - u.maxX, 0];
        case "top": return [0, b.minY - u.minY];
        case "vcenter": return [0, (b.minY + b.maxY) / 2 - (u.minY + u.maxY) / 2];
        case "bottom": return [0, b.maxY - u.maxY];
      }
    });
  const distribute = (axis: 0 | 1) => {
    if (units.length < 3) return;
    const lo = (u: Box) => (axis ? u.minY : u.minX);
    const hi = (u: Box) => (axis ? u.maxY : u.maxX);
    const sorted = [...units].sort((p, q) => lo(p.box) - lo(q.box));
    const total = sorted.reduce((t, u) => t + hi(u.box) - lo(u.box), 0);
    const gap = (hi(b) - lo(b) - total) / (sorted.length - 1);
    const target = new Map<(typeof units)[number], number>();
    let pos = lo(b);
    for (const u of sorted) {
      target.set(u, pos - lo(u.box));
      pos += hi(u.box) - lo(u.box) + gap;
    }
    moveUnits((u) => (axis ? [0, target.get(u)!] : [target.get(u)!, 0]));
  };
  const group = () => {
    const g = newId();
    updateShapes(ids, (s) => ({ ...s, group: g }));
  };
  const ungroup = () => {
    const groups = new Set(selected.map((s) => s.group).filter(Boolean));
    store.update((d) => ({ ...d, shapes: d.shapes.map((s) => (s.group && groups.has(s.group) ? { ...s, group: undefined } : s)) }));
  };

  const convert = (to: "fill" | "outline") => {
    updateShapes(ids, (s): Shape => {
      if (s.kind === to || s.kind === "column") return s;
      if (s.kind === "fill")
        return { id: s.id, name: s.name, color: s.color, visible: s.visible, locked: s.locked, group: s.group, kind: "outline", path: s.rings[0], closed: true, outline: { ...DEFAULT_OUTLINE } };
      if (!s.closed) return s;
      return { id: s.id, name: s.name, color: s.color, visible: s.visible, locked: s.locked, group: s.group, kind: "fill", rings: [s.path], fill: { ...DEFAULT_FILL, angle: autoAngle([s.path]) ?? DEFAULT_FILL.angle } };
    });
  };

  return (
    <div>
      <Section title={one ? "Shape" : `${selected.length} shapes`}>
        {one && (
          <input
            value={one.name}
            onChange={(e) => updateShapes([one.id], (s) => ({ ...s, name: e.target.value }))}
            className="w-full rounded-lg border border-ink/15 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-coral"
          />
        )}
        <div className="grid grid-cols-2 gap-2">
          <NumberField label="X" unit="mm" value={b.minX} onChange={(v) => transformAll(translate(v - b.minX, 0))} />
          <NumberField label="Y" unit="mm" value={b.minY} onChange={(v) => transformAll(translate(0, v - b.minY))} />
          <NumberField label="W" unit="mm" value={b.maxX - b.minX} onChange={(v) => v > 0.5 && transformAll(scaleAbout(v / (b.maxX - b.minX || 1), 1, b.minX, b.minY))} />
          <NumberField label="H" unit="mm" value={b.maxY - b.minY} onChange={(v) => v > 0.5 && transformAll(scaleAbout(1, v / (b.maxY - b.minY || 1), b.minX, b.minY))} />
        </div>
        {locked && <p className="text-xs text-ink/50">Locked shapes can&apos;t be moved or resized.</p>}
      </Section>

      <Section title="Thread colour">
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={selected[0].color}
            onChange={(e) => updateShapes(ids, (s) => ({ ...s, color: e.target.value }))}
            className="h-9 w-12 cursor-pointer rounded border border-ink/15 bg-white p-0.5"
          />
          <div className="min-w-0 text-sm">
            <div className="font-mono text-xs uppercase">{selected[0].color}</div>
            <div className="truncate text-xs text-ink/50">
              Brother: {BROTHER_THREADS[nearestBrother({ r: parseInt(selected[0].color.slice(1, 3), 16), g: parseInt(selected[0].color.slice(3, 5), 16), b: parseInt(selected[0].color.slice(5, 7), 16), hex: selected[0].color })].name}
            </div>
          </div>
        </div>
        {designColors.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {designColors.map((c) => (
              <button key={c} title={c} onClick={() => updateShapes(ids, (s) => ({ ...s, color: c }))} className="h-6 w-6 rounded-full border border-ink/15 transition hover:scale-110" style={{ background: c }} />
            ))}
          </div>
        )}
      </Section>

      {one?.kind === "fill" && one.text && !one.locked && (
        <Section title="Text">
          <TextControls shape={one as FillShape & { text: NonNullable<FillShape["text"]> }} apply={(id, fn) => updateShapes([id], fn)} />
        </Section>
      )}

      <Section title="Stitch type">
        {one && one.kind !== "column" && !(one.kind === "fill" && one.text) && (
          <Segmented
            value={one.kind}
            options={[
              ["fill", "Fill"],
              ["outline", "Outline"],
            ]}
            onChange={(v) => convert(v as "fill" | "outline")}
          />
        )}
        {fills.length > 0 && (
          <div className="space-y-4">
            {!one && <p className="text-xs font-medium text-ink/50">Fill ({fills.length})</p>}
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Pattern</span>
              <select
                value={fills[0].fill.pattern ?? "tatami"}
                onChange={(e) => setFill({ pattern: e.target.value as FillPattern })}
                className="w-full rounded-lg border border-ink/15 bg-white px-2 py-1.5 text-sm outline-none focus:border-coral"
              >
                <option value="tatami">Tatami (smooth, hides needle points)</option>
                <option value="brick">Brick</option>
                <option value="diagonal">Diagonal lines</option>
                <option value="random">Random (soft, no pattern)</option>
                <option value="satin">Satin fill (long, shiny; small areas only)</option>
              </select>
            </label>
            <Slider label="Fill angle" value={fills[0].fill.angle} min={0} max={179} step={1} unit="°" onChange={(v) => setFill({ angle: v })} />
            <button
              onClick={() =>
                updateShapes(
                  fills.map((f) => f.id),
                  (x) => {
                    if (x.kind !== "fill") return x;
                    const ang = autoAngle(x.rings);
                    return ang === null ? x : { ...x, fill: { ...x.fill, angle: ang } };
                  },
                )
              }
              title="Point the rows along each shape's length (round shapes keep their angle)"
              className="-mt-2 w-full rounded-lg border border-ink/15 py-1.5 text-sm hover:bg-ink/5"
            >
              Follow shape direction
            </button>
            <Slider label="Row spacing" value={fills[0].fill.density} min={0.3} max={1.5} step={0.05} unit=" mm" hint="Smaller is denser; 0.4–0.5 mm suits most fabric" onChange={(v) => setFill({ density: v })} />
            {fills[0].fill.pattern !== "satin" && (
              <Slider label="Stitch length" value={fills[0].fill.stitchLength} min={2} max={7} step={0.5} unit=" mm" onChange={(v) => setFill({ stitchLength: v })} />
            )}
            <Slider label="Pull compensation" value={fills[0].fill.pullComp ?? 0} min={0} max={0.6} step={0.05} unit=" mm" hint="Stretches stitches so the fabric pulling in leaves no gaps; 0.2 mm suits most fabric" onChange={(v) => setFill({ pullComp: v })} />
            <div className="space-y-1.5">
              <p className="text-sm font-medium">Underlay</p>
              <Segmented
                value={fills[0].fill.underlay ? (fills[0].fill.underlayType ?? "tatami") : "none"}
                options={[
                  ["none", "None"],
                  ["edge", "Edge"],
                  ["tatami", "Tatami"],
                  ["edge+tatami", "Both"],
                ]}
                onChange={(v) => setFill(v === "none" ? { underlay: false } : { underlay: true, underlayType: v as UnderlayType })}
              />
              <p className="text-xs text-ink/50">Edge keeps outlines crisp; tatami lifts the fill. Both suits most fills over 1 cm.</p>
            </div>
          </div>
        )}
        {columns.length > 0 && (
          <div className="space-y-4">
            {!one && <p className="text-xs font-medium text-ink/50">Satin column ({columns.length})</p>}
            <Slider label="Stitch spacing" value={columns[0].column.density} min={0.25} max={1} step={0.05} unit=" mm" hint="Distance between satin stitches; 0.35–0.45 mm is typical" onChange={(v) => setColumn({ density: v })} />
            <Slider label="Pull compensation" value={columns[0].column.pullComp ?? 0} min={0} max={0.6} step={0.05} unit=" mm" hint="Stretches stitches so the fabric pulling in leaves no gaps; 0.2 mm suits most fabric" onChange={(v) => setColumn({ pullComp: v })} />
            <Toggle label="Underlay" checked={columns[0].column.underlay} onChange={(v) => setColumn({ underlay: v })} />
          </div>
        )}
        {outlines.length > 0 && (
          <div className="space-y-4">
            {!one && <p className="text-xs font-medium text-ink/50">Outline ({outlines.length})</p>}
            <Segmented
              value={outlines[0].outline.style}
              options={[
                ["satin", "Satin"],
                ["zigzag", "Zigzag"],
                ["estitch", "E-stitch"],
              ]}
              onChange={(v) => setOutline({ style: v })}
            />
            <Segmented
              value={outlines[0].outline.style}
              options={[
                ["run", "Run"],
                ["triple", "Triple run"],
              ]}
              onChange={(v) => setOutline({ style: v })}
            />
            {outlines[0].outline.style !== "run" && outlines[0].outline.style !== "triple" ? (
              <>
                {outlines[0].outline.style !== "satin" && (
                  <Slider label="Stitch spacing" value={outlines[0].outline.spacing ?? 1.5} min={0.5} max={5} step={0.1} unit=" mm" onChange={(v) => setOutline({ spacing: v })} />
                )}
                <Slider label="Width" value={outlines[0].outline.width} min={0.8} max={7} step={0.1} unit=" mm" onChange={(v) => setOutline({ width: v })} />
                {outlines[0].outline.style === "satin" && (
                  <Slider label="Pull compensation" value={outlines[0].outline.pullComp ?? 0} min={0} max={0.6} step={0.05} unit=" mm" hint="Stretches stitches so the fabric pulling in leaves no gaps; 0.2 mm suits most fabric" onChange={(v) => setOutline({ pullComp: v })} />
                )}
                <div className="space-y-1.5">
                  <p className="text-sm font-medium">Position on the line</p>
                  <Segmented
                    value={outlines[0].outline.side}
                    options={[
                      [1, "Left"],
                      [0, "Centre"],
                      [-1, "Right"],
                    ]}
                    onChange={(v) => setOutline({ side: v })}
                  />
                </div>
              </>
            ) : (
              <Slider label="Stitch length" value={outlines[0].outline.runLength} min={1} max={5} step={0.1} unit=" mm" onChange={(v) => setOutline({ runLength: v })} />
            )}
          </div>
        )}
      </Section>

      {one && !one.locked && (
        <Section title="Edit">
          <div className="grid grid-cols-2 gap-2 text-sm">
            {one.kind === "fill" && one.text ? (
              <button
                onClick={() => updateShapes([one.id], (s) => (s.kind === "fill" ? { ...s, text: undefined } : s))}
                title="Turn the lettering into a normal shape so you can edit its points (the text can no longer be retyped)"
                className="col-span-2 rounded-lg border border-ink/15 py-1.5 hover:bg-ink/5"
              >
                Convert text to shape
              </button>
            ) : (
              <button onClick={onEditPoints} className="col-span-2 rounded-lg border border-ink/15 py-1.5 hover:bg-ink/5">Edit points (R)</button>
            )}
            {one.kind !== "column" && !(one.kind === "fill" && one.text) && (
              <button onClick={() => updateShapes([one.id], smoothShape)} className="rounded-lg border border-ink/15 py-1.5 hover:bg-ink/5">Smooth</button>
            )}
            {one.kind === "fill" && !one.text && (
              <button
                onClick={() => {
                  const col = toColumn(one, one.fill.pullComp ?? 0.2);
                  if (col) updateShapes([one.id], () => col);
                  else onNotice?.("This shape can't be a satin column: it is wider than 6.5 mm, branched, or has holes.");
                }}
                title="Sew this shape as a satin column that turns with it"
                className="col-span-2 rounded-lg border border-ink/15 py-1.5 hover:bg-ink/5"
              >
                Convert to satin column
              </button>
            )}
            {one.kind === "fill" && !one.text && (
              <button onClick={() => onCutHole(one.id)} className="rounded-lg border border-ink/15 py-1.5 hover:bg-ink/5">Cut a hole</button>
            )}
            {one.kind === "fill" && !one.text && one.rings.length > 1 && (
              <button onClick={() => updateShapes([one.id], (s) => (s.kind === "fill" ? { ...s, rings: [s.rings[0]] } : s))} className="col-span-2 rounded-lg border border-ink/15 py-1.5 hover:bg-ink/5">
                Remove holes ({one.rings.length - 1})
              </button>
            )}
          </div>
        </Section>
      )}

      {selected.length > 1 && !locked && (
        <Section title="Align">
          <div className="grid grid-cols-3 gap-1.5 text-xs">
            {ALIGN.map(([key, label]) => (
              <button key={key} onClick={() => align(key)} className="rounded-lg border border-ink/15 py-1.5 hover:bg-ink/5">
                {label}
              </button>
            ))}
          </div>
          {selected.length > 2 && (
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              <button onClick={() => distribute(0)} className="rounded-lg border border-ink/15 py-1.5 hover:bg-ink/5">Space evenly ↔</button>
              <button onClick={() => distribute(1)} className="rounded-lg border border-ink/15 py-1.5 hover:bg-ink/5">Space evenly ↕</button>
            </div>
          )}
        </Section>
      )}

      <Section title="Arrange">
        <div className="grid grid-cols-2 gap-2 text-sm">
          {selected.length > 1 && !grouped && (
            <button onClick={group} className="col-span-2 rounded-lg border border-ink/15 py-1.5 hover:bg-ink/5">Group (⌘G)</button>
          )}
          {selected.some((s) => s.group) && (
            <button onClick={ungroup} className="col-span-2 rounded-lg border border-ink/15 py-1.5 hover:bg-ink/5">Ungroup (⇧⌘G)</button>
          )}
          <button onClick={() => transformAll(scaleAbout(-1, 1, (b.minX + b.maxX) / 2, 0))} className="rounded-lg border border-ink/15 py-1.5 hover:bg-ink/5">Flip ↔</button>
          <button onClick={() => transformAll(scaleAbout(1, -1, 0, (b.minY + b.maxY) / 2))} className="rounded-lg border border-ink/15 py-1.5 hover:bg-ink/5">Flip ↕</button>
          <button onClick={() => transformAll(translate(-(b.minX + b.maxX) / 2, -(b.minY + b.maxY) / 2))} className="col-span-2 rounded-lg border border-ink/15 py-1.5 hover:bg-ink/5">Centre in hoop</button>
          <button onClick={() => store.duplicateShapes(ids)} className="rounded-lg border border-ink/15 py-1.5 hover:bg-ink/5">Duplicate</button>
          <button onClick={() => store.deleteShapes(ids)} className="rounded-lg border border-red-200 py-1.5 text-red-700 hover:bg-red-50">Delete</button>
        </div>
      </Section>
    </div>
  );
}
