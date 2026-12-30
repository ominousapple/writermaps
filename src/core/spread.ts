// A small picture repeated over the ground, such as waves on a sea: where each one goes. Screens and saved pictures both use this, so they match.
import { fileOf, type Ground } from './atlas';
export const SPREAD = 220, STAMP = 90;
export interface Spots { /** Every spot: its middle, and a number from 0 to 1 that is always the same for that spot. */ at: [number, number, number][]; /** How wide each one is. */ size: number }
/** Rows where every spot is equally far from all its neighbours. mix moves them about. Far away, fewer and bigger ones are drawn, so there are never more than a few thousand. */
export function spots(g: Ground, tall: number, box: { x: number; y: number; width: number; height: number }, z: number): Spots {
  let step = Math.max(4, g.spread ?? SPREAD), size = Math.max(1, g.size ?? STAMP); const mix = g.mix ?? 0, room = () => { const m = Math.max(1, tall) * size / 2 + step * mix / 2; return [Math.ceil((box.width + 2 * m) / step) + 2, Math.ceil((box.height + 2 * m) / step / .866) + 2, m] as const; };
  while (step * z < 16 || room()[0] * room()[1] > 3000) { step *= 2; size *= 2; }
  const row = step * .866, m = room()[2], at: [number, number, number][] = [];
  for (let j = Math.floor((box.y - m) / row); j * row <= box.y + box.height + m; j++) for (let i = Math.floor((box.x - m) / step) - 1; i * step <= box.x + box.width + m; i++) { const r = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5) % 1, q = (r * 7.3) % 1; at.push([(i + (j & 1) / 2 + (r - .5) * mix) * step, (j + (q - .5) * mix) * row, (r * 31.7) % 1]); }
  return { at, size };
}
/** The name a background picture goes by when a map is drawn as SVG. Spread ones are small and may have a colour of their own. */
export const pictureKey = (g: Ground): string | null => { const f = fileOf(g); return f && g.spread ? `${f}#${g.tint ?? ''}` : f; };
/** Uneven shapes also differ in size: this is how big the one with this number is, up to 1. */
export const sizeAt = (g: Ground, r: number) => 1 - (g.mix ?? 0) * .6 * ((r * 17.3) % 1);
