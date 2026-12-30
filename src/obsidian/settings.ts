import { AbstractInputSuggest, normalizePath, PluginSettingTab, Setting, type App, type Plugin, type SettingDefinitionItem, type TFolder } from 'obsidian';
export interface Settings { mapsFolder: string; piecesFolder: string; packsFolder: string; /** The chosen pack, or '' for none. */ pack: string; animated: boolean; /** Pictures we edited, by their mark, and where the first version of each is. */ edited?: Record<string, string>; /** Folders that pieces or packs came from before. Maps may still name pictures in them. */ former?: string[] }
export const DEFAULTS: Settings = { mapsFolder: 'Maps', piecesFolder: 'Map pieces', packsFolder: 'Map packs', pack: '', animated: true };
/** Settings from disk, whatever state they are in. */
export function readSettings(v: unknown): Settings { const o = (typeof v === 'object' && v ? v : {}) as Record<string, unknown>, path = (k: 'mapsFolder' | 'piecesFolder' | 'packsFolder' | 'pack') => { const s = o[k]; return typeof s === 'string' ? tidy(s) : DEFAULTS[k]; }, edits = Object.entries(typeof o.edited === 'object' && o.edited ? o.edited : {}).filter((e): e is [string, string] => typeof e[1] === 'string'), former = Array.isArray(o.former) ? o.former.filter((f): f is string => typeof f === 'string' && f !== '') : []; return { mapsFolder: path('mapsFolder'), piecesFolder: path('piecesFolder') || DEFAULTS.piecesFolder, packsFolder: path('packsFolder') || DEFAULTS.packsFolder, pack: path('pack'), animated: o.animated !== false, ...(edits.length ? { edited: Object.fromEntries(edits) } : {}), ...(former.length ? { former } : {}) }; }
const tidy = (s: string) => { const p = normalizePath(s.trim()); return p === '/' ? '' : p.split('/').filter((x) => x && x !== '.' && x !== '..').join('/'); };
class FolderSuggest extends AbstractInputSuggest<TFolder> {
  constructor(app: App, private input: HTMLInputElement, private cb: (p: string) => void) { super(app, input); }
  getSuggestions(q: string) { return this.app.vault.getAllFolders().filter((f) => f.path.toLowerCase().includes(q.toLowerCase())).slice(0, 50); }
  renderSuggestion(f: TFolder, el: HTMLElement) { el.setText(f.path); }
  selectSuggestion(f: TFolder) { this.setValue(f.path); this.cb(f.path); this.close(); }
}
export class SettingsTab extends PluginSettingTab {
  constructor(app: App, plugin: Plugin, private now: () => Settings, private save: (s: Partial<Settings>) => void, private guide: () => void, private packs: { all: () => string[]; make: () => void }) { super(app, plugin); }
  private rows(): { name: string; desc: string; render: (s: Setting) => void }[] {
    const folder = (k: 'mapsFolder' | 'piecesFolder' | 'packsFolder') => (s: Setting) => { s.addSearch((t) => { const set = (v: string) => this.save({ [k]: tidy(v) || (k === 'mapsFolder' ? '' : DEFAULTS[k]) }); t.setPlaceholder(DEFAULTS[k]).setValue(this.now()[k]).onChange(set); new FolderSuggest(this.app, t.inputEl, set); }); };
    return [
      { name: 'Folder for new maps', desc: 'Each new map gets a folder of its own in here. Leave empty for the top of your vault. Maps you already have stay where they are.', render: folder('mapsFolder') },
      { name: 'Folder for your own pieces', desc: 'Castle/Stone.png in this folder takes the place of the stone castle. Any other name is a new piece. PNG, WebP, SVG and .riv files work. Backgrounds go in a folder called Backgrounds inside it, such as Backgrounds/Universe.jpg.', render: folder('piecesFolder') },
      { name: 'Pack for all maps', desc: 'Changes the pieces and backgrounds of every map, except maps where you chose another pack. Your own pieces go before it, and your map files stay as they are.', render: (s) => { s.addDropdown((d) => { const all = this.packs.all(), now = this.now().pack; d.addOption('', 'None'); for (const p of all) d.addOption(p, p); if (now && !all.includes(now)) d.addOption(now, `${now} (not found)`); d.setValue(now).onChange((v) => this.save({ pack: v })); }); } },
      { name: 'Folder for packs', desc: 'Each folder in here is one pack. To use a pack someone gave you, unzip it into this folder.', render: folder('packsFolder') },
      { name: 'Make a pack', desc: 'Creates a new pack with every built-in piece as a drawing you can change, ready to share.', render: (s) => { s.addButton((b) => b.setButtonText('Make a pack').onClick(() => this.packs.make())); } },
      { name: 'Making your own', desc: 'How to prepare pictures, Rive animations, backgrounds and packs so they work on a map.', render: (s) => { s.addButton((b) => b.setButtonText('Show me how').onClick(() => this.guide())); } },
      { name: 'Play .riv pieces and backgrounds', desc: 'Animations made in Rive can contain small programs. Turn this off to use only still pictures.', render: (s) => { s.addToggle((t) => t.setValue(this.now().animated).onChange((v) => this.save({ animated: v }))); } },
    ];
  }
  /** Obsidian 1.13 and later: these also show up in the settings search. */
  getSettingDefinitions(): SettingDefinitionItem[] { return this.rows(); }
  /** Older versions. */
  display() { this.containerEl.empty(); for (const r of this.rows()) r.render(new Setting(this.containerEl).setName(r.name).setDesc(r.desc)); }
}
