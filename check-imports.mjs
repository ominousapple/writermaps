// Fails if anything outside src/obsidian imports "obsidian", or core touches ui, or rive leaks out of src/rive.
import fs from 'fs'; import path from 'path'; let bad = 0;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name).replaceAll('\\', '/')]);
for (const f of walk('src').filter((f) => f.endsWith('.ts'))) { const t = fs.readFileSync(f, 'utf8'), no = (re, why) => { if (re.test(t)) { bad++; console.error(f + ': ' + why); } };
  if (!f.startsWith('src/obsidian/')) no(/from ['"]obsidian['"]/, 'imports obsidian'); if (!f.startsWith('src/rive/') && f !== 'src/assets.d.ts') no(/@rive-app/, 'imports the Rive runtime'); if (f.startsWith('src/core/')) no(/from ['"]\.\.\/(ui|rive|obsidian)/, 'core depends on an outer layer'); no(/innerHTML|as any\)?\.app|\(app as any\)/, 'innerHTML or private Obsidian API'); }
console.log(bad ? bad + ' problems' : 'imports ok'); process.exit(bad ? 1 : 0);
