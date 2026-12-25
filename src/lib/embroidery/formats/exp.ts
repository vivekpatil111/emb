// Melco EXP writer: 2 signed bytes per stitch (dx, dy; y up), with 0x80
// escape codes for jumps and colour changes. Max ±127 per record.

import type { DigitizeResult } from "../types";

const MAX = 127;
const sb = (v: number) => (v < 0 ? v + 256 : v);

export function writeEXP(design: DigitizeResult): Uint8Array {
  const bytes: number[] = [];
  let cx = 0;
  let cy = 0;

  const move = (x: number, y: number, jump: boolean) => {
    let dx = x - cx;
    let dy = y - cy;
    const emit = (sx: number, sy: number) => {
      if (jump) bytes.push(0x80, 0x04);
      bytes.push(sb(sx), sb(-sy));
      cx += sx;
      cy += sy;
    };
    while (Math.abs(dx) > MAX || Math.abs(dy) > MAX) {
      const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / MAX);
      emit(Math.round(dx / n), Math.round(dy / n));
      dx = x - cx;
      dy = y - cy;
    }
    emit(dx, dy);
  };

  for (const s of design.stitches) {
    if (s.cmd === "stitch") move(s.x, s.y, false);
    else if (s.cmd === "jump") move(s.x, s.y, true);
    else if (s.cmd === "trim") bytes.push(0x80, 0x80, 0x07, 0x00);
    else if (s.cmd === "color") bytes.push(0x80, 0x01, 0x00, 0x00);
  }
  return new Uint8Array(bytes);
}
