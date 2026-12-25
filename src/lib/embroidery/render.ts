// Draws a stitch plan on a 2D canvas so it reads like thread on fabric.

import type { DigitizeResult } from "./types";

/** Screen transform: screen = design_mm * scale + offset. */
export interface View {
  scale: number;
  ox: number;
  oy: number;
}

export interface RenderOptions {
  /** Draw only the first `limit` stitches (sew-out playback). */
  limit?: number;
  showJumps?: boolean;
  /** Explicit view; when omitted the design is fitted to the canvas. */
  view?: View;
  /** Draw plain lines instead of shaded thread. */
  plain?: boolean;
}

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

export function fitView(d: DigitizeResult, w: number, h: number, pad = 32): View {
  const { minX, minY, maxX, maxY } = d.bounds;
  const bw = Math.max(1, (maxX - minX) / 10);
  const bh = Math.max(1, (maxY - minY) / 10);
  const scale = Math.min((w - pad * 2) / bw, (h - pad * 2) / bh);
  return { scale, ox: w / 2 - ((minX + maxX) / 20) * scale, oy: h / 2 - ((minY + maxY) / 20) * scale };
}

export function renderDesign(ctx: CanvasRenderingContext2D, cssW: number, cssH: number, d: DigitizeResult, o: RenderOptions = {}) {
  const view = o.view ?? fitView(d, cssW, cssH);
  const k = view.scale / 10; // screen px per 0.1 mm
  ctx.save();
  ctx.translate(view.ox, view.oy);
  ctx.scale(k, k);

  const thread = Math.max(3.6, 1.1 / k); // ~0.36 mm, never thinner than ~1px
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const limit = Math.min(o.limit ?? Infinity, d.stitches.length);
  let color = 0;
  let prev: { x: number; y: number } | null = null;
  let path = new Path2D();
  const jumps = new Path2D();
  const flush = () => {
    const hex = d.threads[color]?.hex ?? "#888888";
    if (o.plain) {
      ctx.lineWidth = Math.max(1 / k, thread * 0.4);
      ctx.strokeStyle = hex;
      ctx.stroke(path);
    } else {
      ctx.lineWidth = thread;
      ctx.strokeStyle = shade(hex, -0.18);
      ctx.stroke(path);
      ctx.lineWidth = thread * 0.45;
      ctx.strokeStyle = shade(hex, 0.12);
      ctx.stroke(path);
    }
    path = new Path2D();
  };

  for (let i = 0; i < limit; i++) {
    const s = d.stitches[i];
    if (s.cmd === "color") {
      flush();
      color++;
      continue;
    }
    if (s.cmd === "stitch") {
      if (prev) {
        path.moveTo(prev.x, prev.y);
        path.lineTo(s.x, s.y);
      }
      prev = s;
    } else if (s.cmd === "jump") {
      if (prev) {
        jumps.moveTo(prev.x, prev.y);
        jumps.lineTo(s.x, s.y);
      }
      prev = s;
    }
  }
  flush();

  if (o.showJumps) {
    ctx.setLineDash([6 / k, 6 / k]);
    ctx.lineWidth = 1 / k;
    ctx.strokeStyle = "rgba(120,120,140,0.7)";
    ctx.stroke(jumps);
    ctx.setLineDash([]);
  }

  if (o.limit !== undefined && prev && limit < d.stitches.length) {
    ctx.fillStyle = "#ff5a36";
    ctx.beginPath();
    ctx.arc(prev.x, prev.y, 6 / k, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
