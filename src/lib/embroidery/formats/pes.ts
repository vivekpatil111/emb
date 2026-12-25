// Brother PES (version 1) writer.
//
// A PES file is a small PES header followed by a PEC section. Brother
// machines sew from the PEC section (stitches, colour stops, trims, the
// Brother thread palette and the small monochrome previews shown on the
// machine's screen), so the PES part here is the minimal valid v1 header
// that declares no editable objects.

import type { DigitizeResult, Thread } from "../types";

/** Brother PEC thread palette, index 1..61 (index 0 is unused). */
export const BROTHER_THREADS: { name: string; rgb: [number, number, number] }[] = [
  { name: "Unknown", rgb: [0, 0, 0] },
  { name: "Prussian Blue", rgb: [14, 31, 124] },
  { name: "Blue", rgb: [10, 85, 163] },
  { name: "Teal Green", rgb: [48, 135, 119] },
  { name: "Cornflower Blue", rgb: [75, 107, 175] },
  { name: "Red", rgb: [237, 23, 31] },
  { name: "Reddish Brown", rgb: [209, 92, 0] },
  { name: "Magenta", rgb: [145, 54, 151] },
  { name: "Light Lilac", rgb: [228, 154, 203] },
  { name: "Lilac", rgb: [145, 95, 172] },
  { name: "Mint Green", rgb: [157, 214, 125] },
  { name: "Deep Gold", rgb: [232, 169, 0] },
  { name: "Orange", rgb: [254, 186, 53] },
  { name: "Yellow", rgb: [255, 255, 0] },
  { name: "Lime Green", rgb: [112, 188, 31] },
  { name: "Brass", rgb: [186, 152, 0] },
  { name: "Silver", rgb: [168, 168, 168] },
  { name: "Russet Brown", rgb: [125, 111, 0] },
  { name: "Cream Brown", rgb: [255, 255, 179] },
  { name: "Pewter", rgb: [79, 85, 86] },
  { name: "Black", rgb: [0, 0, 0] },
  { name: "Ultramarine", rgb: [11, 61, 145] },
  { name: "Royal Purple", rgb: [119, 1, 118] },
  { name: "Dark Gray", rgb: [41, 49, 51] },
  { name: "Dark Brown", rgb: [42, 19, 1] },
  { name: "Deep Rose", rgb: [246, 74, 138] },
  { name: "Light Brown", rgb: [178, 118, 36] },
  { name: "Salmon Pink", rgb: [252, 187, 197] },
  { name: "Vermilion", rgb: [254, 55, 15] },
  { name: "White", rgb: [240, 240, 240] },
  { name: "Violet", rgb: [106, 28, 138] },
  { name: "Seacrest", rgb: [168, 221, 196] },
  { name: "Sky Blue", rgb: [37, 132, 187] },
  { name: "Pumpkin", rgb: [254, 179, 67] },
  { name: "Cream Yellow", rgb: [255, 243, 107] },
  { name: "Khaki", rgb: [208, 166, 96] },
  { name: "Clay Brown", rgb: [209, 84, 0] },
  { name: "Leaf Green", rgb: [102, 186, 73] },
  { name: "Peacock Blue", rgb: [19, 74, 70] },
  { name: "Gray", rgb: [135, 135, 135] },
  { name: "Warm Gray", rgb: [216, 204, 198] },
  { name: "Dark Olive", rgb: [67, 86, 7] },
  { name: "Linen", rgb: [253, 217, 222] },
  { name: "Pink", rgb: [249, 147, 188] },
  { name: "Deep Green", rgb: [0, 56, 34] },
  { name: "Lavender", rgb: [178, 175, 212] },
  { name: "Wisteria Violet", rgb: [104, 106, 176] },
  { name: "Beige", rgb: [239, 227, 185] },
  { name: "Carmine", rgb: [247, 56, 102] },
  { name: "Amber Red", rgb: [181, 75, 100] },
  { name: "Olive Green", rgb: [19, 43, 26] },
  { name: "Dark Fuchsia", rgb: [199, 1, 86] },
  { name: "Tangerine", rgb: [254, 158, 50] },
  { name: "Light Blue", rgb: [168, 222, 235] },
  { name: "Emerald Green", rgb: [0, 103, 62] },
  { name: "Purple", rgb: [78, 41, 144] },
  { name: "Moss Green", rgb: [47, 126, 32] },
  { name: "Flesh Pink", rgb: [255, 204, 204] },
  { name: "Harvest Gold", rgb: [255, 217, 17] },
  { name: "Electric Blue", rgb: [9, 91, 166] },
  { name: "Lemon Yellow", rgb: [240, 249, 112] },
  { name: "Fresh Green", rgb: [227, 243, 91] },
];

