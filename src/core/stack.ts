// What lies over what, and the borders of shapes. The editor and saved pictures both follow this.
import { good, isColour, showsOf, type Area, type Atlas, type Line, type P, type Piece } from './atlas';
export type Thing = { list: 'areas'; item: Area; cut: boolean } | { list: 'lines'; item: Line; cut: false } | { list: 'pieces'; item: Piece; cut: false };
export const layerOf = (i: { layer?: unknown }): number => typeof i.layer === 'number' && Number.isFinite(i.layer) ? i.layer : 0;
/** Everything that is painted, bottom first. The layer decides; on one layer it is land, lines, pieces from far to near, then cutouts. */
export function stack(d: Atlas): Thing[] {
  const areas = good(d, 'areas').map((item): Thing => ({ list: 'areas', item, cut: !!showsOf(item) }));
  const all: Thing[] = [...areas.filter((a) => !a.cut), ...good(d, 'lines').map((item): Thing => ({ list: 'lines', item, cut: false })), ...good(d, 'pieces').sort((a, b) => a.y - b.y).map((item): Thing => ({ list: 'pieces', item, cut: false })), ...areas.filter((a) => a.cut)];
  return all.some((t) => layerOf(t.item)) ? all.sort((a, b) => layerOf(a.item) - layerOf(b.item)) : all;
}
/** What lies under every piece, and then the pieces in rounds, each with the flat things that lie over it. */
export function rounds(all: Thing[]): { under: Thing[]; rounds: { pieces: Piece[]; over: Thing[] }[] } {
  const under: Thing[] = [], out: { pieces: Piece[]; over: Thing[] }[] = []; for (const t of all) { const l = out[out.length - 1]; if (t.list === 'pieces') { if (l && !l.over.length) l.pieces.push(t.item); else out.push({ pieces: [t.item], over: [] }); } else (l ? l.over : under).push(t); } return { under, rounds: out };
}
/** Puts things in front of or behind all others, keeping their own order. 'usual' forgets the layer. */
export function arrange(d: Atlas, ids: Set<string>, to: 'front' | 'back' | 'usual') {
  const all = stack(d), mine = all.filter((t) => ids.has(t.item.id)), others = all.filter((t) => !ids.has(t.item.id)).map((t) => layerOf(t.item)); if (to === 'usual') { for (const t of mine) delete t.item.layer; return; }
  const levels = [...new Set(mine.map((t) => layerOf(t.item)))].sort((a, b) => a - b), from = to === 'front' ? others.reduce((a, b) => Math.max(a, b), 0) + 1 : others.reduce((a, b) => Math.min(a, b), 0) - levels.length; for (const t of mine) t.item.layer = from + levels.indexOf(layerOf(t.item));
}
/** Is this spot inside the shape? */
export function holds(points: P[], [x, y]: P): boolean { let r = false; for (let i = 0, j = points.length - 1; i < points.length; j = i++) { const [a, b] = points[i]!, [c, d] = points[j]!; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; }

const mix = (c: string, to: [number, number, number], k: number) => '#' + to.map((t, i) => { const v = parseInt(c.slice(1 + i * 2, 3 + i * 2), 16); return Math.round(v + (t - v) * k).toString(16).padStart(2, '0'); }).join('') + c.slice(7);
/** A colour as it looks at night. */
export const atNight = (c: string, night: number): string => night > .01 ? mix(c, [12, 24, 54], .66 * Math.min(1, night)) : c;
export const BORDERS: [string, string][] = [['', 'Usual'], ['line', 'Line'], ['double', 'Double'], ['dashes', 'Dashes'], ['dots', 'Dots'], ['none', 'None']];
export const BORDER = { colour: '#5b4a36', width: 6 };
export interface Stroke { colour: string; width: number; dash?: [number, number] }
/** The lines around a shape, painted in order. null: the usual border. */
export function borderOf(a: Area): Stroke[] | null {
  const kind: unknown = a.border; if (typeof kind !== 'string' || !kind || !BORDERS.some((b) => b[0] === kind)) return null; if (kind === 'none') return [];
  const colour = isColour(a.borderColour) ? a.borderColour : BORDER.colour, w: unknown = a.borderWidth, width = typeof w === 'number' && w > 0 && w <= 200 ? w : BORDER.width;
  if (kind === 'double') return [{ colour, width }, { colour: mix(colour, [255, 255, 255], .6), width: width * .3 }]; return [{ colour, width, ...(kind === 'dashes' ? { dash: [width * 1.8, width * 2.4] as [number, number] } : kind === 'dots' ? { dash: [.01, width * 2] as [number, number] } : {}) }];
}
