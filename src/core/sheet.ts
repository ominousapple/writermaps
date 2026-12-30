// The open sheet format, described in FORMAT.md: words, arrows and drawing laid over a map. The map file itself is never changed.
import { apart, isColour, isPath, linePath, writeLists, type NoteLink, type P } from './atlas'; import { ARROWS, arrowMarks } from './arrows';
/** Something ready to paint, in map positions. */
export interface Mark { path: string; fill?: string; line?: string; width?: number; dash?: number[]; opacity?: number }
export interface SheetText { id: string; text: string; x: number; y: number; size: number; colour?: string; outline?: string; outlineWidth?: number; font?: string; turn?: number }
/** drawn is worked out from the rest, so other programs can simply paint it. */
export interface Arrow { id: string; points: P[]; style: string; colour?: string; outline?: string; width: number; moves?: boolean; drawn?: Mark[] }
export interface Stroke { id: string; points: P[]; colour?: string; width: number; opacity?: number }
/** What part of the map the sheet shows first: the middle, and how much must be visible around it. */
export interface Frame { x: number; y: number; width: number; height: number }
export interface Sheet { format: string; version: number; map: string; view?: Frame; strokes: Stroke[]; arrows: Arrow[]; texts: SheetText[]; notes: NoteLink[]; [k: string]: unknown }
export const SHEET_VERSION = 1, SHEET_LISTS = ['strokes', 'arrows', 'texts', 'notes'] as const;
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v), obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v), spot = (v: Record<string, unknown>) => num(v.x) && num(v.y);
const points = (v: unknown) => Array.isArray(v) && v.length >= 2 && v.every((p) => Array.isArray(p) && num(p[0]) && num(p[1])), colours = (v: Record<string, unknown>) => ['colour', 'outline'].every((k) => v[k] === undefined || isColour(v[k]));
const CHECK: Record<(typeof SHEET_LISTS)[number], (v: Record<string, unknown>) => boolean> = { strokes: (v) => points(v.points) && num(v.width) && colours(v), arrows: (v) => points(v.points) && num(v.width) && typeof v.style === 'string' && colours(v), texts: (v) => spot(v) && typeof v.text === 'string' && num(v.size) && colours(v), notes: (v) => spot(v) && typeof v.file === 'string' };
/** The entries that can be drawn. Damaged ones stay in the file but are left alone. */
export function goodOn<K extends (typeof SHEET_LISTS)[number]>(d: Sheet, k: K): Sheet[K] { return (d[k] as unknown[]).filter((v) => obj(v) && typeof v.id === 'string' && CHECK[k](v)) as Sheet[K]; }
export const goodMark = (v: unknown): v is Mark => obj(v) && isPath(v.path) && (v.fill === undefined || isColour(v.fill)) && (v.line === undefined || isColour(v.line)) && (v.width === undefined || num(v.width)) && (v.opacity === undefined || num(v.opacity)) && (v.dash === undefined || (Array.isArray(v.dash) && v.dash.every(num)));
export function frameOf(d: Sheet): Frame | null { const v: unknown = d.view; return obj(v) && spot(v) && num(v.width) && num(v.height) && v.width > 0 && v.height > 0 ? v as unknown as Frame : null; }
export function readSheet(text: string): Sheet {
  const d: unknown = text.trim() ? JSON.parse(text) : {}; if (!obj(d) || (d.format !== undefined && d.format !== 'storysheet') || (d.version !== undefined && !num(d.version))) throw new Error('This is not a sheet file.');
  if ((d.version as number ?? SHEET_VERSION) > SHEET_VERSION) throw new Error('This sheet was made with a newer version of the plugin.');
  for (const k of SHEET_LISTS) { if (d[k] === undefined) d[k] = []; if (!Array.isArray(d[k])) throw new Error(`The "${k}" part of this sheet is damaged.`); }
  d.format = 'storysheet'; d.version = SHEET_VERSION; if (d.map === undefined) d.map = ''; if (typeof d.map !== 'string') throw new Error('This sheet does not say which map it belongs to.'); const s = d as Sheet; apart(SHEET_LISTS.map((k) => goodOn(s, k)), SHEET_LISTS.map((k) => s[k])); return s;
}
export const writeSheet = (d: Sheet): string => writeLists(d, ['format', 'version', 'map', 'view', ...SHEET_LISTS], { strokes: ['points'], arrows: ['points'], texts: ['x', 'y', 'size', 'outlineWidth'], notes: ['x', 'y'] });

