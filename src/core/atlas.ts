// The open map format, described in FORMAT.md. Reading never throws away anything it does not understand.
import type { Form } from './shape';
export type P = [number, number];
export interface Shape { path: string; fill?: string; line?: string; width?: number; /** Colour when the lamps are lit. */ light?: string; /** This part turns around this spot, like the sails of a mill. */ spins?: P }
export interface Drawing { width: number; height: number; anchor: P; moves?: string; shapes?: Shape[]; image?: string; rive?: string; /** What another program made of this drawing, while a picture of the person's own or from a pack stands in its place. */ kept?: unknown }
export interface Area { id: string; kind: string; points: P[]; fill?: string; name?: string; /** A cutout: another map seen through this shape. */ shows?: Shows; /** See core/stack.ts. Without it, the usual border. */ border?: string; borderColour?: string; borderWidth?: number; /** false: no shadow inside a cutout. */ shadow?: boolean; /** Higher lies over lower. Without it, 0. */ layer?: number }
/** The spot x, y of the other map sits in the middle of the shape's box, drawn zoom times its own size. */
export interface Shows { map: string; x: number; y: number; zoom: number }
/** Where a portal leads: a piece on that map, or just the map when the piece is gone. */
export interface Portal { map: string; piece?: string }
/** What lies behind everything. Without image or colour it is the built-in background of this level.
    still: the picture fills the view like a sky, otherwise it is laid out in tiles of `size`, every other one mirrored. colour: a veil over the picture, `soften` strong (0 to 1), and what to show without the picture.
    auto: it came from the person's folder or pack, and follows that. */
export interface Ground { image?: string; /** A .riv file that shows the same thing moving. */ rive?: string; colour?: string; still?: boolean; size?: number; soften?: number; auto?: boolean; /** Repeats the picture as a small one, this far apart, over colour. Then size is how wide each one is. */ spread?: number; /** How uneven the spread is, 0 to 1. */ mix?: number; /** Paints the small picture in this one colour. */ tint?: string; /** Moving ones take turns unless this is true. */ together?: boolean; /** Spreads a drawn shape instead of a picture, see core/shape.ts. tint is its colour. */ shape?: Form }
export interface Line { id: string; kind: string; points: P[]; line?: string; width?: number; name?: string; layer?: number }
export interface Piece { id: string; drawing: string; x: number; y: number; scale: number; turn?: number; flip?: boolean; name?: string; note?: string; inside?: string; portal?: Portal; light?: boolean; layer?: number }
export interface Text { id: string; text: string; x: number; y: number; size?: number }
export interface NoteLink { id: string; file: string; x: number; y: number }
export interface Atlas { format: string; version: number; level: string; night: number; areas: Area[]; lines: Line[]; pieces: Piece[]; texts: Text[]; notes: NoteLink[]; drawings: Record<string, Drawing>; ground?: Ground; /** The pack this map wears, by the name of its folder. '' is none; without it, the one chosen for all maps. */ pack?: string; [k: string]: unknown }
export const VERSION = 2, LISTS = ['areas', 'lines', 'pieces', 'texts', 'notes'] as const;

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v), obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const spot = (v: Record<string, unknown>) => num(v.x) && num(v.y), points = (v: unknown, least: number) => Array.isArray(v) && v.length >= least && v.every((p) => Array.isArray(p) && num(p[0]) && num(p[1]));
export const isColour = (v: unknown): v is string => typeof v === 'string' && /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(v);
export const isPath = (v: unknown): v is string => typeof v === 'string' && /^\s*M[\sMLCQZ\d.,eE+-]*$/.test(v);
const CHECK: Record<(typeof LISTS)[number], (v: Record<string, unknown>) => boolean> = { areas: (v) => points(v.points, 3), lines: (v) => points(v.points, 2), pieces: (v) => spot(v) && typeof v.drawing === 'string' && (v.scale === undefined || num(v.scale)), texts: (v) => spot(v) && typeof v.text === 'string', notes: (v) => spot(v) && typeof v.file === 'string' };
/** The entries that can be drawn. Damaged ones stay in the file but are left alone. */
export function good<K extends (typeof LISTS)[number]>(d: Atlas, k: K): Atlas[K] { return (d[k] as unknown[]).filter((v) => obj(v) && typeof v.id === 'string' && CHECK[k](v)) as Atlas[K]; }
export function showsOf(a: Area): Shows | null { const v: unknown = a.shows; return obj(v) && typeof v.map === 'string' && v.map !== '' && spot(v) && num(v.zoom) && v.zoom > 0 ? v as unknown as Shows : null; }
/** The file a background is painted from when nothing moves: its picture, or else the first moment of its animation. */
export const fileOf = (g: Ground | null): string | null => g?.image ?? g?.rive ?? null;
export const packOf = (d: Atlas): string | undefined => typeof d.pack === 'string' ? d.pack : undefined;
export const TILE = 1200;
/** The background, if this map has a sound one of its own. */
export function groundOn(d: Atlas): Ground | null { const v: unknown = d.ground; return obj(v) && (v.image === undefined || (typeof v.image === 'string' && v.image !== '')) && (v.rive === undefined || (typeof v.rive === 'string' && v.rive !== '')) && (v.colour === undefined || isColour(v.colour)) && (v.size === undefined || (num(v.size) && v.size >= (v.spread === undefined ? 10 : 1))) && (v.soften === undefined || (num(v.soften) && v.soften >= 0 && v.soften <= 1)) && (v.spread === undefined || (num(v.spread) && v.spread >= 4)) && (v.mix === undefined || (num(v.mix) && v.mix >= 0 && v.mix <= 1)) && (v.tint === undefined || isColour(v.tint)) && (v.shape === undefined || (obj(v.shape) && num(v.spread))) ? v : null; }
export function portalOf(p: Piece): Portal | null { const v: unknown = p.portal; return obj(v) && typeof v.map === 'string' && v.map !== '' ? v as unknown as Portal : null; }
/** The middle of the box around some points. */
export function middle(p: P[]): P { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const [x, y] of p) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return [(a + b) / 2, (c + d) / 2]; }
const checked = new WeakMap<object, boolean>();
/** Remembers its answer: drawings are looked at on every frame and never changed in place. */
export function goodDrawing(v: unknown): v is Drawing { if (!obj(v)) return false; let r = checked.get(v); if (r === undefined) checked.set(v, r = checkDrawing(v)); return r; }
function checkDrawing(v: unknown): boolean { return obj(v) && num(v.width) && num(v.height) && v.width > 0 && v.height > 0 && points([v.anchor], 1) && (typeof v.image === 'string' || (Array.isArray(v.shapes) && v.shapes.every((s) => obj(s) && isPath(s.path) && (s.fill === undefined || isColour(s.fill)) && (s.line === undefined || isColour(s.line)) && (s.width === undefined || num(s.width)) && (s.light === undefined || isColour(s.light)) && (s.spins === undefined || points([s.spins], 1))))); }

