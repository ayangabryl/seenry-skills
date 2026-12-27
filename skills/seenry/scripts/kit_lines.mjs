/** The parts in assets/base have their own tests. These helpers let the linters skip every line a page copied from them
 *  unchanged, so a report covers what was written for this page. An edited line no longer matches and is checked. */
import {existsSync, readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const KIT = join(dirname(fileURLToPath(import.meta.url)), '../assets/base');
let known;
const lines = () => (known ??= new Set(['base.css', 'base.js', 'marks.js', 'icons.js'].flatMap(name => {
  const file = join(KIT, name);
  return existsSync(file) ? readFileSync(file, 'utf8').split('\n').map(l => l.trim()).filter(l => l.length > 24) : [];
})));

/** True when this line is an unchanged line of the parts. */
export const isKitLine = line => lines().has(line.trim());

/** The same text with embedded fonts and images emptied. A 400KB payload is no design decision and only costs time. */
export const withoutPayloads = text => text.replace(/(data:[a-z0-9.+-]+\/[a-z0-9.+-]+(?:;[a-z0-9=.+-]+)*,)[A-Za-z0-9+/=%_-]{200,}/gi, '$1');

/** The same text with unchanged parts blanked. Line numbers stay the same. */
export const withoutKit = text => text.split('\n').map(l => (l.length > 24 && isKitLine(l) ? ' ' : l)).join('\n');
