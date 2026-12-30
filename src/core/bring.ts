// A map from a picture. An AI looks at the picture and answers in a small text form; this explains the form to it and turns the answer into a map.
// Answers are often a little wrong: words around them, missing ends, invented names. Whatever can be understood is kept.
import { isColour, readAtlas, VERSION, writeAtlas, type P } from './atlas'; import { DRAWINGS, KIT, SURFACES, WAYS } from './kit'; import { LEVEL_GROUND } from './svg';

const LEVELS = Object.keys(LEVEL_GROUND), list = (a: [string, string, ...unknown[]][]) => a.map(([k, n]) => k === n.toLowerCase() ? k : `${k} (${n.toLowerCase()})`).join(', ');
/** What people paste into their AI together with their picture. */
export const instructions = () => `Look at the attached picture of a map and copy it as JSON, so that it can be redrawn and edited. Work like a careful draughtsman: positions and shapes must match the picture.

POSITIONS
x goes from 0 (left edge of the picture) to 1000 (right edge). y goes from 0 (top edge) to 1000 (bottom edge). Always write x first, then y.

ANSWER
Reply with one JSON code block and nothing else, in this form:
{
  "name": "Name of the map",
  "level": "world",
  "width": 1600, "height": 1200,
  "areas": [{"kind": "land", "name": "Isle of Ash", "points": [[120, 200], [180, 160], [260, 190]]}],
  "lines": [{"kind": "river", "name": "The Grey", "points": [[300, 310], [340, 420], [420, 500]]}],
  "pieces": [{"piece": "castle/Stone", "name": "Harrowgate", "x": 410, "y": 505, "size": 60}],
  "texts": [{"text": "The Pale Sea", "x": 800, "y": 700, "size": 30}]
}

"width" and "height" are the size of the picture in pixels. Only their proportion matters.

"level" decides the background behind everything:
- universe, planet: dark starry sky
- world, island: open sea
- town: grass
- building: stone floor
- room: dark

"areas" are filled shapes, painted in order, so big ones come first and what lies on top comes later.
- kind: ${list(SURFACES)}
- On a world or island map the background is already sea. Do not draw the sea. Draw each piece of land as "land" and put lakes on top as "water". If land fills the whole picture, start with one land area around all of it.
- Follow coastlines closely, with every bay and cape: 40 to 100 points for a big coast, 8 to 25 for small islands and lakes. Go around the edge in order. Do not repeat the first point.
- Shapes are drawn with soft curves. For rooms, floors and other shapes with straight sides, give only the corners and add "sharp": true.

"lines" are ${list(WAYS)}. Give 5 to 30 points, and "sharp": true for straight walls.

"pieces" are the small drawings standing on the map. x, y is the middle of the bottom of the drawing. "size" is its height, on the same 0 to 1000 scale as y. Use only these names:
${KIT.map((k) => `- ${Object.keys(k.looks).map((l) => `${k.id}/${l}`).join(', ')}${k.words ? `  (${k.name.toLowerCase()}: ${k.words})` : `  (${k.name.toLowerCase()})`}`).join('\n')}
- Choose the closest one. Use "mark/Red" for something important that nothing fits.
- Towns drawn as a dot or a small circle become "village/Thatched", or "city/Red roofs" for a capital.
- Draw mountain ranges and forests as many separate pieces that follow the same shape, up to about 150 in all.

"texts" are names that stand alone, such as seas, regions and kingdoms. x, y is the middle of the words, "size" is the height of the letters.
- The "name" of an area or a line is only a label for the editor and is not shown on the map. To show the name of a lake, river, island or forest, put it in "texts" too.
- Put the name of a town, castle or mountain in the "name" of its piece, and not in "texts" as well.
- Copy every name exactly as it is written, in its own language. Leave out anything you cannot read.

Leave out the frame, the legend, the scale bar and the compass. Do not invent places that are not in the picture. Finish the JSON completely.
`;