/** Throws when the text is not a map we can safely save again. The caller must then leave the file alone. */
export function readAtlas(text: string): Atlas {
  const d: unknown = text.trim() ? JSON.parse(text) : {}; if (!obj(d)) throw new Error('This is not a map file.');
  if (d.version !== undefined && !num(d.version)) throw new Error('This is not a map file.'); if ((d.version as number ?? VERSION) > VERSION) throw new Error('This map was made with a newer version of the plugin.');
  if (d.version === 1) fromFirst(d); for (const k of LISTS) { if (d[k] === undefined) d[k] = []; if (!Array.isArray(d[k])) throw new Error(`The "${k}" part of this map is damaged.`); }
  if (d.drawings === undefined) d.drawings = {}; if (!obj(d.drawings)) throw new Error('The "drawings" part of this map is damaged.');
  d.format ??= 'storymap'; d.version = VERSION; if (typeof d.level !== 'string') d.level = 'world'; if (!num(d.night)) d.night = 0; const map = d as Atlas; /* pieces first: portals point at them */ apart((['pieces', 'areas', 'lines', 'texts', 'notes'] as const).map((k) => good(map, k)), LISTS.map((k) => map[k])); return map;
}
/** The id in the file of a thing that shares it with something in another list. In memory every id is used once. */
const filed = new WeakMap<object, string>();
/** Gives everything an id of its own. The first one keeps it, so whatever points there still arrives. The same file always gets the same ids. When only another list has the id too, the file keeps it as it is. */
export function apart(lists: { id: string }[][], all: unknown[][]) {
  const taken = new Set<unknown>(all.flatMap((l) => l.map((v) => obj(v) ? v.id : null))), seen = new Set<string>(), next = new Map<string, number>();
  for (const l of lists) { const here = new Set<string>(); for (const i of l) { const was = i.id; if (seen.has(was)) { let n = next.get(was) ?? 2; while (taken.has(`${was}-${n}`)) n++; next.set(was, n + 1); i.id = `${was}-${n}`; if (!here.has(was)) filed.set(i, was); } seen.add(i.id); here.add(was); } }
}
function fromFirst(d: Record<string, unknown>) { const list = (k: string) => Array.isArray(d[k]) ? d[k] as Record<string, unknown>[] : []; const move = (from: string, to: string, f: (v: Record<string, unknown>) => unknown) => { d[to] = list(from).map((v) => obj(v) ? f(v) : v); if (from !== to) delete d[from]; };
  move('land', 'areas', (v) => ({ kind: 'land', ...v })); move('paths', 'lines', (v) => ({ kind: 'road', ...v })); move('labels', 'texts', (v) => v); move('cards', 'notes', (v) => v); move('pieces', 'pieces', ({ kind, s, ...v }) => ({ ...v, drawing: kind, scale: s ?? 1 })); }
