// The "Maps" pane in the sidebar: every map, shown inside the map it belongs to.
import { ItemView, Menu, setIcon, type WorkspaceLeaf } from 'obsidian';
import { folderOf, trail, tree, type Branch } from '../core/nest'; import { baseName } from '../ui/host'; import { isSheet, SHEET, type Maps } from './maps';
export const PANE = 'story-maps-list';
const ICONS: Record<string, string> = { universe: 'sparkles', planet: 'globe', world: 'map', island: 'waves', town: 'home', building: 'castle', room: 'door-open' };
export interface PaneHost { maps: Maps; open(path: string, other: boolean): void; create(): void; picture(): void; pick(): void; example(): void; current(): string | null; dragging(path: string | null): void }
export const asBlock = (path: string) => '```' + (isSheet(path) ? SHEET : 'storymap') + '\n' + path + '\n```';

export class MapsPane extends ItemView {
  private shut = new Set<string>(); private rows = new Map<string, HTMLElement>();
  constructor(leaf: WorkspaceLeaf, private host: PaneHost) { super(leaf); }
  getViewType() { return PANE; } getDisplayText() { return 'Maps'; } getIcon() { return 'map'; }
  async onOpen() { this.draw(); }
  /** Opens every branch above this map and brings it into view. */
  reveal(path: string) { const m = this.host.maps; for (const p of trail(path, m.paths(), m.links())) this.shut.delete(p); this.draw(); this.rows.get(path)?.scrollIntoView({ block: 'nearest' }); }
  draw() {
    const el = this.contentEl, y = el.querySelector('.sm-pane-list')?.scrollTop ?? 0, m = this.host.maps, all = m.paths(); el.empty(); el.addClass('sm-pane'); this.rows.clear();
    const bar = el.createDiv('nav-header').createDiv('nav-buttons-container'), act = (icon: string, label: string, f: () => void) => { const b = bar.createDiv({ cls: 'clickable-icon nav-action-button', attr: { 'aria-label': label, role: 'button', tabindex: '0' } }); setIcon(b, icon); this.press(b, f); };
    act('map-plus', 'New map', () => this.host.create()); act('image-plus', 'Make a map from a picture', () => this.host.picture()); act('search', 'Find a map', () => this.host.pick());
    const list = el.createDiv('sm-pane-list nav-files-container');
    if (!all.length) { const e = list.createDiv('sm-pane-empty'); e.createEl('p', { text: 'No maps yet.' }); e.createEl('button', { text: 'New map', cls: 'mod-cta' }).addEventListener('click', () => this.host.create()); e.createEl('button', { text: 'Open the example maps' }).addEventListener('click', () => this.host.example()); return; }
    for (const b of tree(all, m.links())) this.row(list, b, all, true); const lost = m.sheets().filter((s) => !m.mapOf(s, all)); if (lost.length) { list.createDiv({ cls: 'sm-head', text: 'Sheets without a map' }); for (const s of lost) this.row(list, { path: s, inside: [] }, all, true); } list.scrollTop = y; this.mark();
  }
  mark() { const now = this.host.current(); for (const [p, r] of this.rows) { r.toggleClass('is-active', p === now); if (p === now) r.setAttribute('aria-current', 'page'); else r.removeAttribute('aria-current'); } }
  private press(el: HTMLElement, f: (e: MouseEvent | KeyboardEvent) => void) { el.addEventListener('click', f); el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); f(e); } }); }
  private row(parent: HTMLElement, b: Branch, all: string[], top: boolean) {
    if (!isSheet(b.path)) b = { path: b.path, inside: [...this.host.maps.sheets(b.path).sort().map((s) => ({ path: s, inside: [] })), ...b.inside] };
    const p = b.path, name = baseName(p), item = parent.createDiv('tree-item nav-file'), self = item.createDiv({ cls: 'tree-item-self is-clickable nav-file-title' + (b.inside.length ? ' mod-collapsible' : ''), attr: { draggable: 'true', tabindex: '0', role: 'link', 'aria-label': p, 'data-tooltip-position': 'right' } }); this.rows.set(p, self);
    if (b.inside.length) { const t = self.createDiv('tree-item-icon collapse-icon'); setIcon(t, 'right-triangle'); const shut = this.shut.has(p); t.toggleClass('is-collapsed', shut); item.toggleClass('is-collapsed', shut); t.addEventListener('click', (e) => { e.stopPropagation(); if (!this.shut.delete(p)) this.shut.add(p); this.draw(); }); }
    setIcon(self.createDiv('sm-pane-icon'), isSheet(p) ? 'layers' : ICONS[this.host.maps.level(p)] ?? 'map'); self.createDiv({ cls: 'tree-item-inner nav-file-title-content', text: name });
    if (top || all.some((q) => q !== p && baseName(q) === name)) self.createDiv({ cls: 'tree-item-flair-outer' }).createSpan({ cls: 'tree-item-flair', text: folderOf(p) || 'Top of the vault' });
    this.press(self, (e) => this.host.open(p, e.ctrlKey || e.metaKey)); self.addEventListener('auxclick', (e) => { if (e.button === 1) this.host.open(p, true); });
    self.addEventListener('contextmenu', (e) => { const f = this.app.vault.getFileByPath(p); if (!f) return; e.preventDefault(); const menu = new Menu(); menu.addItem((i) => i.setSection('open').setTitle('Open in new tab').setIcon('file-plus').onClick(() => this.host.open(p, true))); this.app.workspace.trigger('file-menu', menu, f, 'story-maps-list', this.leaf); menu.showAtMouseEvent(e); });
    self.addEventListener('dragstart', (e) => { e.dataTransfer?.setData('text/plain', asBlock(p)); this.host.dragging(p); }); self.addEventListener('dragend', () => this.host.dragging(null));
    if (b.inside.length && !this.shut.has(p)) { const kids = item.createDiv('tree-item-children nav-folder-children'); for (const k of b.inside) this.row(kids, k, all, false); }
  }
}
