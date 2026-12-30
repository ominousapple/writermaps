// Tidying someone's picture: finding its empty edges, and writing a much smaller PNG. No browser needed.
export interface Crop { x: number; y: number; width: number; height: number }
type Pixels = Uint8Array | Uint8ClampedArray;
/** The part with something in it. Empty is see-through, or, in a picture without see-through parts, the colour all four corners share. null when nothing would be cut off. */
export function trimmed(d: Pixels, w: number, h: number): Crop | null {
  const at = (x: number, y: number) => (y * w + x) * 4, corners = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)]; let clear = false; for (let i = 3; i < d.length; i += 4) if (d[i]! < 16) { clear = true; break; }
  const c = corners[0]!, off = (i: number) => Math.max(Math.abs(d[i]! - d[c]!), Math.abs(d[i + 1]! - d[c + 1]!), Math.abs(d[i + 2]! - d[c + 2]!)); if (!clear && corners.some((i) => off(i) > 12)) return null;
  const full = (x: number, y: number) => { const i = at(x, y); return clear ? d[i + 3]! >= 16 : off(i) > 24; }; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (full(x, y)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  if (x1 < 0 || (x0 === 0 && y0 === 0 && x1 === w - 1 && y1 === h - 1)) return null; return { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}
/** Keeps a crop inside the picture, in whole pixels, and never smaller than `least`. */
export function within(c: Crop, w: number, h: number, least = 8): Crop { const W = Math.round(Math.min(w, Math.max(Math.min(least, w), c.width))), H = Math.round(Math.min(h, Math.max(Math.min(least, h), c.height))); return { x: Math.round(Math.max(0, Math.min(w - W, c.x))), y: Math.round(Math.max(0, Math.min(h - H, c.y))), width: W, height: H }; }
/** Moves the sides named in `side` ("n", "se" and so on; "" moves the whole box) by dx and dy. The other sides stay where they are. */
export function dragged(c: Crop, side: string, dx: number, dy: number, w: number, h: number, least = 8): Crop {
  if (!side) return within({ ...c, x: c.x + dx, y: c.y + dy }, w, h, least); let x0 = c.x, y0 = c.y, x1 = c.x + c.width, y1 = c.y + c.height; const mx = Math.min(least, w), my = Math.min(least, h);
  if (side.includes('w')) x0 = Math.max(0, Math.min(x1 - mx, x0 + dx)); if (side.includes('e')) x1 = Math.min(w, Math.max(x0 + mx, x1 + dx)); if (side.includes('n')) y0 = Math.max(0, Math.min(y1 - my, y0 + dy)); if (side.includes('s')) y1 = Math.min(h, Math.max(y0 + my, y1 + dy));
  return within({ x: x0, y: y0, width: x1 - x0, height: y1 - y0 }, w, h, least);
}
/** At most 256 colours that look like the picture. error: how far off a pixel is on average, from 0 to 255; 0 when nothing is lost. */
export function fewColours(d: Pixels, w: number, h: number): { palette: Uint8Array; dots: Uint8Array; error: number } {
  const n = w * h, dots = new Uint8Array(n), exact = new Map<number, number>(); let few = true;
  for (let i = 0; i < n; i++) { const j = i * 4, a = d[j + 3]!, k = a ? (d[j]! << 24 | d[j + 1]! << 16 | d[j + 2]! << 8 | a) >>> 0 : 0; let v = exact.get(k); if (v === undefined) { if (exact.size === 256) { few = false; break; } exact.set(k, v = exact.size); } dots[i] = v; }
  if (few) { const palette = new Uint8Array(exact.size * 4); for (const [k, v] of exact) palette.set([k >>> 24, k >>> 16 & 255, k >>> 8 & 255, k & 255], v * 4); return { palette, dots, error: 0 }; }
  // count similar colours together: 5 bits each for red, green and blue, 4 for see-through
  const cell = (r: number, g: number, b: number, a: number) => (r >> 3) << 14 | (g >> 3) << 9 | (b >> 3) << 4 | a >> 4, count = new Uint32Array(1 << 19), sums = new Float64Array(4 << 19); let hollow = false;
  for (let j = 0; j < n * 4; j += 4) { const a = d[j + 3]!; if (!a) { hollow = true; continue; } const k = cell(d[j]!, d[j + 1]!, d[j + 2]!, a); count[k]!++; for (let q = 0; q < 4; q++) sums[k * 4 + q]! += d[j + q]!; }
  type Bin = [number, number, number, number, number]; interface Box { bins: Bin[]; way: number; gain: number } const bins: Bin[] = []; for (let k = 0; k < count.length; k++) { const c = count[k]!; if (c) bins.push([sums[k * 4]! / c, sums[k * 4 + 1]! / c, sums[k * 4 + 2]! / c, sums[k * 4 + 3]! / c, c]); }
  const box = (b: Bin[]): Box => { let way = 0, gain = 0; for (let q = 0; q < 4; q++) { let m = 0, s = 0, v = 0; for (const x of b) { m += x[4]; s += x[q]! * x[4]; } s /= m; for (const x of b) v += (x[q]! - s) ** 2 * x[4]; if (v > gain) { gain = v; way = q; } } return { bins: b, way, gain }; };
  const boxes = [box(bins)], most = hollow ? 255 : 256;
  while (boxes.length < most) { let i = 0; for (let q = 1; q < boxes.length; q++) if (boxes[q]!.gain > boxes[i]!.gain) i = q; const { bins: b, way, gain } = boxes[i]!; if (!gain || b.length < 2) break; let m = 0, s = 0; for (const x of b) { m += x[4]; s += x[way]! * x[4]; } s /= m; const lo = b.filter((x) => x[way]! <= s), hi = b.filter((x) => x[way]! > s); if (!lo.length || !hi.length) { boxes[i]!.gain = 0; continue; } boxes[i] = box(lo); boxes.push(box(hi)); }
  const list: number[][] = hollow ? [[0, 0, 0, 0]] : [], first = list.length; for (const { bins: b } of boxes) { const s = [0, 0, 0, 0]; let m = 0; for (const x of b) { m += x[4]; for (let q = 0; q < 4; q++) s[q]! += x[q]! * x[4]; } list.push(s.map((v) => Math.round(v / m))); }
  // each dot takes the nearest colour and hands what is missing to its neighbours, so soft shading stays soft
  const near = new Int16Array(1 << 19).fill(-1), clip = (v: number) => v < 0 ? 0 : v > 255 ? 255 : v; let row = new Float32Array((w + 2) * 3), next = new Float32Array((w + 2) * 3), wrong = 0, seen = 0;
  for (let y = 0; y < h; y++) { next.fill(0); for (let x = 0; x < w; x++) { const i = y * w + x, j = i * 4, a = d[j + 3]!; if (!a) { dots[i] = 0; continue; }
      const e = (x + 1) * 3, r = clip(d[j]! + row[e]! * .75), g = clip(d[j + 1]! + row[e + 1]! * .75), b = clip(d[j + 2]! + row[e + 2]! * .75), k = cell(r, g, b, a); let v = near[k]!; if (v < 0) { let best = Infinity; for (let q = first; q < list.length; q++) { const c = list[q]!, t = (c[0]! - r) ** 2 + (c[1]! - g) ** 2 + (c[2]! - b) ** 2 + 2 * (c[3]! - a) ** 2; if (t < best) { best = t; v = q; } } near[k] = v; }
      dots[i] = v; const c = list[v]!, miss = [r - c[0]!, g - c[1]!, b - c[2]!]; for (let q = 0; q < 3; q++) { const m = miss[q]!; row[e + 3 + q]! += m * 7 / 16; next[e - 3 + q]! += m * 3 / 16; next[e + q]! += m * 5 / 16; next[e + 3 + q]! += m / 16; wrong += (d[j + q]! - c[q]!) ** 2 * a / 255; } wrong += (a - c[3]!) ** 2; seen++; } [row, next] = [next, row]; }
  return { palette: Uint8Array.from(list.flat()), dots, error: Math.sqrt(wrong / Math.max(1, seen) / 4) };
}
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
/** A PNG with a list of colours. squeeze is zlib, which every browser and Node have built in. */
export async function writePng(w: number, h: number, palette: Uint8Array, dots: Uint8Array, squeeze: (d: Uint8Array) => Promise<Uint8Array>): Promise<Uint8Array> {
  const count = palette.length / 4, bits = count <= 2 ? 1 : count <= 4 ? 2 : count <= 16 ? 4 : 8, line = Math.ceil(w * bits / 8) + 1, raw = new Uint8Array(line * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const b = x * bits; raw[y * line + 1 + (b >> 3)]! |= dots[y * w + x]! << 8 - bits - (b & 7); }
  const rgb = new Uint8Array(count * 3), see = new Uint8Array(count); for (let i = 0; i < count; i++) { rgb.set(palette.subarray(i * 4, i * 4 + 3), i * 3); see[i] = palette[i * 4 + 3]!; }
  const head = new Uint8Array(13), v = new DataView(head.buffer); v.setUint32(0, w); v.setUint32(4, h); head[8] = bits; head[9] = 3;
  const parts: [string, Uint8Array][] = [['IHDR', head], ['PLTE', rgb]]; if (see.some((a) => a < 255)) parts.push(['tRNS', see]); parts.push(['IDAT', await squeeze(raw)], ['IEND', new Uint8Array()]);
  const out = new Uint8Array(8 + parts.reduce((s, p) => s + 12 + p[1].length, 0)), o = new DataView(out.buffer); out.set([137, 80, 78, 71, 13, 10, 26, 10]); let at = 8;
  for (const [name, d] of parts) { o.setUint32(at, d.length); for (let i = 0; i < 4; i++) out[at + 4 + i] = name.charCodeAt(i); out.set(d, at + 8); let c = 0xffffffff; for (let i = at + 4; i < at + 8 + d.length; i++) c = TABLE[(c ^ out[i]!) & 255]! ^ c >>> 8; o.setUint32(at + 8 + d.length, (c ^ 0xffffffff) >>> 0); at += 12 + d.length; }
  return out;
}
/** A short mark that tells whether a file is still the one we wrote. */
export function markOf(d: Uint8Array): string { let a = 0x811c9dc5, b = 0x1000193; for (const v of d) { a = Math.imul(a ^ v, 0x01000193); b = Math.imul(b + v, 0x85ebca6b) ^ b >>> 13; } return `${d.length.toString(36)}-${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`; }
export const sizeText = (n: number) => n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
