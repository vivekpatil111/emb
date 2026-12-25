// Lettering: render text with the browser's font engine at high resolution,
// trace the glyph outlines, and return them as fill rings in mm. Works with
// any font the browser can load. Browser-only (uses canvas and FontFace).

import { traceContours } from "./autodigitize";
import { applyMat, bboxOf, ringArea, simplifyRing, smoothRing, type Ring } from "./geometry";
import type { TextSpec } from "./design";

/** Capital height in pixels used for tracing; ~0.08 mm detail at 10 mm. */
const CAP_PX = 130;

const fontCss = (s: Pick<TextSpec, "bold" | "italic" | "font">, px: number) =>
  `${s.italic ? "italic " : ""}${s.bold ? 700 : 400} ${px}px ${s.font}`;

const loads = new Map<string, Promise<unknown>>();

/** Make sure the font face is downloaded before measuring/drawing with it. */
export function ensureFont(s: Pick<TextSpec, "bold" | "italic" | "font">): Promise<unknown> {
  const key = fontCss(s, 100);
  let p = loads.get(key);
  if (!p) {
    p = document.fonts.load(key, "AaBbHgQ").catch(() => undefined);
    loads.set(key, p);
  }
  return p;
}

/** Outline rings of the text, centred on (0,0) and then placed by spec.matrix. */
export function textRings(spec: TextSpec): Ring[] {
  const lines = spec.value.split("\n");
  if (!spec.value.trim()) return [];
  const k = CAP_PX / spec.height; // px per mm

  const probe = document.createElement("canvas").getContext("2d")!;
  probe.font = fontCss(spec, 100);
  const capRatio = probe.measureText("H").actualBoundingBoxAscent / 100 || 0.7;
  const fontPx = CAP_PX / capRatio;
  const font = fontCss(spec, fontPx);
  probe.font = font;

  const lsPx = spec.letterSpacing * k;
  const lineWidth = (t: string) => {
    let w = 0;
    for (const ch of t) w += probe.measureText(ch).width + lsPx;
    return Math.max(0, w - lsPx);
  };
  // Measure the whole line once for kerning when there is no extra spacing.
  const widths = lines.map((t) => (lsPx ? lineWidth(t) : probe.measureText(t).width));
  const maxW = Math.max(1, ...widths);
  const advance = CAP_PX * spec.lineSpacing;
  const pad = Math.ceil(fontPx * 0.6);
  const W = Math.ceil(maxW + pad * 2);
  const H = Math.ceil(advance * (lines.length - 1) + fontPx * 1.4 + pad * 2);
  if (W * H > 40e6) return []; // absurdly long text; refuse rather than hang

  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.font = font;
  ctx.fillStyle = "#000";
  ctx.textBaseline = "alphabetic";
  lines.forEach((t, i) => {
    const y = pad + fontPx + i * advance;
    let x = pad;
    if (spec.align === "center") x = pad + (maxW - widths[i]) / 2;
    else if (spec.align === "right") x = pad + maxW - widths[i];
    if (!lsPx) ctx.fillText(t, x, y);
    else
      for (const ch of t) {
        ctx.fillText(ch, x, y);
        x += ctx.measureText(ch).width + lsPx;
      }
  });

  const data = ctx.getImageData(0, 0, W, H).data;
  const mask = new Uint8Array(W * H);
  for (let i = 0; i < mask.length; i++) mask[i] = data[i * 4 + 3] > 127 ? 1 : 0;

  let rings = traceContours(mask, W, H)
    .map((r) => r.map(([x, y]) => [x / k, y / k] as [number, number]))
    .map((r) => simplifyRing(smoothRing(r, 1, 1), 0.03))
    .filter((r) => r.length >= 3 && Math.abs(ringArea(r)) > 0.04);
  if (!rings.length) return [];

  // Centre on the origin, then place.
  const b = bboxOf(rings);
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  rings = rings.map((r) => r.map(([x, y]) => applyMat(spec.matrix, [x - cx, y - cy])));
  // Largest ring first so "first ring is the outline" holds for tools that care.
  return rings.sort((p, q) => Math.abs(ringArea(q)) - Math.abs(ringArea(p)));
}
