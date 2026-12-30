// The windows that ask something: which map, what a new one is called, which note.
import guide from '../../MAKING-PIECES.md'; import { bringPanel } from '../ui/bring';
import { Component, FuzzySuggestModal, MarkdownRenderer, Modal, Notice, Setting, type App, type FuzzyMatch, type TFile } from 'obsidian';
import { folderOf, safeName, trail } from '../core/nest'; import { baseName } from '../ui/host'; import { LEVELS } from '../ui/editor'; import { isSheet, type Maps } from './maps';

export class PickNote extends FuzzySuggestModal<TFile> {
  private done = false;
  constructor(app: App, private cb: (p: string | null) => void) { super(app); this.setPlaceholder('Choose a note to put on the map'); }
  getItems() { return this.app.vault.getMarkdownFiles(); }
  getItemText(f: TFile) { return f.path; }
  onChooseItem(f: TFile) { this.done = true; this.cb(f.path); }
  onClose() { super.onClose(); window.setTimeout(() => { if (!this.done) this.cb(null); }); }
}

/** Every map with a small picture and where it is. The empty path stands for "make a new one". */
export class PickMap extends FuzzySuggestModal<string> {
  private done = false;
  constructor(app: App, private maps: Maps, what: string, private cb: (path: string) => void, private onNew: () => void, private sheets = false, private never?: () => void) {
    super(app); this.setPlaceholder(what); this.modalEl.addClass('sm-picker'); this.emptyStateText = 'No map by that name.';
    this.setInstructions([{ command: '↑↓', purpose: 'to navigate' }, { command: '↵', purpose: 'to choose' }, { command: 'esc', purpose: 'to dismiss' }]);
  }
  onClose() { super.onClose(); window.setTimeout(() => { if (!this.done) this.never?.(); }); }
  private place(p: string) { if (isSheet(p)) { const m = this.maps.mapOf(p); return m ? `Sheet over ${baseName(m)}` : 'Sheet without a map'; } const t = trail(p, this.maps.paths(), this.maps.links()).slice(0, -1).map(baseName); return t.length ? t.join(' › ') : folderOf(p) || 'Top of the vault'; }
  getItems() { return [...[...this.maps.paths(), ...(this.sheets ? this.maps.sheets() : [])].sort((a, b) => baseName(a).localeCompare(baseName(b)) || a.localeCompare(b)), '']; }
  getItemText(p: string) { return p ? `${baseName(p)} ${this.place(p)} ${folderOf(p)}` : 'New map'; }
  renderSuggestion(m: FuzzyMatch<string>, el: HTMLElement) {
    const p = m.item; el.addClass('mod-complex', 'sm-pick'); const pic = el.createDiv('sm-pick-picture'), text = el.createDiv('suggestion-content');
    text.createDiv({ cls: 'suggestion-title', text: p ? baseName(p) : 'New map' }); text.createDiv({ cls: 'suggestion-note', text: p ? this.place(p) : 'Start with an empty map' }); if (!p) { pic.setText('+'); return; }
    el.title = p; void this.maps.picture(p).then((src) => { if (src) pic.createEl('img', { attr: { src, alt: '' } }); });
  }
  onChooseItem(p: string) { this.done = true; if (p) this.cb(p); else this.onNew(); }
}

/** The sheets that already lie over a map, or a new one. */
export class PickSheet extends FuzzySuggestModal<string> {
  constructor(app: App, private all: string[], private cb: (path: string) => void) { super(app); this.setPlaceholder('Open a sheet over this map, or start a new one'); }
  getItems() { return ['', ...this.all]; }
  getItemText(p: string) { return p ? baseName(p) : 'New sheet'; }
  onChooseItem(p: string) { this.cb(p); }
}

/** Makes a map from an AI's answer about a picture. */
export class BringMap extends Modal {
  private stop = () => {};
  constructor(app: App, private text: string, private cb: (name: string, text: string) => void) { super(app); }
  onOpen() { this.setTitle('Make a map from a picture'); this.modalEl.addClass('sm-bring-window'); this.stop = bringPanel(this.contentEl, { text: this.text, say: (t) => { new Notice(t); }, copy: (t) => navigator.clipboard.writeText(t), done: (n, t) => { this.close(); this.cb(safeName(n), t); } }); }
  onClose() { this.stop(); this.contentEl.empty(); }
}
/** How to make your own pieces, the same text as in MAKING-PIECES.md. */
export class Guide extends Modal {
  private part = new Component();
  onOpen() { const [head = '', ...rest] = guide.split('\n'); this.setTitle(head.replace(/^#\s*/, '')); this.modalEl.addClass('sm-guide'); this.part.load(); MarkdownRenderer.render(this.app, rest.join('\n'), this.contentEl.createDiv('markdown-rendered'), '', this.part).catch((e) => { console.error('Writer Maps:', e); }); }
  onClose() { this.part.unload(); this.contentEl.empty(); }
}

export class NameMap extends Modal {
  private name = ''; private level = 'world'; private done = false;
  constructor(app: App, private where: (name: string) => string, private cb: (name: string, level: string) => void, private never?: () => void, private picture?: () => void) { super(app); }
  onOpen() {
    this.setTitle('New map'); const go = () => { const n = this.name.trim(); if (!n) return; this.done = true; this.close(); this.cb(safeName(n), this.level); };
    const show = () => place.setText(this.name.trim() ? `Saved in ${this.where(safeName(this.name)) || 'the top of your vault'}` : 'Give your map a name.');
    new Setting(this.contentEl).setName('Name').addText((t) => { t.setPlaceholder('Aldermere').onChange((v) => { this.name = v; show(); }); t.inputEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); go(); } }); window.setTimeout(() => t.inputEl.focus()); });
    new Setting(this.contentEl).setName('This map is a').setDesc('Decides the background and which pieces come first. You can change it later.').addDropdown((d) => { for (const [id, n] of LEVELS) d.addOption(id, n); d.setValue(this.level).onChange((v) => { this.level = v; }); });
    const place = this.contentEl.createEl('p', { cls: 'setting-item-description' }); show();
    new Setting(this.contentEl).addButton((b) => b.setButtonText('Create').setCta().onClick(go)).addButton((b) => b.setButtonText('Cancel').onClick(() => this.close()));
    if (this.picture) new Setting(this.contentEl).setName('Do you have a picture of a map?').setDesc('Turn it into a map you can edit, with help from your AI of choice.').addButton((b) => b.setButtonText('Use a picture').onClick(() => { this.done = true; this.close(); this.picture!(); }));
  }
  onClose() { this.contentEl.empty(); if (!this.done) this.never?.(); }
}
