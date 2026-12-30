// The only place that uses a part of Obsidian that is not in its public API: the canvas. Every use is checked first.
// If Obsidian changes, "Add map" quietly leaves the menu; the command, the Maps pane and pasting keep working.
import { ItemView, type App, type Menu } from 'obsidian';
import { asBlock } from './pane';
type Spot = { x: number; y: number };
interface Canvas { readonly?: boolean; showCreationMenu?: (menu: Menu, pos: Spot, size?: unknown) => unknown; createTextNode?: (o: object) => unknown; posCenter?: () => Spot; posFromEvt?: (e: MouseEvent) => Spot }
const SIZE = { width: 800, height: 500 }, isSpot = (p: unknown): p is Spot => { const s = p as Spot | null; return !!s && Number.isFinite(s.x) && Number.isFinite(s.y); };
const canvasOf = (v: unknown): Canvas | null => { const c = (v as { canvas?: Canvas } | null)?.canvas; return c && typeof c === 'object' ? c : null; };

export class CanvasDoor {
  private undo: (() => void)[] = []; private done = new WeakSet<object>(); private live = true;
  constructor(private app: App, private choose: (then: (path: string) => void) => void) {}
  /** The canvas the person is working in, if maps can be put on it. */
  current(): Canvas | null { const v = this.app.workspace.getActiveViewOfType(ItemView); return v?.getViewType() === 'canvas' ? canvasOf(v) : null; }
  isCanvas() { return this.app.workspace.getActiveViewOfType(ItemView)?.getViewType() === 'canvas'; }
  /** Puts a map card on the canvas with the point in its middle. False when this Obsidian does not allow it. */
  put(c: Canvas | null, path: string, at?: Spot): boolean {
    if (!c || c.readonly || typeof c.createTextNode !== 'function') return false;
    try { const p = at ?? c.posCenter?.(); if (!isSpot(p)) return false; c.createTextNode({ pos: { x: p.x, y: p.y }, position: 'center', size: { ...SIZE }, text: asBlock(path), focus: false }); return true; } catch (e) { console.warn('Map: could not add a card to this canvas.', e); return false; }
  }
  /** Adds "Add map" to the canvas right-click menu. Called again whenever tabs change, because the canvas only exists once one is open. */
  hook() {
    for (const leaf of this.app.workspace.getLeavesOfType('canvas')) {
      const c = canvasOf(leaf.view), proto = c && Object.getPrototypeOf(c) as Canvas | null; if (!proto || this.done.has(proto) || !Object.hasOwn(proto, 'showCreationMenu') || typeof proto.showCreationMenu !== 'function') continue;
      this.done.add(proto); const was = proto.showCreationMenu, add = (c: Canvas, menu: Menu, pos: Spot) => { if (!this.live || !isSpot(pos) || typeof menu?.addItem !== 'function') return; const at = { x: pos.x, y: pos.y }; menu.addItem((i) => i.setSection('create').setTitle('Add map').setIcon('map').onClick(() => this.choose((p) => { this.put(c, p, at); }))); };
      const now = function (this: Canvas, menu: Menu, pos: Spot, size?: unknown) { const r = was.call(this, menu, pos, size); try { add(this, menu, pos); } catch (e) { console.warn('Map: the canvas menu has changed.', e); } return r; };
      proto.showCreationMenu = now; this.undo.push(() => { if (proto.showCreationMenu === now) proto.showCreationMenu = was; });
    }
  }
  /** A map dragged from the Maps pane onto an open canvas. True when it was put there. */
  drop(e: DragEvent, path: string): boolean {
    const t = e.target as Node | null; for (const leaf of this.app.workspace.getLeavesOfType('canvas')) { const c = canvasOf(leaf.view); if (!t || !leaf.view.containerEl.contains(t) || typeof c?.posFromEvt !== 'function') continue; try { return this.put(c, path, c.posFromEvt(e)); } catch { return false; } } return false;
  }
  close() { this.live = false; for (const f of this.undo) f(); this.undo = []; }
}
