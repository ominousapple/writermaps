// The whole map as one ordinary SVG picture, for printing and for any other program.
import { atNight, borderOf, holds, stack, type Stroke } from './stack';
import { pictureKey, sizeAt, spots } from './spread'; import { outline, shapeOf, wayOf } from './shape'; import { areaPath, fileOf, good, goodDrawing, groundOn, TILE, isColour, linePath, middle, showsOf, type Area, type Line, type Piece, type Atlas, type Drawing, type Ground } from './atlas';
/** The colour behind everything, by level. */
export const GROUNDS: Record<string, string> = { stars: '#141a33', sea: '#5aa3b5', grass: '#9fc27c', stone: '#8d8a84', dark: '#3a322d' }, LEVEL_GROUND: Record<string, string> = { universe: 'stars', planet: 'stars', world: 'sea', island: 'sea', town: 'grass', building: 'stone', room: 'dark' };
export const groundOf = (level: string) => GROUNDS[Object.hasOwn(LEVEL_GROUND, level) ? LEVEL_GROUND[level]! : 'sea']!;
// eslint-disable-next-line no-control-regex -- control characters are exactly what must go
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
export interface Box { x: number; y: number; width: number; height: number }
export interface SvgOptions {
  /** Black lines on white paper. */ ink?: boolean; /** Turns a vault path into something the picture can load, such as a data: address. */ image?: (path: string) => string | null; /** How wide and tall such a picture is; only the proportions matter. */ sizes?: (path: string) => [number, number] | null;
  /** The maps seen through cutouts. Without it, a cutout is a plain shape. */ map?: (path: string) => Atlas | null; /** What a still background fills, when box is only a part of the picture, such as one page of a poster. */ back?: Box; /** Ready-made SVG to lay over everything, in map positions. */ over?: string; /** Show just this part. */ box?: Box;
  /** Everything the editor shows: waves, stars, floors, and names under pieces. Leave it out for small pictures. */ detail?: boolean;
  /** How many screen pixels one map unit would get in the editor. Decides how big names are. Worked out from the box when left out. */ z?: number; /** Width and height of the picture itself. */ size?: [number, number];
}
/** How deep cutouts within cutouts are drawn. Maps may show each other, so this must end. */
export const DEEPEST = 3;
const n = (v: number) => String(Math.round(v * 100) / 100), numOr = (v: unknown, or: number) => typeof v === 'number' && Number.isFinite(v) ? v : or;
/** Everything on the map, with some room around it. */
export function boxOf(d: Atlas): Box {
  let a = Infinity, b = -Infinity, c = Infinity, e = -Infinity; const see = (x: number, y: number) => { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); e = Math.max(e, y); };
  for (const q of [...good(d, 'areas'), ...good(d, 'lines')]) for (const p of q.points) see(p[0], p[1]);
  for (const p of good(d, 'pieces')) { const w = Object.hasOwn(d.drawings, p.drawing) ? d.drawings[p.drawing] : null, s = Math.abs(p.scale ?? 1); see(p.x, p.y); if (!goodDrawing(w)) continue; const up = Math.max(w.anchor[1], w.height - w.anchor[1]) * s, side = Math.max(w.anchor[0], w.width - w.anchor[0]) * s, r = p.turn ? Math.hypot(up, side) : 0; see(p.x - (r || side), p.y - (r || w.anchor[1] * s)); see(p.x + (r || side), p.y + (r || (w.height - w.anchor[1]) * s)); }
  for (const t of good(d, 'texts')) { const s = numOr(t.size, 20); see(t.x - t.text.length * s * .3, t.y - s); see(t.x + t.text.length * s * .3, t.y + s); } for (const t of good(d, 'notes')) see(t.x, t.y);
  if (a > b) see(0, 0); return { x: a - 60, y: c - 60, width: b - a + 120, height: e - c + 120 };
}
/** How big the editor would show this much of a map on an ordinary screen. */
export const zoomOf = (b: Box) => Math.min(1100 / b.width, 760 / b.height);
interface Job { o: SvgOptions; id: (kind: string) => string; defs: string[]; pictures: Map<string, string> }
export function toSvg(d: Atlas, o: SvgOptions = {}): string {
  let k = 0; const b = o.box ?? boxOf(d), j: Job = { o, id: (kind) => kind + ++k, defs: [], pictures: new Map() }, out = paint(d, j, 0, b, o.z ?? zoomOf(b), o.back ?? b);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x} ${b.y} ${b.width} ${b.height}"${o.size ? ` width="${o.size[0]}" height="${o.size[1]}"` : ''}>${j.defs.length ? `<defs>${j.defs.join('')}</defs>` : ''}${out.join('')}${o.over ?? ''}</svg>\n`;
}
/** Colours at night, as the editor paints them. */
const dusk = (c: string, night: number) => night < .01 ? c : '#' + [[1, .3, 12], [3, .36, 22], [5, .5, 44]].map(([i, k, p]) => { const v = parseInt(c.slice(i, i! + 2), 16); return Math.min(255, Math.round(v + (v * k! + p! - v) * Math.min(1, night))).toString(16).padStart(2, '0'); }).join('') + c.slice(7);
const alpha = (c: string) => c.length > 7 ? parseInt(c.slice(7), 16) / 255 : 1, light = (c: string) => parseInt(c.slice(1, 3), 16) * .3 + parseInt(c.slice(3, 5), 16) * .59 + parseInt(c.slice(5, 7), 16) * .11;
const kindOf = (level: string) => Object.hasOwn(LEVEL_GROUND, level) ? LEVEL_GROUND[level]! : 'sea';
/** Waves, stars or grass: the same ones the editor has, standing still, and never more than a few thousand. */
function scatter(kind: string, b: Box, z: number): string {
  if (!['stars', 'sea', 'grass'].includes(kind)) return ''; let step = 46; while (step * z < 30 || (b.width / step) * (b.height / step) > 4000) step *= 2; const u = step / 46, dots: string[] = [], out: string[] = [];
  for (let j = Math.floor(b.y / step) - 1; j * step < b.y + b.height + step; j++) for (let i = Math.floor(b.x / step) - 1; i * step < b.x + b.width + step; i++) { const r = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5) % 1, x = (i + r) * step, y = (j + (r * 7.3) % 1) * step;
    if (kind === 'stars') dots.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n((.6 + r * 1.3) * u)}" opacity="${n(.25 + .55 * Math.abs(Math.sin(r * 40)))}"/>`);
    else if (kind === 'sea' && r <= .5) { const w = Math.sin(r * 40), at = x + w * 6 * u; if (w > -.9) dots.push(`<path d="M${n(at)} ${n(y)}q${n(7 * u)} ${n(-4 * u)} ${n(14 * u)} 0" opacity="${n(.5 + .5 * w)}"/>`); }
    else if (kind === 'grass' && r <= .45) out.push(`M${n(x)} ${n(y)}l${n(-2 * u)} ${n(-6 * u)}M${n(x + 3 * u)} ${n(y)}l${n(u)} ${n(-7 * u)}`); }
  return kind === 'stars' ? `<g fill="#ffffff">${dots.join('')}</g>` : kind === 'sea' ? `<g fill="none" stroke="#ffffff" stroke-opacity=".3" stroke-linecap="round" stroke-width="${n(1.6 * u)}">${dots.join('')}</g>` : `<path d="${out.join('')}" fill="none" stroke="#3c5f2d" stroke-opacity=".3" stroke-linecap="round" stroke-width="${n(1.5 * u)}"/>`;
}
/** Planks or paving inside a floor. */
function floor(a: Area): string {
  const [mx, my] = middle(a.points), xs = a.points.map((q) => q[0]), ys = a.points.map((q) => q[1]), w = 2 * (xs.reduce((p, q) => Math.max(p, q)) - mx), t = 2 * (ys.reduce((p, q) => Math.max(p, q)) - my), x0 = mx - w / 2, y0 = my - t / 2, gap = a.kind === 'wood' ? 26 : 32; if (t / gap >= 400) return ''; let s = '';
  for (let y = y0, j = 0; y < y0 + t; y += gap, j++) { s += `M${n(x0)} ${n(y)}h${n(w)}`; if (w / 110 < 200) for (let x = x0 + (j % 2) * 55; x < x0 + w; x += 110) s += `M${n(x)} ${n(y)}v${gap}`; } return s;
}
/** A link to a note, as big as the editor shows it. */
export function noteSvg(file: string, x: number, y: number, z: number, ink = false): string { const name = file.split('/').pop()!.replace(/\.[^.]+$/, ''), f = 13 / z, w = (name.length * .56 + 1.4) * f; return `<rect x="${n(x - w / 2)}" y="${n(y - f)}" width="${n(w)}" height="${n(2 * f)}" rx="${n(f * .4)}" fill="${ink ? '#ffffff' : '#fbf6e6'}" stroke="${ink ? '#000000' : '#2b2622'}" stroke-opacity="${ink ? 1 : .25}" stroke-width="${n(f * .08)}"/><text x="${n(x)}" y="${n(y)}" font-size="${n(f)}" text-anchor="middle" dominant-baseline="central" font-family="Inter, 'Segoe UI', system-ui, sans-serif" fill="#2b2622">${esc(name)}</text>`; }
/** Someone's own background picture, with its veil. */
function backdrop(g: Ground, j: Job, box: Box, back: Box, or: string, z: number): string {
  if (g.shape) { const s = shapeOf(g.shape), { at, size } = spots(g, 1, box, z), many = s.move && !g.together && wayOf(s) !== 'travel' ? 8 : 1, ids = Array.from({ length: many }, (_, i) => { const id = j.id('shape'), { d, line } = outline(s, size, i / many); j.defs.push(`<path id="${id}" d="${d}"/>`); return [id, line] as const; }), line = ids[0]![1], tint = isColour(g.tint) ? g.tint : '#ffffff';
    return `<g ${line ? `fill="none" stroke="${tint}" stroke-width="${n(line)}" stroke-linecap="round" stroke-linejoin="round"` : `fill="${tint}"`}>${at.map(([x, y, r]) => `<use href="#${ids[Math.floor(r * many)]![0]}" transform="translate(${n(x)} ${n(y)}) scale(${n(sizeAt(g, r))})"/>`).join('')}</g>` + (g.soften ? `<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" fill="${isColour(g.colour) ? g.colour : or}" fill-opacity="${n(g.soften)}"/>` : ''); }
  const file = fileOf(g), key = pictureKey(g), src = file && ((key && j.o.image?.(key)) || j.o.image?.(file)); if (!src) return ''; const veil = g.soften ? `<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" fill="${isColour(g.colour) ? g.colour : or}" fill-opacity="${n(g.soften)}"/>` : '';
  if (g.spread) { const [w, t] = j.o.sizes?.(file) ?? [1, 1], { at, size } = spots(g, t / w, box, z), k = j.id('spot'), tall = size * t / w; j.defs.push(`<image id="${k}" href="${esc(src)}" width="${n(size)}" height="${n(tall)}" preserveAspectRatio="none"/>`); return at.map(([x, y]) => `<use href="#${k}" x="${n(x - size / 2)}" y="${n(y - tall / 2)}"/>`).join('') + veil; }
  if (g.still) return `<image href="${esc(src)}" x="${back.x}" y="${back.y}" width="${back.width}" height="${back.height}" preserveAspectRatio="xMidYMid slice"/>${veil}`;
  const s = g.size ?? TILE, [w, t] = j.o.sizes?.(file) ?? [1, 1], hh = s * t / w, id = j.id('tile'), x0 = Math.floor(box.x / s), x1 = Math.ceil((box.x + box.width) / s), y0 = Math.floor(box.y / hh), y1 = Math.ceil((box.y + box.height) / hh); if ((x1 - x0) * (y1 - y0) > 3000) return ''; j.defs.push(`<image id="${id}" href="${esc(src)}" width="${n(s * 1.001)}" height="${n(hh * 1.001)}" preserveAspectRatio="none"/>`); let out = '';
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const fx = x & 1, fy = y & 1; out += `<use href="#${id}" transform="translate(${n((x + fx) * s)} ${n((y + fy) * hh)}) scale(${fx ? -1 : 1} ${fy ? -1 : 1})"/>`; } return out + veil;
}
/** box is the part that can be seen, in this map's own positions. */
function paint(d: Atlas, j: Job, depth: number, box: Box, z: number, back = box): string[] {
  const { o } = j, out: string[] = [], ink = !!o.ink, kind = kindOf(d.level), night = ink || kind === 'stars' ? 0 : Math.max(0, Math.min(1, numOr(d.night, 0))), c = (v: unknown, or: string) => isColour(v) ? v : or, pen = Math.max(1, 1.5 / z);
  const whole = (fill: string, more = '') => `<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" fill="${fill}"${more}/>`, words = (x: number, y: number, size: number, t: string, face: string, more = '') => out.push(`<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" text-anchor="middle" dominant-baseline="middle" ${face} fill="${ink ? '#000000' : '#ffffff'}" stroke="${ink ? '#ffffff' : '#1a1a1a'}" stroke-opacity="${ink ? 1 : .6}" stroke-width="${n(size * (ink ? .22 : .16))}" stroke-linejoin="round" paint-order="stroke"${more}>${esc(t)}</text>`);
  const g = ink ? null : groundOn(d), own = !!g && !!(fileOf(g) || g.colour || g.shape); out.push(whole(ink ? '#ffffff' : own ? c(g.colour, GROUNDS[kind]!) : GROUNDS[kind]!)); if (own) out.push(backdrop(g, j, box, back, GROUNDS[kind]!, z)); else if (o.detail && !ink) out.push(scatter(kind, box, z));
  if (night > .01) out.push(whole('#0c1836', ` fill-opacity="${n(.66 * night)}"`));
  const dim = (v: string) => atNight(v, night), all = stack(d), edges = (p: string, l: Stroke[], f = dim) => { for (const e of ink ? l.slice(0, 1) : l) out.push(`<path d="${p}" fill="none" stroke="${ink ? '#000000' : f(e.colour)}" stroke-width="${n(ink ? pen * 1.3 : e.width)}" stroke-linecap="round" stroke-linejoin="round"${e.dash ? ` stroke-dasharray="${e.dash.map((q) => n(ink ? q / e.width * pen * 1.3 : q)).join(' ')}"` : ''}/>`); };
  const land = (a: Area) => { const p = areaPath(a.points), border = borderOf(a); if (ink) { out.push(`<path d="${p}" fill="#ffffff"${border ? '' : ` stroke="#000000" stroke-width="${n(pen * 1.3)}" stroke-linejoin="round"`}/>`); if (border) edges(p, border); return; }
    if (border) { /* its own border takes the place of the coast */ } else if (own && !g.spread) out.push(`<path d="${p}" fill="none" stroke="${dim('#000000')}" stroke-opacity=".16" stroke-width="16" stroke-linejoin="round"/>`); else if (kind === 'sea' && ['land', 'sand', 'forest'].includes(a.kind)) out.push(`<path d="${p}" fill="none" stroke="${dim('#bee8ec')}" stroke-opacity=".4" stroke-width="46" stroke-linejoin="round"/><path d="${p}" fill="none" stroke="${dim('#ecd9a8')}" stroke-width="18" stroke-linejoin="round"/>`); out.push(`<path d="${p}" fill="${dim(c(a.fill, '#9fc27c'))}"/>`);
    const edge = a.kind === 'land' && kind === 'sea' && !border, lines = a.kind === 'wood' || a.kind === 'stone' ? floor(a) : ''; if (o.detail && (edge || lines)) { const k = j.id('in'); out.push(`<clipPath id="${k}"><path d="${p}"/></clipPath><path clip-path="url(#${k})" d="${edge ? p : lines}" fill="none" stroke="${dim(edge ? '#50783c' : '#3c2819')}" stroke-opacity="${edge ? .18 : .2}" stroke-width="${edge ? 60 : 1.5}"/>`); } if (border) edges(p, border); };
  const line = (l: Line) => { const p = linePath(l.points), w = numOr(l.width, 7), way = (col: string, wide: number, more = '') => out.push(`<path d="${p}" fill="none" stroke="${col}" stroke-width="${n(wide)}" stroke-linecap="round" stroke-linejoin="round"${more}/>`);
    if (ink) { if (l.kind === 'wall') way('#000000', Math.max(w * .6, pen * 2)); else if (l.kind === 'river') { way('#000000', w * .8 + pen * 2); way('#ffffff', w * .8); } else way('#000000', pen * 1.2, ` stroke-dasharray="${l.kind === 'border' ? `${n(pen * 9)} ${n(pen * 4)} 0 ${n(pen * 4)}` : `${n(pen * 5)} ${n(pen * 4)}`}"`); return; }
    if (l.kind === 'wall') way(dim('#000000'), w, ' stroke-opacity=".25" transform="translate(3 5)"'); way(dim(c(l.line, '#e8d6a8')), w, l.kind === 'border' ? ' stroke-dasharray="14 12"' : ''); };
  const piece = (p: Piece) => { const w = Object.hasOwn(d.drawings, p.drawing) ? d.drawings[p.drawing] : null, s = p.scale ?? 1; if (!goodDrawing(w)) { out.push(`<circle cx="${p.x}" cy="${p.y}" r="6"/>`); return; } const lit = typeof p.light === 'boolean' ? p.light : (night - .3) * 2 > .5;
    out.push(`<g transform="translate(${p.x} ${p.y}) rotate(${numOr(p.turn, 0)}) scale(${p.flip ? -s : s} ${s}) translate(${-w.anchor[0]} ${-w.anchor[1]})">${typeof p.name === 'string' && p.name ? `<title>${esc(p.name)}</title>` : ''}${drawn(w, j, night, lit)}</g>`); };
  // like a window onto the other map
  const cutout = (a: Area) => { const s = showsOf(a)!, p = areaPath(a.points), border = borderOf(a), other = depth < DEEPEST ? o.map?.(s.map) : null;
    if (other) { const k = j.id('cut'), [mx, my] = middle(a.points), xs = a.points.map((q) => q[0]), ys = a.points.map((q) => q[1]), w = 2 * (xs.reduce((q, r) => Math.max(q, r)) - mx) / s.zoom, t = 2 * (ys.reduce((q, r) => Math.max(q, r)) - my) / s.zoom; out.push(`<clipPath id="${k}"><path d="${p}"/></clipPath><g clip-path="url(#${k})"><g transform="translate(${mx} ${my}) scale(${s.zoom}) translate(${-s.x} ${-s.y})">${paint(other, j, depth + 1, { x: s.x - w / 2, y: s.y - t / 2, width: w, height: t }, z * s.zoom).join('')}</g></g>`); }
    if (border) { if (!other) out.push(`<path d="${p}" fill="${ink ? '#ffffff' : c(a.fill, '#c9c2b2')}"/>`); edges(p, border, (v) => v); } else out.push(`<path d="${p}" fill="${other ? 'none' : ink ? '#ffffff' : c(a.fill, '#c9c2b2')}" stroke="${ink ? '#000000' : '#5b4a36'}" stroke-width="${ink ? n(pen * 2) : 5}" stroke-linejoin="round"/>`); };
  for (const t of all) if (t.list === 'pieces') piece(t.item); else if (t.list === 'lines') line(t.item); else if (t.cut) cutout(t.item); else land(t.item);
  const georgia = 'font-family="Georgia, \'Times New Roman\', serif" font-weight="bold"', plain = 'font-family="Inter, \'Segoe UI\', system-ui, sans-serif" font-weight="600"';
  for (const t of good(d, 'texts')) words(t.x, t.y, o.detail ? Math.max(9 / z, Math.min(160 / z, numOr(t.size, 20))) : numOr(t.size, 20), t.text, georgia);
  if (o.detail) { for (const t of good(d, 'notes')) { out.push(noteSvg(t.file, t.x, t.y, z, ink)); }
    for (const [i, q] of all.entries()) if (q.list === 'pieces' && typeof q.item.name === 'string' && q.item.name && z * (q.item.scale ?? 1) > .28 && !all.slice(i + 1).some((t) => t.list === 'areas' && holds(t.item.points, [q.item.x, q.item.y]))) { const p = q.item as Piece & { name: string }; const w = Object.hasOwn(d.drawings, p.drawing) ? d.drawings[p.drawing] : null, low = goodDrawing(w) ? (w.height - w.anchor[1]) * (p.scale ?? 1) : 0; words(p.x, p.y + low + 13 / z, 14 / z, p.name, plain); } }
  return out;
}
function drawn(w: Drawing, j: Job, night: number, lit: boolean): string {
  const { o } = j, src = w.image && o.image?.(w.image);
  if (src) { const key = `${w.width} ${w.height} ${src}`; let k = j.pictures.get(key); if (!k) { j.pictures.set(key, k = j.id('pic')); j.defs.push(`<image id="${k}" href="${esc(src)}" width="${w.width}" height="${w.height}" preserveAspectRatio="xMidYMax meet"/>`); } return `<use href="#${k}"${o.ink ? ' style="filter:grayscale(1)"' : night > .01 ? ` style="filter:brightness(${n(1 - .55 * night)}) saturate(${n(1 - .3 * night)})"` : ''}/>`; }
  if (!w.shapes) return `<rect width="${w.width}" height="${w.height}" fill="none" stroke="#000000"/>`;
  return w.shapes.map((q) => { const end = ' stroke-linecap="round" stroke-linejoin="round"/>'; if (!o.ink) return `<path d="${q.path}" fill="${q.light && lit ? q.light : q.fill ? dusk(q.fill, night) : 'none'}"${q.line ? ` stroke="${dusk(q.line, night)}" stroke-width="${q.width ?? 1}"` : ''}${end}`;
    if (q.fill && alpha(q.fill) < .7) return ''; /* shadows and shading are only smudges in ink */ return q.fill ? `<path d="${q.path}" fill="${light(q.fill) < 62 ? '#000000' : '#ffffff'}" stroke="#000000" stroke-width="1"${end}` : `<path d="${q.path}" fill="none" stroke="#000000" stroke-width="${Math.max(.8, Math.min(2, q.width ?? 1))}"${end}`; }).join('');
}
