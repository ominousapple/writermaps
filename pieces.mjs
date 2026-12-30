// Turns the drawings in the pieces folder into src/core/pieces.json, which the plugin carries inside main.js. Run through: npm run pieces
// A drawing is an SVG with only <path> elements. What SVG cannot say is in data-... attributes; pieces/README.md explains them.
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const num = (s, what) => { const v = Number(s); if (s === undefined || s.trim() === '' || !Number.isFinite(v)) throw new Error(`${what} must be a number`); return v; };
const spot = (s, what) => { const v = s.trim().split(/[\s,]+/).map((n) => num(n, what)); if (v.length !== 2) throw new Error(`${what} must be two numbers`); return v; };
const attributes = (t) => Object.fromEntries([...t.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)].map((m) => [m[1], m[2]]));
const colour = (c, alpha, what) => { if (!/^#[0-9a-f]{6}$/i.test(c)) throw new Error(`${what} must look like #a1b2c3`); return alpha === undefined ? c : c + Math.round(num(alpha, what + '-opacity') * 255).toString(16).padStart(2, '0'); };
export function readPiece(svg) {
  const text = svg.replace(/<\?xml[^>]*\?>|<!--[\s\S]*?-->/g, ''), top = text.match(/<svg\b([^>]*)>([\s\S]*)<\/svg>\s*$/); if (!top) throw new Error('not an SVG'); const a = attributes(top[1]), box = (a.viewBox ?? '').trim().split(/[\s,]+/).map(Number);
  if (box.length !== 4 || box[0] !== 0 || box[1] !== 0 || !(box[2] > 0) || !(box[3] > 0)) throw new Error('viewBox must be "0 0 width height"'); if (!a['data-anchor']) throw new Error('data-anchor is missing');
  const inside = top[2].replace(/<title>[\s\S]*?<\/title>/g, ''), left = inside.replace(/<path\b[^>]*\/>/g, '').trim(); if (left) throw new Error('only <path .../> is allowed, found: ' + left.slice(0, 60));
  const shapes = [...inside.matchAll(/<path\b([^>]*)\/>/g)].map((m) => { const p = attributes(m[1]); if (!p.d) throw new Error('a path has no d'); for (const k of ['transform', 'style', 'class']) if (p[k] !== undefined) throw new Error(`a path may not have ${k}`); const s = { path: p.d };
    if (p.fill !== 'none') s.fill = colour(p.fill ?? '#000000', p['fill-opacity'], 'fill'); if (p.stroke && p.stroke !== 'none') { s.line = colour(p.stroke, p['stroke-opacity'], 'stroke'); s.width = num(p['stroke-width'] ?? '1', 'stroke-width'); }
    if (p['data-light']) s.light = p['data-light']; if (p['data-spins']) s.spins = spot(p['data-spins'], 'data-spins'); return s; }); if (!shapes.length) throw new Error('nothing is drawn');
  const d = { width: box[2], height: box[3], anchor: spot(a['data-anchor'], 'data-anchor'), shapes }; if (a['data-moves']) { if (!['sway', 'bob'].includes(a['data-moves'])) throw new Error('data-moves must be sway or bob'); d.moves = a['data-moves']; } return d;
}
export function writePiece(d) {
  const paint = (k, c) => c === undefined ? '' : ` ${k}="${c.slice(0, 7)}"` + (c.length > 7 ? ` ${k}-opacity="${+(parseInt(c.slice(7), 16) / 255).toFixed(4)}"` : '');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${d.width * 4}" height="${d.height * 4}" viewBox="0 0 ${d.width} ${d.height}" data-anchor="${d.anchor.join(' ')}"${d.moves ? ` data-moves="${d.moves}"` : ''}>\n` + d.shapes.map((s) => `  <path d="${s.path}"${s.fill === undefined ? ' fill="none"' : paint('fill', s.fill)}${s.line === undefined ? '' : paint('stroke', s.line) + ` stroke-width="${s.width ?? 1}" stroke-linecap="round" stroke-linejoin="round"`}${s.light ? ` data-light="${s.light}"` : ''}${s.spins ? ` data-spins="${s.spins.join(' ')}"` : ''}/>\n`).join('') + '</svg>\n';
}
/** Every drawing in the folder, by "Kind/Look". */
export function readPieces(folder) { const out = {}; for (const kind of fs.readdirSync(folder, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()) for (const f of fs.readdirSync(path.join(folder, kind)).filter((f) => f.endsWith('.svg')).sort()) try { out[`${kind}/${f.slice(0, -4)}`] = readPiece(fs.readFileSync(path.join(folder, kind, f), 'utf8')); } catch (e) { throw new Error(`pieces/${kind}/${f}: ${e.message}`); } return out; }
export const packed = (folder) => '{\n' + Object.entries(readPieces(folder)).map(([k, d]) => JSON.stringify(k) + ':' + JSON.stringify(d)).join(',\n') + '\n}\n';
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { fs.writeFileSync('src/core/pieces.json', packed('pieces')); console.log(Object.keys(JSON.parse(fs.readFileSync('src/core/pieces.json', 'utf8'))).length, 'drawings packed'); }
