import { describe, expect, it } from 'vitest';
import { readAtlas, type Atlas } from '../src/core/atlas'; import { EXAMPLE } from '../src/core/example'; import { writePdf } from '../src/core/pdf'; import { boxOf, DEEPEST, toSvg } from '../src/core/svg';
const maps = Object.values(EXAMPLE).filter((t) => t.includes('"storymap"')).map((t) => readAtlas(t)), latin = (b: Uint8Array) => Array.from(b, (c) => String.fromCharCode(c)).join('');
const cut = (map: string) => readAtlas(JSON.stringify({ level: 'town', texts: [{ id: 't', text: 'Here', x: 5, y: 5 }], areas: [{ id: 'a', kind: 'cutout', points: [[0, 0], [100, 0], [100, 100], [0, 100]], shows: { map, x: 0, y: 0, zoom: .5 } }] }));
describe('the whole map as a picture', () => {
  it('small pictures stay small, and detail stays within reason', () => { for (const d of maps) { const small = toSvg(d), full = toSvg(d, { detail: true }); expect(small.length).toBeLessThan(full.length); expect(full.length).toBeLessThan(1.5e6); expect(full).not.toMatch(/NaN|undefined|Infinity/); } });
  it('is the same every time', () => { for (const d of maps) expect(toSvg(d, { detail: true })).toBe(toSvg(d, { detail: true })); });
  it('stays light when a huge map is shown', () => { const d = readAtlas(JSON.stringify({ level: 'world', texts: [{ id: 'a', text: 'a', x: 0, y: 0 }, { id: 'b', text: 'b', x: 1e6, y: 1e6 }] })); expect(toSvg(d, { detail: true, z: 1 }).length).toBeLessThan(1e6); });
  it('is only ink on paper in black and white', () => { for (const d of maps) { const all = new Set([...toSvg({ ...d, night: 1 } as Atlas, { ink: true, detail: true }).matchAll(/#[0-9a-f]{6,8}(?=")/gi)].map((m) => m[0])); for (const c of all) expect(['#ffffff', '#000000', '#2b2622']).toContain(c); } });
  it('ends when a map shows itself', () => { const d = cut('self'); expect(toSvg(d, { map: () => d, detail: true }).match(/<clipPath/g)!.length).toBe(DEEPEST); });
  it('shows a cutout without its map as a plain shape', () => { expect(toSvg(cut('gone'), { map: () => null })).not.toContain('clipPath'); });
  it('puts one picture in the file however often it is used', () => { const d = readAtlas(JSON.stringify({ drawings: { 'x/y': { width: 10, height: 10, anchor: [5, 10], image: 'a.png' } }, pieces: [1, 2, 3].map((i) => ({ id: 'p' + i, drawing: 'x/y', x: i * 20, y: 0 })) })), s = toSvg(d, { image: () => 'data:image/png;base64,AAAA' }); expect(s.match(/base64/g)!.length).toBe(1); expect(s.match(/<use /g)!.length).toBe(3); });
  it('keeps names harmless', () => { const d = readAtlas(JSON.stringify({ notes: [{ id: 'n', file: '<script>"&.md', x: 0, y: 0 }], texts: [{ id: 't', text: '<b>', x: 0, y: 0 }] })); expect(toSvg(d, { detail: true })).not.toMatch(/<script|<b>/); });
  it('leaves room for everything, and copes with nothing', () => { expect(boxOf(readAtlas(''))).toEqual({ x: -60, y: -60, width: 120, height: 120 }); const b = boxOf(cut('x')); expect(b.x).toBeLessThan(0); expect(b.x + b.width).toBeGreaterThan(100); });
});
describe('the pdf', () => {
  const page = { width: 595, height: 842, jpeg: new Uint8Array([255, 216, 0, 255, 217]), pixels: [2, 2] as [number, number], at: { x: 28, y: 28, width: 539, height: 786 }, marks: [[1, 2, 3, 4] as [number, number, number, number]], label: 'Row 1, column (2)\\' };
  it('has every part where the table says it is', () => { const s = latin(writePdf([page, page], 'Карта')), at = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(s)![1]); expect(s.slice(at, at + 4)).toBe('xref'); const rows = [...s.slice(at).matchAll(/(\d{10}) 00000 n \n/g)]; expect(rows.length).toBe(10); rows.forEach((r, i) => expect(s.slice(Number(r[1])).startsWith(`${i + 1} 0 obj\n`)).toBe(true)); for (const m of s.matchAll(/\/Length (\d+) >>\nstream\n/g)) expect(s.slice(m.index + m[0].length + Number(m[1])).startsWith('\nendstream')).toBe(true); });
  it('carries titles in any script and only safe labels', () => { const s = latin(writePdf([page], 'Карта')); expect(s).toContain('/Title <FEFF041A0430044004420430>'); expect(s).toContain('(Row 1, column 2) Tj'); });
  it('is never empty', () => { expect(() => writePdf([])).toThrow(); });
});
