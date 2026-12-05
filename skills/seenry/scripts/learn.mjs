#!/usr/bin/env node
/** Learn from what the person says about a result, so the next page does not repeat it.
 *
 *  node learn.mjs add "<their exact words>" --lesson "<the rule, in plain words>" [--check <page_check key>]
 *  node learn.mjs list
 *  node learn.mjs keep <n> | drop <n>
 *
 *  Run `add` whenever the person says a result is bad, in any words ("this won't convert", "repeated images?",
 *  "too busy", "lmao"), before fixing anything. A lesson starts as proposed: start.mjs prints it on every later task
 *  and check.mjs hands it to the critic. When the person confirms it (keep), it becomes a rule; a kept lesson that names
 *  a check (--check heroControl) turns that advisory check into a blocker. Lessons live beside the canvas link
 *  (~/.config/seenry/lessons.md), so they follow the person across projects. Only their words become lessons. */
import {realpathSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readLessons, writeLessons, lessonsFile, lessonsText} from './taste.mjs';
import {PAGE_KEYS} from './page_check.mjs';

function main(args) {
  const flag = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
  const [cmd, ...rest] = args, list = readLessons();
  if (cmd === 'add') {
    const words = rest.find((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1].startsWith('--'))), lesson = flag('lesson'), check = flag('check') || '';
    if (!words || !lesson) { console.error('Usage: node learn.mjs add "<their exact words>" --lesson "<the rule>" [--check <key>]'); return 2; }
    if (check && !PAGE_KEYS.includes(check)) { console.error(`No check "${check}". Checks: ${PAGE_KEYS.join(', ')}`); return 2; }
    if (list.some(l => l.lesson.toLowerCase() === lesson.toLowerCase())) { console.log(`Already learned: ${lesson}`); return 0; }
    list.push({status: 'proposed', date: new Date().toISOString().slice(0, 10), words, lesson, check});
    writeLessons(list);
    console.log(`Learned (proposed, ${list.length}): ${lesson}\nIn ${lessonsFile()}. Every later task prints it; ask the person once at the end whether to keep it (learn.mjs keep ${list.length}).`);
    return 0;
  }
  if (cmd === 'keep' || cmd === 'drop') {
    const n = Number(rest[0]), item = list.find(l => l.n === n);
    if (!item) { console.error(`No lesson ${rest[0] ?? ''}. Run: node learn.mjs list`); return 2; }
    const next = cmd === 'drop' ? list.filter(l => l !== item) : list.map(l => l === item ? {...l, status: 'kept'} : l);
    writeLessons(next);
    console.log(`${cmd === 'drop' ? 'Dropped' : 'Kept'}: ${item.lesson}`);
    return 0;
  }
  if (cmd === 'list' || !cmd) { console.log(list.length ? lessonsText(list) : `No lessons yet (${lessonsFile()}).`); return 0; }
  console.error('Usage: node learn.mjs add "<their words>" --lesson "<rule>" [--check <key>] | list | keep <n> | drop <n>');
  return 2;
}

const real = p => { try { return realpathSync(p); } catch { return resolve(p); } };
if (process.argv[1] && real(process.argv[1]) === real(fileURLToPath(import.meta.url))) process.exitCode = main(process.argv.slice(2));
