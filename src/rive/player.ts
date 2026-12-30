// Plays people's own .riv files with the Rive runtime. This is all Rive does here: everything else is drawn by ui/painter.ts.
import Rive from '@rive-app/webgl2-advanced'; import wasm from '../../node_modules/@rive-app/webgl2-advanced/rive.wasm';
/** .riv files that upset Rive once are not tried again until the plugin starts anew or the file changes. */
const bad = new Map<string, number>(); const RIV_MOST = 20 * 1048576, WIDEST = 2048;
/** The parts of the Rive runtime used here. Its own types leave some of them out. */
interface Gone { delete(): void }
interface Mat extends Gone { xx: number; xy: number; yx: number; yy: number; tx: number; ty: number }
interface Pen extends Gone { clear(): void; flush(): void; save(): void; restore(): void; transform(m: Mat): void }
interface Input { name: string; type: number; value: unknown; asBool(): Input; asNumber(): Input }
/** The newer way to steer an animation. Rive calls the older one, inputs, deprecated. */
interface Model extends Gone { getProperties(): { name: string; type: string }[]; number(n: string): { value: unknown } | null; boolean(n: string): { value: unknown } | null }
interface Play extends Gone { bindViewModelInstance?(m: Model): void; advance(t: number): unknown; apply?(mix: number): void; advanceAndApply?(t: number): unknown; inputCount?(): number; input?(i: number): Input }
interface Artboard extends Gone { bindViewModelInstance?(m: Model): void; hasAudio: boolean; volume: number; bounds: { minX: number; minY: number; maxX: number; maxY: number }; advance(t: number): unknown; draw(r: Pen): void; stateMachineCount(): number; stateMachineByIndex(i: number): unknown; animationCount(): number; animationByIndex(i: number): unknown }
interface RivFile { delete?(): void; defaultArtboardViewModel?(a: Artboard): { defaultInstance(): Model | null } | null; defaultArtboard(): Artboard }
interface Engine { makeRenderer(c: HTMLCanvasElement): Pen; Mat2D: new () => Mat; load(b: Uint8Array, loader: undefined, cdn: boolean): Promise<RivFile | null>; resolveAnimationFrame(): void; StateMachineInstance: new (m: unknown, a: Artboard) => Play; LinearAnimationInstance: new (m: unknown, a: Artboard) => Play; SMIInput: { bool: number } }
let engine: Promise<Engine> | null = null;
const start = () => { engine ??= Rive({ locateFile: (f) => f, wasmBinary: wasm.slice().buffer }) as unknown as Promise<Engine>; engine.catch(() => { engine = null; }); return engine; };

