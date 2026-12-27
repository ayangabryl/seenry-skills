// Seenry's working folder holds screenshots, logs and critic reports. It ignores itself, so `git add .` never commits it
// and the owner's own .gitignore is never edited.
import {mkdirSync, writeFileSync, existsSync, realpathSync} from 'node:fs';
import {join, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

export function markWorkDir(path) {
  const parts = path.split(sep), i = parts.lastIndexOf('.seenry');
  if (i < 0) return;
  const root = parts.slice(0, i + 1).join(sep) || sep;
  mkdirSync(root, {recursive: true});
  const ignore = join(root, '.gitignore');
  if (!existsSync(ignore)) writeFileSync(ignore, '*\n');
}

const real = path => { try { return realpathSync(path); } catch { return resolve(path); } };
/** True when this file is the command being run. Skills are often installed as links, so compare the real paths:
 *  comparing the typed path makes a linked command print nothing and look as if it worked. */
export const runDirectly = url => !!process.argv[1] && real(process.argv[1]) === real(fileURLToPath(url));
