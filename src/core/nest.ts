// Which map is inside which. A piece that leads to a map decides; without one, the folders do. Names and levels never matter.
const dir = (p: string) => p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '', base = (p: string) => p.slice(p.lastIndexOf('/') + 1).replace(/\.[^.]+$/, '');
/** For each map, the maps that have a piece leading into it. */
export type Links = Map<string, string[]>;
/** The nearest folder above that clearly has one main map. The top of the vault never counts: a map there does not own everything. */
function byFolder(path: string, maps: string[]): string | null {
  let d = dir(path), from = '';
  while (d) {
    from = d.slice(d.lastIndexOf('/') + 1); d = dir(d); if (!d) break;
    const here = maps.filter((p) => dir(p) === d && p !== path), m = here.find((p) => base(p) === from) ?? here.find((p) => base(p) === d.slice(d.lastIndexOf('/') + 1)) ?? (here.length === 1 ? here[0]! : null);
    if (m) return m;
  }
  return null;
}
export function parentOf(path: string, maps: string[], links?: Links): string | null {
  const linked = (links?.get(path) ?? []).filter((p) => p !== path && maps.includes(p)), folder = byFolder(path, maps);
  return linked.length ? (folder && linked.includes(folder) ? folder : [...linked].sort()[0]!) : folder;
}
/** Maps that belong inside this one. A map at the top of the vault is also offered every map that belongs nowhere yet. */
export const childrenOf = (path: string, maps: string[], links?: Links) => maps.filter((p) => { if (p === path) return false; const up = parentOf(p, maps, links); return up === path || (up === null && !dir(path) && !!dir(p)); }).sort();
export function trail(path: string, maps: string[], links?: Links): string[] { const out = [path]; let p = parentOf(path, maps, links); while (p && !out.includes(p)) { out.unshift(p); p = parentOf(p, maps, links); } return out; }
export interface Branch { path: string; inside: Branch[] }
/** Every map exactly once, as a tree. Maps that lead into each other in a circle are still shown. */
export function tree(maps: string[], links?: Links): Branch[] {
  const kids = new Map<string | null, string[]>(), seen = new Set<string>(), order = (a: string, b: string) => base(a).localeCompare(base(b)) || a.localeCompare(b);
  for (const p of [...maps].sort(order)) { const up = parentOf(p, maps, links); kids.set(up, [...(kids.get(up) ?? []), p]); }
  const grow = (p: string): Branch => { seen.add(p); return { path: p, inside: (kids.get(p) ?? []).filter((k) => !seen.has(k)).map(grow) }; };
  const out = (kids.get(null) ?? []).map(grow); for (const p of [...maps].sort(order)) if (!seen.has(p)) out.push(grow(p)); return out;
}
export const folderOf = dir;
/** Where a new map inside this one goes: a folder of its own, next to this map. */
export const folderFor = (path: string, name: string) => (dir(path) ? dir(path) + '/' : '') + name;
// eslint-disable-next-line no-control-regex -- control characters are exactly what must go
export const safeName = (s: string) => s.replace(/[\\/:*?"<>|#^[\]\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '').slice(0, 80) || 'Map';
/** Finds a linked map even when its folders were moved outside Obsidian: the only map whose path ends the same way. */
export function findMap(path: string, maps: string[]): string | null { if (maps.includes(path)) return path; const parts = path.split('/'); for (let i = 0; i < parts.length; i++) { const end = '/' + parts.slice(i).join('/'), hits = maps.filter((m) => ('/' + m).endsWith(end)); if (hits.length === 1) return hits[0]!; if (hits.length) return null; } return null; }
