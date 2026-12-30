import { describe, expect, it } from 'vitest'; import { good, readAtlas, writeAtlas, type Atlas } from '../src/core/atlas'; import { toSvg } from '../src/core/svg'; import { judge } from '../src/core/safe'; import first from './first-format.json';
const old = first.map;
const full = () => readAtlas(JSON.stringify({ version: 2, areas: [{ id: 'a', kind: 'land', points: [[0, 0], [100, 0], [100, 100]] }], lines: [{ id: 'l', kind: 'road', points: [[0, 0], [50, 50], [90, 60]] }], pieces: [{ id: 'p', drawing: 'castle', x: 50, y: 50, scale: 1, name: '<b>&"Keep"' }, { id: 'q', drawing: 'mine', x: 10, y: 60, scale: 2 }], texts: [{ id: 't', text: '</text><script>x</script>', x: 1, y: 2 }], notes: [], drawings: { castle: { width: 10, height: 10, anchor: [5, 9], shapes: [{ path: 'M0 0L10 0L10 10Z', fill: '#aabbcc' }] }, mine: { width: 20, height: 20, anchor: [10, 20], image: 'Art/My tower.png', rive: 'Art/tower.riv' } } }));
describe('map file', () => {
  it('reads the first format without losing anything', () => { const a = JSON.parse(old), b = readAtlas(old); expect([b.areas.length, b.lines.length, b.pieces.length, b.texts.length, b.notes.length]).toEqual([a.land.length, a.paths.length, a.pieces.length, a.labels.length, a.cards.length]); expect(good(b, 'pieces').length).toBe(a.pieces.length); expect(b.pieces[0]!.x).toBe(a.pieces[0].x); });
  it('comes back the same', () => { const t = writeAtlas(full()); expect(writeAtlas(readAtlas(t))).toBe(t); });
  it('keeps what it does not understand', () => { const t = writeAtlas(readAtlas('{"version":2,"weather":{"rain":1},"pieces":[{"id":"x","dragon":true},7,null]}')); const d = JSON.parse(t); expect(d.weather).toEqual({ rain: 1 }); expect(d.pieces).toEqual([{ id: 'x', dragon: true }, 7, null]); });
  it('refuses what it cannot save safely', () => { for (const t of ['{', '[]', '7', 'null', '"x"', '{"version":3}', '{"version":"2"}', '{"pieces":{}}', '{"drawings":[]}']) expect(() => readAtlas(t), t).toThrow(); });
  it('survives 3000 damaged files', () => { let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, src = writeAtlas(full()), junk = [null, -1, 'x', [], {}, true, 1e300, [[null, 1]]]; let read = 0;
    for (let i = 0; i < 3000; i++) { let t: string; if (i % 2) { const a = Math.floor(rnd() * src.length); t = src.slice(0, a) + src.slice(a + Math.floor(rnd() * 9)); } else { const d = JSON.parse(src), hit = (o: any, n: number): void => { const k = Object.keys(o), x = k[Math.floor(rnd() * k.length)]!; if (n && o[x] && typeof o[x] === 'object' && Object.keys(o[x]).length) hit(o[x], n - 1); else o[x] = junk[Math.floor(rnd() * junk.length)]; }; hit(d, Math.floor(rnd() * 5)); t = JSON.stringify(d); }
      let d: Atlas; try { d = readAtlas(t); } catch { continue; } read++; expect(() => toSvg(d)).not.toThrow(); expect(toSvg(d)).not.toMatch(/NaN|undefined|Infinity|<script/); expect(() => readAtlas(writeAtlas(d))).not.toThrow(); } expect(read).toBeGreaterThan(500); });
});
describe('picture', () => {
  it('needs only the file', () => { const s = toSvg(full()); expect(s).toContain('M0 0L10 0L10 10Z'); expect(s).toContain('#aabbcc'); expect(s).not.toContain('<script'); });
  it('uses people\'s own pictures', () => expect(toSvg(full(), { image: (p) => 'data:' + p })).toContain('href="data:Art/My tower.png"'));
  it('has only black and white for ink', () => { const c = new Set(toSvg(full(), { ink: true }).match(/#[0-9a-f]{6}\b/gi)); expect([...c].sort()).toEqual(['#000000', '#ffffff']); });
});
describe('saving', () => {
  const a = writeAtlas(full()), b = writeAtlas(readAtlas('')); const j = (p: string, d: string | null, s: string, n: string) => judge(p, d, s, n).do;
  it('writes only when the file is as we last saw it', () => { expect(j('m.storymap', a, a, b)).toBe('write'); expect(j('m.storymap', a, b, b)).toBe('copy'); expect(j('m.storymap', null, a, b)).toBe('copy'); expect(j('m.storymap', b, a, b)).toBe('nothing'); });
  it('never touches notes, and never writes over or with a broken map', () => { expect(j('note.md', a, a, b)).toBe('stop'); expect(j('m.storymap', '{oops', '{oops', b)).toBe('copy'); expect(j('m.storymap', a, a, '{oops')).toBe('stop'); });
});