/** Nearest Brother thread (index into BROTHER_THREADS, never 0). */
export function nearestBrother(t: Thread): number {
  let best = 1;
  let bestD = Infinity;
  for (let i = 1; i < BROTHER_THREADS.length; i++) {
    const [r, g, b] = BROTHER_THREADS[i].rgb;
    // "Redmean" colour distance: cheap and closer to perception than plain RGB.
    const rm = (t.r + r) / 2;
    const d = (2 + rm / 256) * (t.r - r) ** 2 + 4 * (t.g - g) ** 2 + (2 + (255 - rm) / 256) * (t.b - b) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

class Bytes {
  private buf = new Uint8Array(1 << 16);
  length = 0;
  private grow(n: number) {
    if (this.length + n <= this.buf.length) return;
    let size = this.buf.length * 2;
    while (size < this.length + n) size *= 2;
    const next = new Uint8Array(size);
    next.set(this.buf.subarray(0, this.length));
    this.buf = next;
  }
  u8(...vals: number[]) {
    this.grow(vals.length);
    for (const v of vals) this.buf[this.length++] = v & 0xff;
  }
  u16le(v: number) {
    this.u8(v, v >> 8);
  }
  u16be(v: number) {
    this.u8(v >> 8, v);
  }
  u32le(v: number) {
    this.u8(v, v >> 8, v >> 16, v >> 24);
  }
  ascii(s: string) {
    for (let i = 0; i < s.length; i++) this.u8(s.charCodeAt(i) & 0x7f);
  }
  set(at: number, ...vals: number[]) {
    vals.forEach((v, i) => (this.buf[at + i] = v & 0xff));
  }
  bytes() {
    return this.buf.slice(0, this.length);
  }
}

const JUMP_FLAG = 0x10;
const TRIM_FLAG = 0x20;
const LONG_MAX = 2047;

/** One axis of a PEC move: 7-bit short form, or 12-bit long form with flags. */
function encodeAxis(out: Bytes, d: number, flags: number) {
  if (flags === 0 && d >= -63 && d <= 63) {
    out.u8(d & 0x7f);
  } else {
    const v = d & 0x0fff;
    out.u8(0x80 | flags | (v >> 8), v & 0xff);
  }
}

// Thumbnail: 48 x 38 one-bit image, 6 bytes per row, LSB = leftmost pixel.
const TW = 48;
const TH = 38;

function thumbnail(design: DigitizeResult, onlyColor: number | null): Uint8Array {
  const img = new Uint8Array((TW / 8) * TH);
  const set = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= TW || y >= TH) return;
    img[y * 6 + (x >> 3)] |= 1 << (x & 7);
  };
  // Rounded frame, as on Brother machine screens.
  for (let x = 4; x < TW - 4; x++) {
    set(x, 1);
    set(x, TH - 2);
  }
  for (let y = 4; y < TH - 4; y++) {
    set(1, y);
    set(TW - 2, y);
  }
  set(2, 2); set(3, 2); set(2, 3);
  set(TW - 3, 2); set(TW - 4, 2); set(TW - 3, 3);
  set(2, TH - 3); set(3, TH - 3); set(2, TH - 4);
  set(TW - 3, TH - 3); set(TW - 4, TH - 3); set(TW - 3, TH - 4);

  const { minX, minY, maxX, maxY } = design.bounds;
  const s = Math.min((TW - 10) / Math.max(1, maxX - minX), (TH - 10) / Math.max(1, maxY - minY));
  const ox = (TW - (maxX - minX) * s) / 2;
  const oy = (TH - (maxY - minY) * s) / 2;
  let color = 0;
  for (const p of design.stitches) {
    if (p.cmd === "color") color++;
    if (p.cmd !== "stitch" || (onlyColor !== null && color !== onlyColor)) continue;
    set(Math.floor(ox + (p.x - minX) * s), Math.floor(oy + (p.y - minY) * s));
  }
  return img;
}

