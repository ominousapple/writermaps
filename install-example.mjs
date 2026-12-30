// Puts the example maps into a vault. Never overwrites a file.
import { build } from 'esbuild'; import fs from 'fs'; import path from 'path'; const v = process.argv[2]; if (!fs.existsSync(path.join(v, '.obsidian'))) throw new Error('not a vault: ' + v);
const o = await build({ entryPoints: ['src/core/example.ts'], bundle: true, write: false, format: 'esm' }), { EXAMPLE } = await import('data:text/javascript;base64,' + Buffer.from(o.outputFiles[0].text).toString('base64')); let n = 0;
for (const [p, t] of Object.entries(EXAMPLE)) { const f = path.join(v, p); fs.mkdirSync(path.dirname(f), { recursive: true }); try { fs.writeFileSync(f, t, { flag: 'wx' }); n++; } catch (e) { if (e.code !== 'EEXIST') throw e; } } console.log(n, 'maps added');
