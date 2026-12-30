// People's own pieces. A file named like a built-in piece takes its place; any other name is a new piece or a new look.
import { goodDrawing, type Drawing } from './atlas'; import { DRAWINGS, KIT, type Kind } from './kit';
export interface Own { /** The drawing name used in maps, such as "castle/Stone". */ name: string; kind: string; label: string; look: string; image?: string; rive?: string; size?: [number, number]; /** The pack it came from; without it, it is the person's own. */ pack?: string }
/** A background picture. One named after a level, such as Universe.png, is used on every map of that level. */
export interface Backdrop { name: string; /** The picture, or the animation when there is no picture. */ path: string; rive?: string; pack?: string }
/** Where the first version of an edited picture is kept. Nothing in it shows up on maps. */
export const KEPT = 'Originals';
export const BACKS = 'Backgrounds', BACK_FILES = ['webp', 'png', 'jpg', 'jpeg', 'svg', 'riv'];
export const STILLS = ['svg', 'png', 'webp'], PIECE_FILES = [...STILLS, 'riv'];
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase(), isBacks = (folder: string | undefined) => !!folder && /^backgrounds?$/i.test(folder), isKept = (parts: string[]) => parts.some((s) => same(s, KEPT)), under = (p: string, folder: string) => !!folder && p.startsWith(folder + '/');
/** Reads the names of the files in the pieces folder: Castle/Stone.png, Dragon/Red.svg, or just Dragon.png. */
export function shelve(files: string[], folder: string): Map<string, Own> {
  const out = new Map<string, Own>(), top = folder ? folder + '/' : ''; if (!top) return out;
  for (const f of [...files].sort()) {
    if (!f.startsWith(top)) continue; const parts = f.slice(top.length).split('/'), file = parts.pop()!, dot = file.lastIndexOf('.'), ext = file.slice(dot + 1).toLowerCase(), stem = file.slice(0, dot); if (dot < 1 || !PIECE_FILES.includes(ext) || isBacks(parts[parts.length - 1]) || isKept(parts)) continue;
    const group = parts.pop() ?? stem, kit = KIT.find((k) => same(k.id, group) || same(k.name, group)), alone = f === top + file, looks = kit ? Object.keys(kit.looks) : [], look = alone && kit ? looks[0]! : looks.find((l) => same(l, stem)) ?? stem;
    const kind = kit?.id ?? [...out.values()].find((o) => same(o.kind, group))?.kind ?? group, name = [...out.keys()].find((n) => same(n, `${kind}/${look}`)) ?? `${kind}/${look}`, o: Own = out.get(name) ?? { name, kind, label: kit?.name ?? group, look }; out.set(name, o);
    if (ext === 'riv') o.rive ??= f; else if (!o.image || STILLS.indexOf(ext) < STILLS.findIndex((s) => o.image!.toLowerCase().endsWith('.' + s))) o.image = f;
  }
  return out;
}
/** The background pictures in a folder, by name. */
export function backdrops(files: string[], folder: string): Backdrop[] {
  const out: Backdrop[] = [], /* settings without a picture are a drawn shape or a colour; beside a picture they belong to it */ rank = (p: string) => [...BACK_FILES, 'json'].indexOf(p.split('.').pop()!.toLowerCase());
  for (const f of [...files].sort()) { if (!under(f, folder)) continue; const parts = f.split('/'), file = parts.pop()!, dot = file.lastIndexOf('.'); if (dot < 1 || rank(f) < 0 || !isBacks(parts[parts.length - 1])) continue; const name = file.slice(0, dot), riv = /\.riv$/i.test(f) ? { rive: f } : {}, had = out.find((o) => same(o.name, name)); if (!had) out.push({ name, path: f, ...riv }); else { Object.assign(had, riv); if (rank(f) < rank(had.path)) had.path = f; } }
  return out;
}
/** The packs there are: each folder in the packs folder that has anything in it is one. */
export function packsIn(files: string[], folder: string): string[] { const out = new Set<string>(); for (const f of files) if (under(f, folder)) { const parts = f.slice(folder.length + 1).split('/'); if (parts.length > 1) out.add(parts[0]!); } return [...out].sort((a, b) => a.localeCompare(b)); }
export interface Shelves { pieces: Map<string, Own>; grounds: Backdrop[] }
/** What maps look like now: the person's own things first, then the chosen pack. Whatever neither has stays built in. */
export function dressing(files: string[], own: string, packs: string, pack: string): Shelves {
  const mine = under(packs, own) ? files.filter((f) => !under(f, packs)) : files, from = packs && pack ? `${packs}/${pack}` : '', pieces = from ? shelve(files, from) : new Map<string, Own>(); for (const o of pieces.values()) o.pack = pack; for (const [n, o] of shelve(mine, own)) { const twin = [...pieces.keys()].find((k) => same(k, n)); if (twin && twin !== n) pieces.delete(twin); pieces.set(n, o); }
  const grounds = backdrops(mine, own); if (from) for (const g of backdrops(files, from)) if (!grounds.some((q) => same(q.name, g.name))) grounds.push({ ...g, pack }); return { pieces, grounds };
}
/** The background every map of this level gets, if there is one. */
export const usualGround = (all: Backdrop[], level: string) => all.find((g) => same(g.name, level)) ?? null;
/** The files of a new pack: every built-in piece as a drawing to change, and a note that explains it. */
export function starterPack(levels: string[]): Record<string, string> {
  const out: Record<string, string> = {}; for (const k of KIT) for (const [look, d] of Object.entries(k.looks)) out[`${k.name}/${look}.svg`] = drawingSvg(d);
  out['Read me.md'] = `# About this pack

Everything in this folder is one pack. To share it, zip the folder. To use someone's pack, unzip it into your packs folder and choose it in the settings of Writer Maps.

- **Change a piece:** open its SVG in a drawing program and save it, or put a PNG or WebP with the same name in its place.
- **Delete what you did not change.** Those pieces then stay built in, with their lights and movement.
- **Add a new piece:** \`Dragon/Red.png\` becomes a red dragon.
- **Backgrounds:** put pictures in a folder called \`${BACKS}\`. These names are used by themselves: ${levels.join(', ')}. For example \`${BACKS}/Universe.jpg\`. Any other name can be picked on a map.
- **Only share pictures you made or may share.** Write here who made them.
`; return out;
}
/** Shown for a new piece while there is no still picture that can be drawn. */
const BLANK = { width: 100, height: 100, shapes: [{ path: 'M14 30L86 30L86 96L14 96Z', fill: '#c9b48a', line: '#6b4a33', width: 3 }, { path: 'M14 30L86 96M86 30L14 96', line: '#6b4a33', width: 3 }] };
/** How an own piece goes into the map file: the picture, and plain shapes for anyone who cannot load it. */
export function ownDrawing(o: Own): Drawing {
  const built = Object.hasOwn(DRAWINGS, o.name) ? DRAWINGS[o.name]! : null, files = { ...(o.image ? { image: o.image } : {}), ...(o.rive ? { rive: o.rive } : {}) }; if (built) return { ...built, moves: undefined, ...files };
  const [w, h] = o.size ?? [1, 1], k = 100 / Math.max(w, h), W = Math.max(8, Math.round(w * k)), H = Math.max(8, Math.round(h * k)), sx = W / 100, sy = H / 100;
  return { width: W, height: H, anchor: [W / 2, H], ...files, shapes: BLANK.shapes.map((s) => ({ ...s, path: s.path.replace(/(\d+) (\d+)/g, (_, x, y) => `${Math.round(+x * sx * 10) / 10} ${Math.round(+y * sy * 10) / 10}`) })) };
}
const thing = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** The same content, whatever the order of the keys. */
function alike(a: unknown, b: unknown): boolean { if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => alike(v, b[i])); if (!thing(a) || !thing(b)) return a === b; return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => alike(a[k], b[k])); }
/** Did this plugin put this drawing in a map file by itself: a built-in one, or one with a picture from the folders of pieces and packs? */
export function madeHere(name: string, v: unknown, homes: string[]): boolean {
  if (!thing(v)) return false; const { image, rive, kept: _, ...rest } = v, files = [image, rive].filter((f) => f !== undefined), built = Object.hasOwn(DRAWINGS, name) ? DRAWINGS[name]! : null; if (!files.every((f) => typeof f === 'string' && homes.some((d) => under(f, d)))) return false;
  if (built) return alike(rest, built) || (files.length > 0 && alike(rest, { ...built, moves: undefined })); return files.length > 0 && typeof rest.width === 'number' && typeof rest.height === 'number' && alike(rest, ownDrawing({ name: '', kind: '', label: '', look: '', size: [rest.width, rest.height] }));
}
const told = new WeakMap<object, { name: string; homes: string[]; v: unknown }>();
/** The drawing another program put in the file under this name, or undefined when it is only what this plugin wrote there. Remembers its answer: drawings are asked for on every frame. */
export function theirs(name: string, had: unknown, homes: string[]): unknown { if (had === undefined || had === null) return undefined; if (!thing(had)) return had; const was = told.get(had); if (was?.name === name && was.homes === homes) return was.v; const v = madeHere(name, had, homes) ? had.kept : had; told.set(had, { name, homes, v }); return v; }
/** What a piece looks like: the person's own picture or the pack, then what the file says, then what is built in. */
export function shownAs(name: string, had: unknown, mine: Drawing | undefined, homes: string[]): Drawing | null { if (mine) return mine; const v = theirs(name, had, homes); return goodDrawing(v) ? v : Object.hasOwn(DRAWINGS, name) ? DRAWINGS[name]! : (had as Drawing | undefined) ?? null; }
/** What the file says about a drawing in use. What another program made is never lost: it waits in `kept` while an own picture or a pack takes its place. */
export function savedAs(name: string, had: unknown, mine: Drawing | undefined, homes: string[]): unknown { const v = theirs(name, had, homes); return mine ? v === undefined ? mine : { ...mine, kept: v } : v ?? (Object.hasOwn(DRAWINGS, name) ? DRAWINGS[name] : had); }
/** All pieces to choose from: the built-in ones with any added looks, then new ones. */
export function kitWith(own: Map<string, Own>): Kind[] {
  const out: Kind[] = KIT.map((k) => ({ ...k, looks: { ...k.looks } }));
  for (const o of own.values()) { let k = out.find((q) => q.id === o.kind); if (!k) out.push(k = { id: o.kind, name: o.label, levels: '', words: 'mine own', looks: {} }); k.looks[o.look] = ownDrawing(o); }
  return out;
}
/** Where a picture goes to take the place of a drawing. */
export function fileFor(folder: string, drawing: string, ext: string): string { const [id, look] = drawing.split('/') as [string, string?], k = KIT.find((q) => q.id === id); return `${folder}/${k?.name ?? id}/${look ?? Object.keys(k?.looks ?? {})[0] ?? id}.${ext}`; }
/** One drawing as an ordinary picture file, to change in any drawing program. */
export const drawingSvg = (d: Drawing) => `<svg xmlns="http://www.w3.org/2000/svg" width="${d.width * 4}" height="${d.height * 4}" viewBox="0 0 ${d.width} ${d.height}">${(d.shapes ?? []).map((s) => `<path d="${s.path}" fill="${s.fill ?? 'none'}"${s.line ? ` stroke="${s.line}" stroke-width="${s.width ?? 1}" stroke-linecap="round" stroke-linejoin="round"` : ''}/>`).join('')}</svg>\n`;