export const writeAtlas = (d: Atlas): string => writeLists(d, ['format', 'version', 'level', 'night', 'pack', 'ground', ...LISTS], { areas: ['points', 'shows'], lines: ['points'], pieces: ['x', 'y'], texts: ['x', 'y', 'size'], notes: ['x', 'y'] }, 'drawings');
/** Two decimals, or four digits when that is more. So small numbers stay what they are and nothing turns into 0. */
export const near = (v: number): number => Math.abs(v) < 100 ? +v.toPrecision(4) : Math.abs(v) < 1e12 ? Math.round(v * 100) / 100 : v;
/** Plain JSON with one thing per line, so changes are easy to see. tidy: what is worked out with the mouse, for each list; only that is rounded, all other numbers are written as they are. */
export function writeLists(d: Record<string, unknown>, first: string[], tidy: Record<string, string[]>, last = ''): string {
  const round = (v: unknown) => num(v) ? near(v) : v, keys = [...first, ...Object.keys(d).filter((k) => !first.includes(k) && k !== last).sort(), last].filter((k) => d[k] !== undefined);
  const neat = (x: unknown, list: string[]) => { if (!obj(x)) return x; const o = { ...x }, id = filed.get(x); if (id !== undefined) o.id = id; for (const k of list) { const v = o[k]; if (k === 'points' && Array.isArray(v)) o[k] = v.map((p: unknown) => Array.isArray(p) ? [...p.slice(0, 2).map(round), ...p.slice(2) as unknown[]] : p); else if (k === 'shows' && obj(v)) o[k] = { ...v, x: round(v.x), y: round(v.y), zoom: round(v.zoom) }; else if (num(v)) o[k] = near(v); } return o; };
  return '{\n' + keys.map((k) => { const v = d[k]; return `  ${JSON.stringify(k)}: ` + (Array.isArray(v) && v.length ? '[\n' + v.map((x) => '    ' + JSON.stringify(neat(x, Object.hasOwn(tidy, k) ? tidy[k]! : []))).join(',\n') + '\n  ]' : obj(v) && Object.keys(v).length ? '{\n' + Object.entries(v).map(([a, b]) => `    ${JSON.stringify(a)}: ${JSON.stringify(b)}`).join(',\n') + '\n  }' : JSON.stringify(v)); }).join(',\n') + '\n}\n';
}
const m = (a: P, b: P) => `${r((a[0] + b[0]) / 2)} ${r((a[1] + b[1]) / 2)}`, r = (v: number) => Math.round(v * 100) / 100, at = (a: P) => `${r(a[0])} ${r(a[1])}`;
export function areaPath(p: P[]): string { const n = p.length; return `M${m(p[n - 1]!, p[0]!)}` + p.map((a, i) => `Q${at(a)} ${m(a, p[(i + 1) % n]!)}`).join('') + 'Z'; }
export function linePath(p: P[]): string { const n = p.length; return `M${at(p[0]!)}` + p.slice(1, -1).map((a, i) => `Q${at(a)} ${m(a, p[i + 2]!)}`).join('') + `L${at(p[n - 1]!)}`; }
