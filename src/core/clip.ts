// What Ctrl+C puts on the clipboard, and reading it back. Anything damaged or strange is simply not ours.
import { good, goodDrawing, LISTS, middle, readAtlas, type Drawing, type P } from './atlas'; import { goodOn, readSheet } from './sheet';
/** Our own kind of clipboard data. Pasted into a note, people get plain words instead. */
export const CLIP = 'application/x-writer-maps+json';
export const MARKS = ['strokes', 'arrows', 'texts', 'notes'] as const;
export interface Thing { list: string; item: { id: string } & Record<string, unknown> }
export interface Copied { on: 'map' | 'sheet'; things: Thing[]; drawings: Record<string, Drawing> }
export const writeClip = (on: Copied['on'], things: { list: string; item: object }[], drawings: Record<string, Drawing> = {}) => JSON.stringify({ format: 'writer-maps-copy', on, things, drawings });
export function readClip(text: string): Copied | null {
  try { const d = JSON.parse(text) as Partial<Copied> & { format?: unknown }; if (d?.format !== 'writer-maps-copy' || !Array.isArray(d.things) || (d.on !== 'map' && d.on !== 'sheet')) return null; const things: Thing[] = [];
    for (const t of d.things as (Partial<Thing> | null)[]) { if (typeof t?.list !== 'string') continue; const alone = JSON.stringify({ [t.list]: [t.item] }), item = d.on === 'map' ? (LISTS as readonly string[]).includes(t.list) && good(readAtlas(alone), t.list as 'pieces')[0] : (MARKS as readonly string[]).includes(t.list) && goodOn(readSheet(alone), t.list as 'texts')[0]; if (item) things.push({ list: t.list, item: item as unknown as Thing['item'] }); } if (!things.length) return null;
    const drawings = Object.fromEntries(Object.entries(d.drawings ?? {}).filter(([, w]) => goodDrawing(w))); return { on: d.on, things, drawings }; } catch { return null; }
}
/** Fresh copies with ids of their own, moved together so their middle is at the wanted spot, or a step beside it when something is there already. */
export function placed(things: Thing[], at: P, taken: (list: string) => P[], step: number): Thing[] {
  const mids = things.map((t) => midOf(t.item as unknown as Placed)), c = middle(mids), first = mids[0]!, want: P = [at[0] + first[0] - c[0], at[1] + first[1] - c[1]], got = freeSpot(want, taken(things[0]!.list), step), dx = got[0] - first[0], dy = got[1] - first[1];
  return things.map((t) => { const item = structuredClone(t.item); moveBy(item as unknown as Placed, dx, dy); return { list: t.list, item }; });
}
export type Placed = { points: P[] } | { x: number; y: number };
export const midOf = (i: Placed): P => 'points' in i ? middle(i.points) : [i.x, i.y];
export function moveBy(i: Placed, dx: number, dy: number) { if ('points' in i) i.points = i.points.map(([x, y]) => [x + dx, y + dy]); else { i.x += dx; i.y += dy; } }
/** Is this thing inside a box drawn with the mouse? Shapes have to be in it completely. */
export const inBox = (i: Placed, [a, b]: [P, P]) => ('points' in i ? i.points : [[i.x, i.y] as P]).every(([x, y]) => x >= Math.min(a[0], b[0]) && x <= Math.max(a[0], b[0]) && y >= Math.min(a[1], b[1]) && y <= Math.max(a[1], b[1]));
/** Where a copy goes: at the wanted spot, or a step beside it when something of the same kind is already there. */
export function freeSpot([x, y]: P, taken: P[], step: number): P { for (let i = 0; i < 200 && taken.some((t) => Math.hypot(t[0] - x, t[1] - y) < step * .6); i++) { x += step; y += step * .8; } return [x, y]; }
