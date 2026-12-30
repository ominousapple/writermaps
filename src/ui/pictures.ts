// Turns someone's picture file into something safe to paint: decoded by the browser, at most 1024 across, once by day and once by night.
export interface Picture { width: number; height: number; day: HTMLCanvasElement; night: HTMLCanvasElement }
const MIME: Record<string, string> = { png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml' }, MOST = 1024, TOO_BIG = 30 * 1048576;
export async function openPicture(bytes: ArrayBuffer, path: string): Promise<Picture> {
  if (bytes.byteLength > TOO_BIG) throw new Error('The picture is too big.'); const url = URL.createObjectURL(new Blob([bytes], { type: MIME[path.split('.').pop()!.toLowerCase()] ?? 'image/png' }));
  try {
    const img = new Image(); await new Promise<void>((ok, no) => { img.onload = () => ok(); img.onerror = () => no(new Error('The picture could not be read.')); img.src = url; });
    const w = img.naturalWidth || 300, h = img.naturalHeight || 300, vector = /\.svg$/i.test(path), k = vector ? 512 / Math.max(w, h) : Math.min(1, MOST / Math.max(w, h));
    const make = () => { const c = createEl('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); return { c, g }; };
    const day = make().c, n = make(); n.g.globalCompositeOperation = 'source-atop'; n.g.fillStyle = 'rgba(20,35,71,.62)'; n.g.fillRect(0, 0, n.c.width, n.c.height); return { width: w, height: h, day, night: n.c };
  } finally { URL.revokeObjectURL(url); }
}
/** Where a picture sits in a drawing's box: as big as fits, standing on the bottom, in the middle. */
export function fitIn(w: number, h: number, W: number, H: number) { const k = Math.min(W / w, H / h); return { x: (W - w * k) / 2, y: H - h * k, k }; }
