// Decides whether a save is safe. Only map files are ever written, and never over something we have not seen.
import { readAtlas } from './atlas'; import { readSheet } from './sheet';
const readers: [string, (t: string) => unknown][] = [['.storymap', readAtlas], ['.storysheet', readSheet]];
export type Verdict = { do: 'write' } | { do: 'nothing' } | { do: 'copy'; why: string } | { do: 'stop'; why: string };
/** disk: what is in the file now (null if it is gone). seen: what we last read or wrote. next: what we want to write. */
export function judge(path: string, disk: string | null, seen: string, next: string): Verdict {
  const read = readers.find(([e]) => path.endsWith(e))?.[1]; if (!read) return { do: 'stop', why: 'Only map files can be changed.' };
  try { read(next); } catch { return { do: 'stop', why: 'The map could not be saved, so the file was left as it was.' }; }
  if (disk === next) return { do: 'nothing' }; if (disk === null) return { do: 'copy', why: 'The map file was moved or deleted.' };
  if (disk !== seen) return { do: 'copy', why: 'The map was also changed somewhere else.' };
  try { read(disk); } catch { return { do: 'copy', why: 'The map file is damaged, so it was left as it was.' }; } return { do: 'write' };
}
