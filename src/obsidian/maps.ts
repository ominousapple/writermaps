// Keeps track of every map in the vault: what it leads to, and a small picture of it. Only reads.
import { TFile, type App } from 'obsidian';
import { good, readAtlas } from '../core/atlas'; import { findMap, type Links } from '../core/nest'; import { marksSvg, readSheet } from '../core/sheet'; import { toSvg } from '../core/svg';
export const EXT = 'storymap', SHEET = 'storysheet', ours = (f: { extension: string }) => f.extension === EXT || f.extension === SHEET, isSheet = (path: string) => path.endsWith('.' + SHEET);
export class Maps {
  private known = new Map<string, { inside: string[]; level: string }>(); private over = new Map<string, string>(); private made: Links | null = null; private pictures = new Map<string, { at: number; url: string }>();
  constructor(private app: App) {}
  paths() { return this.app.vault.getFiles().filter((f) => f.extension === EXT).map((f) => f.path); }
  /** Every sheet, or those over one map. */
  sheets(map?: string) { const all = this.paths(); return this.app.vault.getFiles().filter((f) => f.extension === SHEET && (map === undefined || this.mapOf(f.path, all) === map)).map((f) => f.path); }
  /** The map a sheet lies on, if it is still there. */
  mapOf(sheet: string, all = this.paths()) { const m = this.over.get(sheet); return m ? findMap(m, all) : null; }
  level(path: string) { return this.known.get(path)?.level ?? 'world'; }
  async readAll() { for (const f of this.app.vault.getFiles()) if (ours(f)) await this.look(f); }
  async look(f: TFile) { if (f.extension === SHEET) { try { this.over.set(f.path, readSheet(await this.app.vault.cachedRead(f)).map); } catch { this.over.delete(f.path); } return; } let k = { inside: [] as string[], level: 'world' }; try { const d = readAtlas(await this.app.vault.cachedRead(f)); k = { inside: good(d, 'pieces').flatMap((p) => typeof p.inside === 'string' && p.inside ? [p.inside] : []), level: d.level }; } catch { /* a damaged map is still listed */ } this.known.set(f.path, k); this.made = null; }
  forget(path: string) { this.known.delete(path); this.over.delete(path); this.pictures.delete(path); this.made = null; }
  changed() { this.made = null; }
  links(): Links { if (this.made) return this.made; const out: Links = new Map(), all = this.paths(); for (const [from, k] of this.known) for (const i of k.inside) { const to = findMap(i, all); if (to && to !== from) out.set(to, [...(out.get(to) ?? []), from]); } return this.made = out; }
  /** A picture of the whole map, as an address an <img> can show. An <img> never runs scripts or loads anything else. */
  async picture(path: string): Promise<string | null> { const { vault } = this.app, f = vault.getFileByPath(path); if (!f) return null; const under = isSheet(path) ? this.mapOf(path) : null, m = under ? vault.getFileByPath(under) : f; if (!m || (isSheet(path) && !under)) return null; const at = f.stat.mtime + m.stat.mtime, had = this.pictures.get(path); if (had?.at === at) return had.url; try { const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(toSvg(readAtlas(await vault.cachedRead(m)), under ? { over: marksSvg(readSheet(await vault.cachedRead(f))) } : {})); if (this.pictures.size > 200) this.pictures.clear(); this.pictures.set(path, { at, url }); return url; } catch { return null; } }
}