export function writePES(design: DigitizeResult, label = "LoomIQ"): Uint8Array {
  const out = new Bytes();

  // ---- PES v1 header (no editable objects; machines read the PEC block) ----
  out.ascii("#PES0001");
  const pecOffsetAt = out.length;
  out.u32le(0);
  out.u16le(1); // scale to fit
  out.u16le(1); // hoop: 130 x 180 mm
  out.u16le(0); // number of embroidery objects
  out.u16le(0);
  out.u16le(0);
  const pecStart = out.length;
  out.set(pecOffsetAt, pecStart, pecStart >> 8, pecStart >> 16, pecStart >> 24);

  // ---- PEC header (512 bytes) ----
  const name = label.replace(/[^\x20-\x7e]/g, "").slice(0, 16);
  out.ascii(`LA:${name.padEnd(16, " ")}\r`);
  for (let i = 0; i < 12; i++) out.u8(0x20);
  out.u8(0xff, 0x00);
  out.u8(TW / 8, TH); // thumbnail width in bytes, height in rows
  for (let i = 0; i < 12; i++) out.u8(0x20);
  const colors = design.threads.map(nearestBrother);
  out.u8(Math.max(0, colors.length - 1));
  for (const c of colors) out.u8(c);
  for (let i = 0; i < 0x1cf - colors.length; i++) out.u8(0x20);

  // ---- PEC stitch block ----
  const blockStart = out.length;
  out.u16le(0);
  const graphicsOffsetAt = out.length;
  out.u8(0, 0, 0); // filled in below
  out.u8(0x31, 0xff, 0xf0);
  const { minX, minY, maxX, maxY } = design.bounds;
  out.u16le(maxX - minX);
  out.u16le(maxY - minY);
  out.u16le(0x1e0);
  out.u16le(0x1b0);
  out.u16be(0x9000 | (-minX & 0x0fff));
  out.u16be(0x9000 | (-minY & 0x0fff));

  let cx = 0;
  let cy = 0;
  let colorToggle = 2;

  const move = (x: number, y: number, jump: boolean) => {
    let dx = x - cx;
    let dy = y - cy;
    const step = (sx: number, sy: number) => {
      const flags = jump ? JUMP_FLAG : 0;
      encodeAxis(out, sx, flags);
      encodeAxis(out, sy, flags);
      cx += sx;
      cy += sy;
    };
    while (Math.abs(dx) > LONG_MAX || Math.abs(dy) > LONG_MAX) {
      const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / LONG_MAX);
      step(Math.round(dx / n), Math.round(dy / n));
      dx = x - cx;
      dy = y - cy;
    }
    step(dx, dy);
  };

  for (const s of design.stitches) {
    switch (s.cmd) {
      case "stitch":
        move(s.x, s.y, false);
        break;
      case "jump":
        move(s.x, s.y, true);
        break;
      case "trim":
        // A zero-length trim-flagged move cuts the thread without moving, so
        // every reader agrees the travel that follows is a jump, not a stitch.
        encodeAxis(out, 0, TRIM_FLAG);
        encodeAxis(out, 0, TRIM_FLAG);
        break;
      case "color":
        out.u8(0xfe, 0xb0, colorToggle);
        colorToggle = colorToggle === 2 ? 1 : 2;
        break;
      case "end":
        break;
    }
  }
  out.u8(0xff);

  const graphicsOffset = out.length - blockStart;
  out.set(graphicsOffsetAt, graphicsOffset, graphicsOffset >> 8, graphicsOffset >> 16);

  // ---- Thumbnails: whole design, then one per colour ----
  out.u8(...thumbnail(design, null));
  design.threads.forEach((_, i) => out.u8(...thumbnail(design, i)));

  return out.bytes();
}
