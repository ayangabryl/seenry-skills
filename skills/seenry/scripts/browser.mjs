/** Find Playwright and a browser for the page checks. The project's own copy comes first, then a global one. When Playwright
 *  has not downloaded a Chromium of its own, the Google Chrome or Edge on this computer does the job. */
import {execFileSync} from 'node:child_process';
import {existsSync, statSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export const MISSING = `Playwright was not found, so nothing was checked. Do one of these, then run it again:
  npm i -D playwright          in this project. The Google Chrome on this computer is used, so no browser download is needed.
  --playwright <path>          a copy that is somewhere else: its folder, or its index.mjs
  SEENRY_PLAYWRIGHT=<path>     the same, for every check`;

const NAMES = ['playwright', 'playwright-core'];
const beside = folder => { for (const name of NAMES) try { return createRequire(join(folder, 'package.json')).resolve(name); } catch {} };
const load = async file => { const m = await import(pathToFileURL(file).href); return m.chromium ? m : m.default; };
/** A path can name the package folder, a project that has it, or the file itself. */
function named(path) {
  const at = resolve(path); if (!existsSync(at)) throw new Error(`No Playwright at ${at}. Pass its folder or its index.mjs.`);
  if (!statSync(at).isDirectory()) return at;
  const file = [join(at, 'index.mjs'), join(at, 'index.js')].find(existsSync) || beside(at);
  if (!file) throw new Error(`No Playwright in ${at}. Pass its folder or its index.mjs.`);
  return file;
}
function shared() {
  try {
    const root = execFileSync('npm', ['root', '-g'], {encoding: 'utf8', timeout: 8000, stdio: ['ignore', 'pipe', 'ignore'], shell: process.platform === 'win32'}).trim();
    return NAMES.map(name => join(root, name, 'index.mjs')).find(existsSync);
  } catch { return undefined; }
}

export async function loadPlaywright(path) {
  const explicit = path || process.env.SEENRY_PLAYWRIGHT; if (explicit) return load(named(explicit));
  const near = beside(process.cwd()) || beside(resolve('..')); if (near) return load(near);
  for (const name of NAMES) try { const m = await import(name); return m.chromium ? m : m.default; } catch {}
  const far = shared(); if (far) return load(far);
  throw new Error(MISSING);
}

/** Start an engine. `options` are Playwright's own launch options. */
export async function openBrowser(playwright, engine = 'chromium', options = {}) {
  const start = more => playwright[engine].launch({headless: true, ...options, ...more});
  if (engine === 'chromium' && process.env.SEENRY_CHROME_PATH) return start({executablePath: process.env.SEENRY_CHROME_PATH});
  try { return await start(); } catch (error) {
    if (!/Executable doesn.t exist|playwright install/i.test(String(error.message))) throw error;
    if (engine === 'chromium') for (const channel of ['chrome', 'msedge']) try { return await start({channel}); } catch {}
    throw new Error(`Playwright has no ${engine} to open. Run: npx playwright install ${engine}${engine === 'chromium' ? '. Or set SEENRY_CHROME_PATH to a Chrome on this computer.' : ''}`);
  }
}
