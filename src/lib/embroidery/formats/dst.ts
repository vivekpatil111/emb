// Tajima DST writer. Records are 3 bytes of balanced-ternary deltas
// (max ±121 units of 0.1 mm per record). DST's y axis points up.

import type { DigitizeResult } from "../types";

const MAX = 121;

function encode(dx: number, dy: number, kind: "stitch" | "jump" | "color" | "end"): [number, number, number] {
  if (kind === "end") return [0x00, 0x00, 0xf3];
  let x = dx;
  let y = -dy;
  let b0 = 0, b1 = 0, b2 = 0x03;
  if (kind === "jump") b2 |= 0x80;
  if (kind === "color") b2 |= 0xc0;

  if (x > 40) { b2 |= 0x04; x -= 81; }
  if (x < -40) { b2 |= 0x08; x += 81; }
  if (x > 13) { b1 |= 0x04; x -= 27; }
  if (x < -13) { b1 |= 0x08; x += 27; }
  if (x > 4) { b0 |= 0x04; x -= 9; }
  if (x < -4) { b0 |= 0x08; x += 9; }
  if (x > 1) { b1 |= 0x01; x -= 3; }
  if (x < -1) { b1 |= 0x02; x += 3; }
  if (x > 0) { b0 |= 0x01; x -= 1; }
  if (x < 0) { b0 |= 0x02; x += 1; }

  if (y > 40) { b2 |= 0x20; y -= 81; }
  if (y < -40) { b2 |= 0x10; y += 81; }
  if (y > 13) { b1 |= 0x20; y -= 27; }
  if (y < -13) { b1 |= 0x10; y += 27; }
  if (y > 4) { b0 |= 0x20; y -= 9; }
  if (y < -4) { b0 |= 0x10; y += 9; }
  if (y > 1) { b1 |= 0x80; y -= 3; }
  if (y < -1) { b1 |= 0x40; y += 3; }
  if (y > 0) { b0 |= 0x80; y -= 1; }
  if (y < 0) { b0 |= 0x40; y += 1; }
  return [b0, b1, b2];
}

export function writeDST(design: DigitizeResult, label = "LoomIQ"): Uint8Array {
  const recs: [number, number, number][] = [];
  let cx = 0;
  let cy = 0;

  const move = (x: number, y: number, kind: "stitch" | "jump") => {
    let dx = x - cx;
    let dy = y - cy;
    // Long moves are split into several jumps (stitches never exceed MAX here,
    // but split them too rather than corrupt the file).
    while (Math.abs(dx) > MAX || Math.abs(dy) > MAX) {
      const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / MAX);
      const sx = Math.round(dx / n);
      const sy = Math.round(dy / n);
      recs.push(encode(sx, sy, kind));
      cx += sx;
      cy += sy;
      dx = x - cx;
      dy = y - cy;
    }
    recs.push(encode(dx, dy, kind));
    cx = x;
    cy = y;
  };

  for (const s of design.stitches) {
    switch (s.cmd) {
      case "stitch":
        move(s.x, s.y, "stitch");
        break;
      case "jump":
        move(s.x, s.y, "jump");
        break;
      case "trim":
        // Tajima machines cut on a run of consecutive jumps.
        recs.push(encode(2, 2, "jump"), encode(-4, -4, "jump"), encode(2, 2, "jump"));
        break;
      case "color":
        recs.push(encode(0, 0, "color"));
        break;
      case "end":
        break;
    }
  }
  recs.push(encode(0, 0, "end"));

  const { minX, minY, maxX, maxY } = design.bounds;
  const pad = (v: number, n: number) => String(Math.round(v)).padStart(n, " ");
  const header =
    `LA:${label.slice(0, 16).padEnd(16, " ")}\r` +
    `ST:${pad(recs.length, 7)}\r` +
    `CO:${pad(design.stats.colorChanges, 3)}\r` +
    `+X:${pad(Math.abs(maxX), 5)}\r` +
    `-X:${pad(Math.abs(minX), 5)}\r` +
    `+Y:${pad(Math.abs(minY), 5)}\r` + // y is flipped: image-top is +Y
    `-Y:${pad(Math.abs(maxY), 5)}\r` +
    `AX:+${pad(0, 5)}\r` +
    `AY:+${pad(0, 5)}\r` +
    `MX:+${pad(0, 5)}\r` +
    `MY:+${pad(0, 5)}\r` +
    `PD:******\r`;

  const out = new Uint8Array(512 + recs.length * 3);
  out.fill(0x20, 0, 512);
  for (let i = 0; i < header.length; i++) out[i] = header.charCodeAt(i) & 0x7f;
  out[header.length] = 0x1a;
  recs.forEach(([a, b, c], i) => {
    out[512 + i * 3] = a;
    out[512 + i * 3 + 1] = b;
    out[512 + i * 3 + 2] = c;
  });
  return out;
}