/** Reads JSON the way a patient person would: comments, spare commas, curly quotes and a missing end are all fine. */
export function patient(s: string, from = 0): { value: unknown; cut: boolean } {
  let i = from, cut = false; const END = Symbol('end'), skip = () => { for (;;) { while (/[\s,]/.test(s[i] ?? '')) i++; if (s.startsWith('//', i)) { while (i < s.length && s[i] !== '\n') i++; } else if (s.startsWith('/*', i)) { const e = s.indexOf('*/', i); i = e < 0 ? s.length : e + 2; } else return; } };
  const word = (close: string): string => { let out = ''; i++; for (; i < s.length; i++) { const c = s[i]!; if (close.includes(c)) { i++; return out; } if (c === '\\') { const n = s[++i] ?? ''; if (n === 'u') { const v = parseInt(s.slice(i + 1, i + 5), 16); if (!Number.isNaN(v)) out += String.fromCharCode(v); i += 4; } else out += n === 'n' ? '\n' : n === 't' ? ' ' : n; } else out += c; } cut = true; return out; };
  const read = (deep: number): unknown => { skip(); const c = s[i]; if (c === undefined || deep > 30) { cut = true; return END; }
    if (c === '[') { i++; const a: unknown[] = []; for (;;) { skip(); if (i >= s.length) { cut = true; return a; } if (s[i] === ']') { i++; return a; } if (s[i] === '}') return a; const v = read(deep + 1); if (v === END) return a; a.push(v); } }
    if (c === '{') { i++; const o: Record<string, unknown> = {}; for (;;) { skip(); if (i >= s.length) { cut = true; return o; } if (s[i] === '}') { i++; return o; } if (s[i] === ']') return o; const k = read(deep + 1); if (k === END) return o; skip(); if (s[i] !== ':') { if (i >= s.length) { cut = true; return o; } continue; } i++; const v = read(deep + 1); if (v === END) return o; if (typeof k === 'string' && k !== '__proto__') o[k] = v; } }
    if (c === '"') return word('"'); if (c === '“' || c === '”') return word('”“'); if (c === "'") return word("'");
    const m = /^[^\s,:[\]{}"]+/.exec(s.slice(i, i + 200)); if (!m) { i++; return null; } i += m[0].length; const t = m[0]; return t === 'true' ? true : t === 'false' ? false : t === 'null' ? null : Number.isNaN(+t) ? t : +t; };
  const value = read(0); return { value: value === END ? null : value, cut };
}
const obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v), num = (v: unknown): number | null => { const n = typeof v === 'string' && v.trim() ? +v : v; return typeof n === 'number' && Number.isFinite(n) ? n : null; };
const PARTS = ['areas', 'lines', 'pieces', 'texts'] as const;
function find(text: string) { let at = -1; for (let n = 0; n < 40 && (at = text.indexOf('{', at + 1)) >= 0; n++) { const r = patient(text, at); if (obj(r.value) && PARTS.some((k) => Array.isArray((r.value as Record<string, unknown>)[k]))) return { map: r.value, cut: r.cut }; } return null; }
export const looksLikeMap = (text: string) => text.length < 5e6 && text.includes('{') && /["“](areas|lines|pieces|texts)["”]\s*:/.test(text) && !!find(text);

const SAME_LAND: Record<string, string> = { grass: 'land', island: 'land', continent: 'land', field: 'land', plain: 'land', plains: 'land', swamp: 'forest', marsh: 'forest', jungle: 'forest', woods: 'forest', lake: 'water', sea: 'water', ocean: 'water', pond: 'water', bay: 'water', desert: 'sand', beach: 'sand', ice: 'snow', glacier: 'snow', mountain: 'rock', mountains: 'rock', hills: 'rock', paving: 'stone', square: 'stone', floor: 'wood' }, SAME_LINE: Record<string, string> = { path: 'road', trail: 'road', street: 'road', stream: 'river', canal: 'river', fence: 'wall', frontier: 'border', boundary: 'border' };
const low = (v: unknown) => typeof v === 'string' ? v.trim().toLowerCase() : '', one = (v: unknown) => typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, 200) : '';
/** The piece that comes closest to what was asked for. */
export function closest(v: unknown): string | null {
  const t = one(v); if (Object.hasOwn(DRAWINGS, t) && t.includes('/')) return t; const w = t.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean).flatMap((x) => x.length > 3 && x.endsWith('s') ? [x, x.slice(0, -1)] : [x]); if (!w.length) return null; let best = null as string | null, most = 0;
  for (const k of KIT) { const names = k.name.toLowerCase().split(' '), more = k.words.toLowerCase().split(' '), s = w.reduce((n, x) => n + (x === k.id ? 4 : names.includes(x) ? 3 : more.includes(x) ? 2 : 0), 0); if (!s) continue; for (const l of Object.keys(k.looks)) { const n = s + l.toLowerCase().split(' ').filter((x) => w.includes(x)).length * .5; if (n > most) { most = n; best = `${k.id}/${l}`; } } } return best;
}
export interface Brought { text: string; name: string; land: number; lines: number; pieces: number; names: number; /** Things that could not be understood. */ lost: number; /** The answer stopped in the middle. */ cut: boolean }
const MOST = 2000, LONG = 1600;
/** Turns an answer into a map file. shape: width divided by height of the real picture, when we have it. Throws in plain words when there is no map in it. */
export function bring(answer: string, shape?: number, id: () => string = () => crypto.randomUUID()): Brought {
  const f = find(answer); if (!f) throw new Error('There is no map in this text. Copy the whole answer, from the first { to the last }.'); const d = f.map, all = PARTS.map((k) => (Array.isArray(d[k]) ? d[k] as unknown[] : []).slice(0, MOST).filter(obj)), [areas, lines, pieces, texts] = all as [Record<string, unknown>[], Record<string, unknown>[], Record<string, unknown>[], Record<string, unknown>[]]; let lost = 0;
  if (d.format === 'storymap') { const a = readAtlas(JSON.stringify(d)); return { text: writeAtlas(a), name: one(d.name), land: a.areas.length, lines: a.lines.length, pieces: a.pieces.length, names: a.texts.length, lost: 0, cut: f.cut }; }
  const pts = (v: unknown): P[] => (Array.isArray(v) ? v : []).flatMap((p): P[] => { const x = num(Array.isArray(p) ? p[0] : obj(p) ? p.x : null), y = num(Array.isArray(p) ? p[1] : obj(p) ? p.y : null); return x === null || y === null ? [] : [[x, y]]; });
  // Some answers use pixels, or 0 to 1, whatever they were told.
  let mx = 0, my = 0; for (const a of [...areas, ...lines]) for (const [x, y] of pts(a.points)) { mx = Math.max(mx, x); my = Math.max(my, y); } for (const a of [...pieces, ...texts]) { mx = Math.max(mx, num(a.x) ?? 0); my = Math.max(my, num(a.y) ?? 0); }
  const w = num(d.width) ?? 0, h = num(d.height) ?? 0, told = w > 0 && h > 0 ? w / h : 0, ratio = Math.min(6, Math.max(1 / 6, shape || told || 4 / 3)), W = ratio >= 1 ? LONG : LONG * ratio, H = W / ratio, most = Math.max(mx, my), pixels = most > 1100 && w > 0 && h > 0 && mx <= w * 1.1 && my <= h * 1.1, full: P = pixels ? [w, h] : most > 1100 ? [most, most] : most > 0 && most <= 1.5 ? [1, 1] : [1000, 1000];
  const X = (v: number) => Math.min(1.2, Math.max(-.2, v / full[0])) * W, Y = (v: number) => Math.min(1.2, Math.max(-.2, v / full[1])) * H, tall = (v: unknown, or: number) => { const n = num(v); return n && n > 0 ? n / full[1] * H : or; };
  const shapeOf = (a: Record<string, unknown>, least: number): P[] | null => { let p = pts(a.points).map(([x, y]): P => [X(x), Y(y)]); if (p.length > 600) { const every = Math.ceil(p.length / 600); p = p.filter((_, i) => i % every === 0); } p = p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1]![0], q[1] - p[i - 1]![1]) > .01); const a0 = p[0], z = p[p.length - 1]; if (least === 3 && a0 && z && p.length > 3 && Math.hypot(a0[0] - z[0], a0[1] - z[1]) < .01) p.pop(); if (p.length < least) { lost++; return null; } return a.sharp === true ? p.flatMap((q): P[] => [q, [q[0], q[1]]]) : p; };
  const named = (v: unknown) => { const n = one(v); return n ? { name: n } : {}; }, colour = (v: unknown, or: string) => isColour(v) ? v : or, level = low(d.level);
  const out = { format: 'storymap', version: VERSION, level: LEVELS.includes(level) ? level : 'world', night: 0,
    areas: areas.flatMap((a) => { const points = shapeOf(a, 3); if (!points) return []; const k = low(a.kind), s = SURFACES.find((q) => q[0] === k || q[1].toLowerCase() === k || q[0] === SAME_LAND[k]) ?? SURFACES[0]!; return [{ id: id(), kind: s[0], points, fill: colour(a.fill, s[2]), ...named(a.name) }]; }),
    lines: lines.flatMap((a) => { const points = shapeOf(a, 2); if (!points) return []; const k = low(a.kind), s = WAYS.find((q) => q[0] === k || q[0] === SAME_LINE[k]) ?? WAYS[0]!; return [{ id: id(), kind: s[0], points, line: colour(a.line, s[2]), width: s[3], ...named(a.name) }]; }),
    pieces: pieces.flatMap((a) => { const x = num(a.x), y = num(a.y), n = named(a.name), drawing = closest(a.piece ?? a.drawing ?? a.kind) ?? (n.name ? 'mark/Red' : null); if (x === null || y === null || !drawing) { lost++; return []; } const t = DRAWINGS[drawing]!; return [{ id: id(), drawing, x: X(x), y: Y(y), scale: Math.min(4, Math.max(n.name ? .7 : .2 /* the editor hides names under very small pieces */, Math.round(tall(a.size, t.height * .7) / t.height * 100) / 100)), ...n }]; }), texts: [] as object[] };
  const seen = new Set(out.pieces.map((p) => low((p as { name?: string }).name))); out.texts = texts.flatMap((a) => { const text = one(a.text ?? a.name), x = num(a.x), y = num(a.y); if (!text || x === null || y === null) { lost++; return []; } return seen.has(low(text)) ? [] : [{ id: id(), text, x: X(x), y: Y(y), size: Math.round(Math.min(90, Math.max(12, tall(a.size, 26)))) }]; });
  if (!out.areas.length && !out.lines.length && !out.pieces.length && !out.texts.length) throw new Error('The answer has no land, roads, pieces or names in it. Ask for it again.');
  const map = readAtlas(JSON.stringify(out)); for (const p of map.pieces) map.drawings[p.drawing] = DRAWINGS[p.drawing]!;
  return { text: writeAtlas(map), name: one(d.name), land: out.areas.length, lines: out.lines.length, pieces: out.pieces.length, names: out.texts.length + out.pieces.filter((p) => 'name' in p).length, lost, cut: f.cut };
}