/** Lettering that is on every computer, by the name kept in the file. */
export const FONTS: Record<string, [string, string]> = { serif: ['Book', 'Georgia, "Times New Roman", serif'], sans: ['Plain', '"Segoe UI", "Helvetica Neue", Arial, sans-serif'], hand: ['Handwritten', '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive'], old: ['Old', '"Old English Text MT", "Luminari", "Blackadder ITC", "Palatino Linotype", serif'], carved: ['Carved', '"Trajan Pro", "Copperplate Gothic Light", Copperplate, "Palatino Linotype", serif'] };
export const fontOf = (t: SheetText) => (t.font && Object.hasOwn(FONTS, t.font) ? FONTS[t.font]! : FONTS.serif!)[1];
/** One SVG element: its attributes, and for words the lines of text. */
export interface Bit { tag: 'path' | 'text'; at: Record<string, string>; lines?: { x: string; y: string; text: string }[] }
const markBit = (m: Mark): Bit => { const at: Record<string, string> = { d: m.path, fill: m.fill ?? 'none' }; if (m.line) Object.assign(at, { stroke: m.line, 'stroke-width': String(m.width ?? 1), 'stroke-linejoin': 'round', 'stroke-linecap': m.dash ? 'butt' : 'round' }); if (m.dash) at['stroke-dasharray'] = m.dash.join(' '); if (m.opacity !== undefined) at.opacity = String(m.opacity); return { tag: 'path', at }; };
/** An arrow of a kind we do not know is shown as the program that made it left it. */
export const marksOf = (a: Arrow): Mark[] => ARROWS.some(([k]) => k === a.style) || !Array.isArray(a.drawn) || !a.drawn.length ? arrowMarks(a) : a.drawn.filter(goodMark);
export const strokeBits = (s: Stroke): Bit[] => [markBit({ path: linePath(s.points), line: s.colour ?? '#2b2a33', width: s.width, opacity: num(s.opacity) ? s.opacity : undefined })], arrowBits = (a: Arrow): Bit[] => marksOf(a).map(markBit);
export function textBits(t: SheetText): Bit[] { const all = t.text.split('\n'), at: Record<string, string> = { 'font-size': String(t.size), 'font-family': fontOf(t), 'font-weight': t.font === 'old' ? 'normal' : 'bold', 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: t.colour ?? '#2b2a33', transform: `translate(${t.x} ${t.y}) rotate(${num(t.turn) ? t.turn : 0})` }; if (t.outline) Object.assign(at, { stroke: t.outline, 'stroke-width': String(num(t.outlineWidth) ? t.outlineWidth : t.size * .2), 'stroke-linejoin': 'round', 'paint-order': 'stroke' }); return [{ tag: 'text', at, lines: all.map((text, i) => ({ x: '0', y: String(Math.round((i - (all.length - 1) / 2) * t.size * 120) / 100), text })) }]; }
/** The whole sheet as plain SVG in map positions, to lay over a picture of the map. */
export function marksSvg(d: Sheet): string {
  // eslint-disable-next-line no-control-regex -- control characters are exactly what must go
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''), out = (b: Bit) => `<${b.tag} ${Object.entries(b.at).map(([k, v]) => `${k}="${esc(v)}"`).join(' ')}${b.lines ? '>' + b.lines.map((l) => `<tspan x="${l.x}" y="${l.y}">${esc(l.text)}</tspan>`).join('') + '</text>' : '/>'}`;
  return [...goodOn(d, 'strokes').flatMap(strokeBits), ...goodOn(d, 'arrows').flatMap(arrowBits), ...goodOn(d, 'texts').flatMap(textBits)].map(out).join('');
}
