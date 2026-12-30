// Everything the editor needs from outside. Obsidian provides one, the web preview another.
import type { Links } from '../core/nest'; import type { Backdrop, Own } from '../core/own';
export interface Host {
  maps(): string[]; links(): Links; read(path: string): Promise<string | null>;
  /** Makes a new map without ever overwriting; gives back the path it got. */
  create(folder: string, name: string, text: string, ext?: 'storymap' | 'storysheet'): Promise<string>;
  /** at: the id of the piece to arrive at. */ open(path: string, at?: string): void; pickNote(): Promise<string | null>; dropped(e: DragEvent): string | null; say(text: string): void;
  /** Lets the person choose a map to go to. */
  pickMap(): void; /** Shows where this map is among all maps. */ showMaps(path: string): void;
  /** Asks which map to use, for a portal or a cutout. null when the person changes their mind. */
  chooseMap(what: string): Promise<string | null>;
  /** Changes another map file safely. False when it could not be changed; then nothing was written. */
  change(path: string, f: (text: string) => string): Promise<boolean>;
  /** Saves a new file for the person to keep. Never overwrites; gives back the path it got. */
  saveFile(folder: string, name: string, ext: 'pdf' | 'png' | 'svg', data: ArrayBuffer): Promise<string>;
  /** Opens the window that turns an AI's answer about a picture into a new map. */ bringMap(text?: string): void; /** Explains how to make your own pieces. */ showGuide(): void;
  /** Makes a new sheet over a map and opens it. */ newSheet(map: string): void;
  /** People's own pieces, by drawing name, and the folder they live in. */
  own(pack?: string): Map<string, Own>; /** Background pictures from their folder and the chosen pack. */ grounds(pack?: string): Backdrop[]; /* pack: the one this map wears; left out, the one for all maps */ /** The packs there are, the chosen one ('' for none), and choosing one. It changes every map in the vault, never a file. */ packs(): string[]; pack(): string; setPack(name: string): void; piecesFolder(): string; /** Every folder that own pieces and packs come from, now or before. */ homes(): string[]; animated(): boolean; bytes(path: string): Promise<ArrayBuffer | null>; url: (path: string) => string | null;
  /** Saves a new file in the pieces folder. Never overwrites: false when something is already there. */
  addPiece(path: string, data: ArrayBuffer): Promise<boolean>;
  /** Puts an edited picture in the place of a file. The first version is kept in the folder Originals; gives back where, or null when nothing was changed. */
  replacePicture(path: string, data: ArrayBuffer): Promise<string | null>;
  /** Takes a background out of use: pictures move to the folder Originals, settings go to the trash. */
  retire(path: string): Promise<void>;
  /** The kept first version of an edited picture, if it is still there. */
  original(path: string): Promise<ArrayBuffer | null>;
  /** Tells when maps or own pieces changed. Gives back a way to stop. */
  watch(f: (what: 'maps' | 'pieces') => void): () => void;
}
export function h<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] { const e = parent.ownerDocument.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; parent.appendChild(e); return e; }
export const baseName = (p: string) => p.split('/').pop()!.replace(/\.[^.]+$/, '');
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
const isField = (t: Element) => (t as HTMLElement).isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
/** A field with words of its own to copy. Sliders, ticks and colours have none. */
const hasWords = (t: Element) => isField(t) && !(t.tagName === 'INPUT' && /^(range|checkbox|radio|color|button)$/.test((t as HTMLInputElement).type));
export const typing = (e: Event) => { const t = e.target as HTMLElement | null; return !!t && isField(t); };
/** Listens for copy, cut and paste. A map that was just opened has not been clicked yet, so when nothing else has the keyboard, the one in the active tab gets it.
 * On a sheet the keyboard is often on the map underneath, which is inside the sheet, while the browser sends the event to the page itself. */
export function onClip(root: HTMLElement, f: (e: ClipboardEvent) => void): () => void {
  const doc = root.ownerDocument, all = ['copy', 'cut', 'paste'] as const, go = (e: ClipboardEvent) => { const a = doc.activeElement; if (!root.contains(e.target as Node)) { const leaf = root.closest('.workspace-leaf'); if (!root.offsetHeight || (leaf && !leaf.classList.contains('mod-active')) || doc.querySelector('.modal-container') || !(a === null || a === doc.body || a.contains(root) || (root.contains(a) && !hasWords(a))) || doc.getSelection()?.toString()) return; } f(e); };
  for (const t of all) doc.addEventListener(t, go); return () => { for (const t of all) doc.removeEventListener(t, go); };
}
/** Undo by whole snapshots: simple, and always right. */
export class History { private past: string[] = []; private future: string[] = []; push(s: string) { if (this.past[this.past.length - 1] === s) return; this.past.push(s); if (this.past.length > 150) this.past.shift(); this.future = []; } undo(now: string) { while (this.past.length) { const s = this.past.pop()!; if (s !== now) { this.future.push(now); return s; } } return null; } redo(now: string) { const s = this.future.pop(); if (s) this.past.push(now); return s ?? null; } }
/** Follows one drag until the button is let go, even if the release happens where we cannot see it. */
export function followDrag(win: Window, start: PointerEvent, move: (e: PointerEvent) => void, done: () => void) {
  const stop = () => { win.removeEventListener('pointermove', step, true); win.removeEventListener('pointerup', end, true); win.removeEventListener('pointercancel', end, true); }, end = (e: PointerEvent) => { if (e.pointerId === start.pointerId) { stop(); done(); } }, step = (e: PointerEvent) => { if (e.pointerId !== start.pointerId) return; if (!e.buttons) end(e); else move(e); };
  win.addEventListener('pointermove', step, true); win.addEventListener('pointerup', end, true); win.addEventListener('pointercancel', end, true);
}
