// page_check.mjs on real pages: a padded page (the hero photo again below, a heading that repeats the hero, two
// sections with one job, three equal cards, a dead link, no study of real pages) blocks; the same page told as a story with its own images
// passes. node tests/page-check.browser.mjs --playwright <index.mjs>
import assert from 'node:assert/strict';
import {mkdtempSync, writeFileSync, copyFileSync, readFileSync, existsSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

const index = process.argv.indexOf('--playwright');
if (index < 0) throw new Error('Pass --playwright /absolute/path/to/playwright/index.mjs');
const dir = mkdtempSync(join(tmpdir(), 'seenry-page-check-'));
copyFileSync(resolve('skills/seenry/assets/examples/waterline/sea.jpg'), join(dir, 'sea.jpg'));
const css = `body{margin:0;font:18px/1.5 system-ui;color:#111;background:#fff} section,header{min-height:700px;position:relative;padding:64px} h1{font-size:64px;font-weight:500} .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1} .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px} .card{background:#f2f2f2;padding:24px;height:200px}`;
const hero = `<header data-seenry-part="Hero"><img class="bg" src="sea.jpg" alt=""><h1>Close the month in a day.</h1><p>Ledger reconciles every account overnight.</p><a href="#start">Start free</a></header>`;
writeFileSync(join(dir, 'padded.html'), `<!doctype html><html><head><style>${css}</style></head><body><main>${hero}
<section data-seenry-part="How it works"><h2>Close the month.</h2><div class="grid"><div class="card">Import every account from the bank feed</div><div class="card">Match each payment to its invoice by itself</div><div class="card">Export the close to your accountant in one file</div></div></section>
<section data-seenry-part="Overnight"><img class="bg" src="sea.jpg" alt=""><h2>What happens overnight</h2><p>The same steps again, in more words.</p><a href="#">Learn more</a></section>
<section data-seenry-part="Start" id="start"><h2>Try it on last month</h2><a href="#start">Start free</a></section></main></body></html>`);
writeFileSync(join(dir, 'story-padded.md'), `| Section | Role | What it adds |\n| --- | --- | --- |\n| Hero | hook | The promise and the one action |\n| How it works | how | The three steps of the close |\n| Overnight | how | What the product does while you sleep |\n| Start | close | Try it on last month's books, free |`);
writeFileSync(join(dir, 'told.html'), `<!doctype html><html><head><style>${css}</style></head><body><main>${hero}
<section data-seenry-part="The problem"><h2>Month end eats four days</h2><p>Spreadsheets, bank exports and chasing receipts until the numbers agree.</p></section>
<section data-seenry-part="How it works"><h2>It matches while you sleep</h2><p>Every payment is paired with its invoice by the morning.</p></section>
<section data-seenry-part="Start" id="start"><h2>Try it on last month</h2><a href="#start">Start free</a></section></main></body></html>`);
writeFileSync(join(dir, 'story-told.md'), `| Section | Role | Follows | What it adds |\n| --- | --- | --- | --- |\n| Hero | hook | alpha.com 1 | The promise and the one action |\n| The problem | problem | beta.io 3 | Four days lost to spreadsheets every month |\n| How it works | how | alpha.com 2 | Payments matched to invoices overnight |\n| Start | close | beta.io 9 | Try it on last month's books, free |`);
const site = name => `## ${name}\n\n| Screen | Largest line | Words | Picture | Shows | How it is made |\n| --- | --- | --- | --- | --- | --- |\n` + [1, 2, 3].map(n => `| ${n} | Line | 20 | 10% | One heading and a sentence on a plain ground | One line names the job and nothing competes |`).join('\n') + `\n\nSignature: every tile lit in its own colour of light\nThe flow in one line: headline and button, then the product itself, then logos\n`;
writeFileSync(join(dir, 'study.md'), `# Study\n\n## Our page\n\nSignature: the ledger closing line by line in every section\nProduct shown as: the real app window at 2x on a desk photograph\n\n${site('alpha.com')}\n${site('beta.io')}`);

const run = (page, story, study) => {
  const out = join(dir, page + '.json');
  const r = spawnSync(process.execPath, [resolve('skills/seenry/scripts/page_check.mjs'), join(dir, page + '.html'), '--dir', dir, '--taste', '/dev/null', '--story', join(dir, story), '--study', join(dir, study), '--json', out, '--playwright', process.argv[index + 1]], {encoding: 'utf8', timeout: 120000});
  return {code: r.status, log: r.stdout + r.stderr, ...JSON.parse(readFileSync(out, 'utf8'))};
};
const padded = run('padded', 'story-padded.md', 'no-study.md');
const keys = padded.blockers.map(b => b.key);
assert.equal(padded.code, 1, padded.log);
for (const k of ['repeatedImage', 'heroEcho', 'equalCards', 'deadLink', 'studyMissing']) assert.ok(keys.includes(k), `${k} missing:\n${padded.log}`);
assert.ok(padded.notes.some(n => /2 sections do the same job \(how\): How it works, Overnight/.test(n)), 'a repeated role is advice');
const told = run('told', 'story-told.md', 'study.md');
assert.equal(told.code, 0, told.log);
assert.deepEqual(told.blockers, []);
// study.mjs saves a page screen by screen, a contact sheet and a table left for the agent to fill in.
const sd = join(dir, 'study-out');
const st = spawnSync(process.execPath, [resolve('skills/seenry/scripts/study.mjs'), pathToFileURL(join(dir, 'padded.html')).href, '--dir', sd, '--playwright', process.argv[index + 1]], {encoding: 'utf8', timeout: 120000});
assert.equal(st.status, 0, st.stdout + st.stderr);
const table = readFileSync(join(sd, 'study.md'), 'utf8');
assert.match(table, /\| 1 \| Close the month in a day\. \(64px\) \| \d+ \| \d+% \| … \| … \|/, table);
assert.ok(existsSync(join(sd, 'study', 'padded-html', 'sheet.jpg')) && existsSync(join(sd, 'study', 'padded-html', '01.jpg')), st.stdout);
assert.ok(existsSync(join(dir, 'review', 'follow.jpg')), 'each section beside the screen it follows');
console.log('page check: ok');