/** One animation. All copies on a map share it, so they move together. image holds the last painted moment. */
export interface Live { width: number; height: number; image: HTMLCanvasElement }
interface Inside extends Live { path: string; size: number; g: CanvasRenderingContext2D; file: RivFile; ab: Artboard; play: Play | null; clip: boolean; model: Model | null; nights: { value: unknown }[]; bx: number; by: number }
/** Plays any number of .riv files with one graphics canvas, because a browser allows only a few. onLost(true): a file upset Rive. onLost(false): the graphics card dropped the canvas. */
export class Player {
  private r: Pen; private mat: Mat; private all: Inside[] = []; private dead = false; get gone() { return this.dead; }
  private constructor(private rive: Engine, private doc: Document, private canvas: HTMLCanvasElement, private onLost: (file: boolean) => void) { this.r = rive.makeRenderer(canvas); this.mat = new rive.Mat2D(); if (!canvas.getContext('webgl2')) throw new Error('no graphics'); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!this.dead) this.onLost(false); }); }
  static async make(doc: Document, onLost: (file: boolean) => void) { const rive = await start(), c = doc.createElement('canvas'); c.width = c.height = 1; return new Player(rive, doc, c, onLost); }
  /** Anything thrown while someone's .riv is in Rive's hands may have left Rive damaged: drop the file and start Rive afresh. */
  private guard<T>(path: string, size: number, f: () => T): T | null { try { return f(); } catch (e) { console.warn('Map: this .riv file cannot be shown:', path, e); bad.set(path, size); engine = null; if (!this.dead) this.onLost(true); return null; } }
  async open(path: string, raw: ArrayBuffer): Promise<Live | null> {
    if (this.dead || raw.byteLength > RIV_MOST || bad.get(path) === raw.byteLength) return null; const size = raw.byteLength; let file: RivFile | null = null;
    try { file = await this.rive.load(new Uint8Array(raw), undefined, false); } catch (e) { this.guard(path, size, () => { throw e; }); return null; } if (!file) { bad.set(path, size); return null; } if (this.dead) { file.delete?.(); return null; }
    const got = file; return this.guard(path, size, () => { const ab = got.defaultArtboard(); if (ab.hasAudio) ab.volume = 0; let play: Play | null = null, clip = false; const nights: { value: unknown }[] = []; if (ab.stateMachineCount() > 0) { play = new this.rive.StateMachineInstance(ab.stateMachineByIndex(0), ab); for (let i = 0; i < (play.inputCount?.() ?? 0); i++) { const n = play.input?.(i); if (n && /^night$/i.test(n.name)) nights.push(n.type === this.rive.SMIInput.bool ? n.asBool() : n.asNumber()); } } else if (ab.animationCount() > 0) { play = new this.rive.LinearAnimationInstance(ab.animationByIndex(0), ab); clip = true; }
      const model = got.defaultArtboardViewModel?.(ab)?.defaultInstance() ?? null; if (model) { ab.bindViewModelInstance?.(model); if (!clip) play?.bindViewModelInstance?.(model); for (const q of model.getProperties()) if (/^night$/i.test(q.name)) { const v = q.type === 'number' ? model.number(q.name) : q.type === 'boolean' ? model.boolean(q.name) : null; if (v) nights.push(v); } }
      const b = ab.bounds, width = b.maxX - b.minX, height = b.maxY - b.minY; if (!(width > 0 && height > 0)) throw new Error('empty artboard'); ab.advance(0); const image = this.doc.createElement('canvas'); image.width = image.height = 1; const l: Inside = { path, size, width, height, image, g: image.getContext('2d')!, file: got, ab, play, clip, model, nights, bx: b.minX, by: b.minY }; this.all.push(l); return l; });
  }
  /** Goes dt seconds on and paints that moment, k times the artboard's size. */
  show(live: Live, night: number, dt: number, k: number) { const l = live as Inside; if (this.dead) return; k = Math.min(k, WIDEST / Math.max(l.width, l.height)); const w = Math.max(1, Math.round(l.width * k)), h = Math.max(1, Math.round(l.height * k)), c = this.canvas;
    this.guard(l.path, l.size, () => { for (const n of l.nights) n.value = typeof n.value === 'number' ? night * 100 : night > .5; if (l.clip) { l.play?.advance(dt); l.play?.apply?.(1); l.ab.advance(dt); } else if (l.play) l.play.advanceAndApply?.(dt); else l.ab.advance(dt);
      if (c.width < w) c.width = w; if (c.height < h) c.height = h; const r = this.r, t = this.mat; r.clear(); r.save(); t.xx = t.yy = k; t.xy = t.yx = 0; t.tx = -l.bx * k; t.ty = -l.by * k; r.transform(t); l.ab.draw(r); r.restore(); r.flush(); this.rive.resolveAnimationFrame(); });
    if (this.dead) return; if (l.image.width !== w || l.image.height !== h) { l.image.width = w; l.image.height = h; } else l.g.clearRect(0, 0, w, h); l.g.drawImage(c, 0, 0, w, h, 0, 0, w, h); }
  free() { if (this.dead) return; this.dead = true; const drop = (f: () => void) => { try { f(); } catch { /* a damaged engine is going away anyway */ } }; for (const l of this.all) { drop(() => l.play?.delete()); drop(() => l.ab.delete()); drop(() => l.model?.delete()); drop(() => l.file.delete?.()); l.image.width = l.image.height = 0; } drop(() => this.mat.delete()); drop(() => this.r.delete()); this.canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); }
}
/** One animation playing on a canvas of its own, for a background. */
export interface Moving { width: number; height: number; image: HTMLCanvasElement; /** Paints the next moment. Several maps may share it, so it keeps its own time. */ tick(night: number, still?: boolean): void; free(): void }
export async function playRiv(doc: Document, path: string, bytes: (path: string) => Promise<ArrayBuffer | null>, most = 1600): Promise<Moving | null> {
  let broken = false, last = 0, was = -1; const p = await Player.make(doc, () => { broken = true; }); let l: Live | null = null; try { const raw = await bytes(path); l = raw && await p.open(path, raw); } catch (e) { p.free(); throw e; } if (!l || broken) { p.free(); return null; }
  const live = l, k = most / Math.max(live.width, live.height), tick = (night: number, still = false) => { if (broken || p.gone) return; const now = performance.now(), dt = last ? Math.min(.1, (now - last) / 1000) : 0; if (last && dt < .005 && Math.abs(night - was) < .01) return; last = now; was = night; p.show(live, night, still ? 0 : dt, k); };
  tick(0); if (broken) { p.free(); return null; } return { width: live.width, height: live.height, image: live.image, tick, free: () => p.free() };
}
