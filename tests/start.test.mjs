import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync, spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {matchStyles, bans, steps, loadIndex, projectMode} from '../skills/seenry/scripts/start.mjs';
import {firstPass} from '../skills/seenry/scripts/first-pass.mjs';

const script = resolve('skills/seenry/scripts/start.mjs');

test('asking how to use it, or a mistyped option, reads no brief and calls nobody', async () => {
  let calls = 0; const server = createServer((_, res) => { calls++; res.end('# Taste'); }); await new Promise(done => server.listen(0, '127.0.0.1', done));
  const config = mkdtempSync(join(tmpdir(), 'seenry-link-')); writeFileSync(join(config, 'canvas-sync.json'), JSON.stringify({token: 'test', server: `http://127.0.0.1:${server.address().port}`}));
  const ask = args => new Promise(done => { let out = '', err = ''; const child = spawn(process.execPath, [script, ...args], {env: {...process.env, SEENRY_CONFIG_DIR: config}}); child.stdout.on('data', d => out += d); child.stderr.on('data', d => err += d); child.on('close', status => done({status, out, err})); });
  try {
    for (const flag of ['--help', '-h']) { const help = await ask([flag]); assert.equal(help.status, 0); assert.match(help.out, /start\.mjs/); assert.doesNotMatch(help.out, /The moment/); }
    const typo = await ask(['--optoins', 'a clinic dashboard']); assert.equal(typo.status, 2); assert.match(typo.err, /Unknown option --optoins/);
    assert.equal(calls, 0);
  } finally { server.close(); }
});

test('the first call names one playbook for the page, then the parts, before any other guide', () => {
  for (const [brief, playbook, mode] of [['phone app for splitting a restaurant bill', 'mobile-app', 'phone'], ['job board for a bike workshop', 'dashboard', 'app'], ['website for a clay studio', 'studio-editorial', 'site']]) {
    const {stdout} = run(['--no-taste', brief]); assert.match(stdout, new RegExp(`Read first\\n  references/mechanics/${playbook}\\.md`)); assert.match(stdout, new RegExp(`--mode ${mode} `));
    assert.ok(stdout.indexOf('Read first') < stdout.indexOf('Start from finished parts'), brief);
    if (playbook === 'studio-editorial') assert.doesNotMatch(stdout,/The moment|morph|grows its picture/);
    else assert.ok(stdout.indexOf('Read first') < stdout.indexOf('The moment'), brief);
  }
});

test('a visitor can save a plan, order a custom item or inspect a work without a subscription', () => {
  const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
  const lesson=start('A surf school website. Compare two lessons by price and save a plan.');
  assert.equal(lesson.interaction.kind, 'landing');
  assert.doesNotMatch(lesson.check, /billing/);
  assert.equal(start('Store custom printed team shirts').interaction.kind, 'product');
  assert.match(start('Create a virtual exhibition of Japanese woodblock prints').check, /same work/);
});

test('a new website connects its subject to two design choices without prescribing a layout', () => {
  const start=(...args)=>JSON.parse(run(['--no-taste','--json',...args]).stdout);
  const work=start('residential architects');
  assert.match(work.idea,/constraint shaped this project/);
  assert.match(work.idea,/competitor/);
  assert.match(start('roastery').idea,/producer/);
  assert.match(start('a falconry homepage').idea,/without the logo/);
  assert.equal(start('inventory dashboard').idea,undefined);
  assert.equal(start('--options','residential architects').idea,undefined);
});

test('start gives a concrete decision and a phone constraint before a build, even offline', () => {
  for (const [brief, kind, pattern] of [
    ['tandem kayak trips','outing',/participant|landmark/],
    ['solar production dashboard','meter',/axis labels/],
    ['risograph print shop','print',/colours/],
    ['guest house','stay',/room/],
    ['coffee roaster','coffee',/roast/],
    ['contemporary dance classes','timetable',/day/],
    ['orthodontic clinic','visit',/location/]
  ]) {
    const report=JSON.parse(run(['--no-taste','--json',brief]).stdout);
    assert.equal(report.decision?.kind, kind, brief);
    assert.match(report.decision.phone,pattern);
    assert.equal(report.check,report.decision.check);
    assert.doesNotMatch(JSON.stringify(report.decision),/tandem|orthodontic|risograph|solar production/i);
  }
  assert.equal(firstPass('guest house','docs'),null);
  assert.equal(firstPass('solar billing','dashboard'),null);
  assert.equal(firstPass('inventory of solar panels','dashboard').kind,'inventory');
  assert.equal(firstPass('inventory settings','dashboard'),null);
  assert.equal(firstPass('hotel search API','landing').kind,'software');
  assert.equal(firstPass('newsletter for falconers','landing'),null);
  assert.equal(firstPass('café opening hours','landing').kind,'dining');
  assert.equal(firstPass('kayak tours newsletter signup','landing','campaign'),null);
  assert.equal(firstPass('a clinic, without a hotel','landing').kind,'visit');
  assert.equal(firstPass('skip hotel offers, show the clinic','landing').kind,'visit');
  assert.equal(firstPass('warehouse inventory','dashboard','app').kind,'inventory');
});
// An empty config folder, so a developer's own Seenry link never leaks their taste into these runs.
const unlinked = mkdtempSync(join(tmpdir(), 'seenry-start-config-'));
const run = (args, cwd = process.cwd(), env = {}) => spawnSync(process.execPath, [script, ...args], {encoding: 'utf8', cwd, env: {...process.env, SEENRY_CONFIG_DIR: unlinked, ...env}});

test('a brief finds the styles whose keywords it uses, best first, at most three', () => {
  assert.equal(matchStyles('A landing page for a developer CLI and API, dark')[0].slug, 'dark-technical');
  assert.equal(matchStyles('Booking for a small restaurant and cafe')[0].slug, 'place-photographic');
  assert.equal(matchStyles('Pricing plans for our product')[0].slug, 'pricing-page');
  assert.equal(matchStyles('An online shop selling eyewear')[0].slug, 'commerce-product');
  assert.deepEqual(matchStyles('xyzzy plugh'), []);
  for (const brief of ['saas dashboard analytics with charts and metrics for a startup landing', 'ai agent']) assert.ok(matchStyles(brief).length <= 3);
});

test('every style on the shelf can be found from its own keywords', () => {
  for (const s of loadIndex()) assert.equal(matchStyles(s.keywords.join(' '))[0].slug, s.slug);
});

test('the bans and steps come from their files, one line each', () => {
  const b = bans(), md = readFileSync('skills/seenry/references/bans.md', 'utf8');
  assert.equal(b.length, md.split('\n').filter(l => l.startsWith('- ')).length);
  assert.ok(b.includes('Boxing every element in a card'));
  assert.ok(b.every(l => !l.includes('\n') && l.length < 140));
  const s = steps();
  assert.equal(s.length, 9);
  assert.match(s[0], /^1\. Brief: `<canvas> init`/);
  assert.match(s[8], /^9\. Check: .*check\.mjs/);
  assert.match(s[6], /^7\. Extend: `<canvas> verify` \(canvas only\)/);
  assert.match(s[7], /^8\. Build: `<canvas> compare <sketch> <url>`/);
});

test('the mode says where the pick is built: in the project\'s framework, or on the canvas for an empty folder', () => {
  const empty = mkdtempSync(join(tmpdir(), 'seenry-mode-'));
  mkdirSync(join(empty, '.seenry'));
  assert.deepEqual(projectMode(empty), {project: false, framework: '', evidence: ''});
  const out = run(['--options','pricing page for a saas product'], empty).stdout;
  assert.match(out, /Mode: empty folder: full page on canvas\./);
  assert.match(out, /Skip the canvas when the person says "just build it", "no options", "skip the canvas", "straight in code", or their project instructions say so/);
  assert.match(out, /MOTION\.md and check\.mjs still run/);

  const next = mkdtempSync(join(tmpdir(), 'seenry-mode-'));
  writeFileSync(join(next, 'package.json'), JSON.stringify({dependencies: {next: '15.0.0', react: '19.0.0'}}));
  assert.equal(projectMode(next).framework, 'Next.js', 'the meta-framework, not the library under it');
  const built = run(['--options','pricing page for a saas product'], next);
  assert.match(built.stdout, /Mode: project found \(package\.json\): build the pick in Next\.js\. Step 7 writes the full page straight in its code, not on the canvas/);
  assert.ok(built.stdout.split('\n').length <= 65, `${built.stdout.split('\n').length} lines`);
  assert.equal(JSON.parse(run(['--json', 'pricing'], next).stdout).mode.framework, 'Next.js');
  assert.doesNotMatch(run(['pricing', '--no-steps'], next).stdout, /Mode:/);

  const setup = mkdtempSync(join(tmpdir(), 'seenry-mode-'));
  writeFileSync(join(setup, 'package.json'), JSON.stringify({devDependencies: {playwright: '1.50.0'}}));
  assert.equal(projectMode(setup).project, false, 'the Playwright the setup installs is not an app');
  writeFileSync(join(setup, 'package.json'), JSON.stringify({scripts: {dev: 'node server.js'}, devDependencies: {playwright: '1.50.0'}}));
  assert.equal(projectMode(setup).project, true);

  const rails = mkdtempSync(join(tmpdir(), 'seenry-mode-'));
  writeFileSync(join(rails, 'Gemfile'), "gem 'rails', '~> 8.0'\n");
  assert.equal(projectMode(rails).framework, 'Rails');
  const vite = mkdtempSync(join(tmpdir(), 'seenry-mode-'));
  writeFileSync(join(vite, 'package.json'), JSON.stringify({devDependencies: {vite: '6.0.0'}}));
  assert.equal(projectMode(vite).framework, 'Vite');
  const site = mkdtempSync(join(tmpdir(), 'seenry-mode-'));
  writeFileSync(join(site, 'index.html'), '<!doctype html>');
  assert.equal(projectMode(site).project, true);
});

test('explicit --studio prints matches, bans and steps, short', () => {
  const r = run(['--studio','A landing page for a developer CLI and API, dark']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^Styles that fit/);
  assert.match(r.stdout, /dark-technical/);
  assert.match(r.stdout, /Never \(references\/bans\.md\)/);
  assert.match(r.stdout, /Build in code by default/);
  assert.ok(r.stdout.split('\n').length <= 65, `${r.stdout.split('\n').length} lines`);
  assert.doesNotMatch(r.stdout, /## Identity/, 'without --style no brief is printed whole');
});

test('--style prints that brief whole; an unknown style names the shelf', () => {
  const r = run(['--style', 'pricing-page', '--no-steps']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^# Pricing page/);
  assert.match(r.stdout, /## Below the hero/);
  assert.doesNotMatch(r.stdout, /Steps \(SKILL\.md\)/);
  const bad = run(['--style', 'nope']);
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /pricing-page/);
});

test('with no words it reads .seenry/brief.md, and says so when there is none', () => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-start-'));
  assert.match(run([], dir).stdout, /No brief yet/);
  mkdirSync(join(dir, '.seenry'));
  writeFileSync(join(dir, '.seenry', 'brief.md'), 'A studio portfolio for an architecture practice.');
  assert.match(run(['--studio'], dir).stdout, /studio-portfolio/);
  const json = JSON.parse(run(['--json', 'restaurant booking'], dir).stdout);
  assert.ok(json.check && !json.matches);
  assert.equal(json.action, 'build');
  assert.equal(json.steps.length, 3);
  assert.match(json.steps[2], /Second pass.*1280×720.*buttons.*dividers.*Hide each chart/);
  assert.match(json.steps[1], /regular and emphasis/);
  assert.match(json.steps[1], /subtitles without em dashes or decorative lines/);
  assert.equal(JSON.parse(run(['--json','--options','restaurant booking'],dir).stdout).steps.length,9);
});

test('on a linked computer the first call prints the person\'s taste, and never waits on a server that is away', async () => {
  const file = '# Taste\n\n## What they chose\n\n- Light pages\n- Big headlines\n\n## Never\n\n- Carousels that move on their own\n\n## Sites and images they love\n\n- Linear: <https://linear.app/>\n';
  let asked = '';
  const server = createServer((req, res) => { asked = `${req.url} ${req.headers.authorization}`; res.writeHead(200, {'content-type': 'text/markdown'}); res.end(file); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const config = mkdtempSync(join(tmpdir(), 'seenry-start-linked-')), token = 'seenry_canvas_' + 'x'.repeat(43);
  const link = url => writeFileSync(join(config, 'canvas-sync.json'), JSON.stringify({server: url, token}));
  // The server lives in this process, so the script runs without blocking it.
  const start = args => new Promise(done => { const child = spawn(process.execPath, [script, ...args], {env: {...process.env, SEENRY_CONFIG_DIR: config}}); let out = ''; child.stdout.on('data', c => { out += c; }); child.on('close', status => done({status, out})); });
  try {
    link(`http://127.0.0.1:${server.address().port}`);
    const linked = await start(['pricing page for a saas product']);
    assert.equal(linked.status, 0);
    assert.equal(asked, `/api/account/taste.md Bearer ${token}`);
    assert.match(linked.out, /Their taste, from their Seenry account[\s\S]*Light pages[\s\S]*Carousels that move on their own[\s\S]*linear\.app/);
    assert.equal(linked.out.indexOf('Their taste'),0);
    assert.ok(!linked.out.includes(token));
    assert.equal(JSON.parse((await start(['pricing page', '--json'])).out).taste, file.trim());
    assert.ok(!(await start(['pricing page', '--no-taste'])).out.includes('Their taste'));
  } finally { await new Promise(r => server.close(r)); }
  link('http://127.0.0.1:9');
  const away = await start(['pricing page for a saas product']);
  assert.equal(away.status, 0);
  assert.ok(!away.out.includes('Their taste'));
  assert.match(away.out, /Build in code by default/);
});

test('a place brief gets the place style, and the words every brief uses never pull in software styles', () => {
  const slugs = brief => matchStyles(brief).map(s => s.slug);
  assert.equal(slugs('landing page for Hytte, my cabin rentals')[0], 'place-photographic');
  assert.ok(!slugs('landing page for Hytte, my cabin rentals').some(s => ['product-stage', 'image-interlock', 'app-shell'].includes(s)));
  assert.equal(slugs('landing page for Lull, my sleep app')[0], 'mobile-app-landing');
  assert.ok(!slugs('landing page for Lull, my sleep app').includes('app-shell'));
  assert.equal(slugs('a dashboard for my app')[0], 'app-shell');
});

test('short JSON respects direct builds, opt-in and explicit scope',()=>{
 const args=['--json','--no-taste','--suggested','product','API quickstart for checkout'];
 const a=JSON.parse(run(args).stdout);
 assert.equal(a.visitor.journey,'docs');
 assert.equal(a.action,'build');
 assert.ok(a.steps.every(step=>!step.includes('<canvas>')));
 assert.equal(JSON.parse(run([...args,'--options']).stdout).action,'options');
 assert.equal(JSON.parse(run([...args,'--options','--direct']).stdout).action,'build');
 assert.deepEqual(JSON.parse(run([...args,'--no-steps']).stdout).steps,[]);
});

test('ordinary builds lead with the task and leave studio presets out of both output formats', () => {
  for (const brief of ['A landing page for a dental practice','A cabin retreat','An editing app pricing page','CRM pipeline dashboard']) {
    const args = ['--no-taste',brief];
    const text = run(args).stdout;
    const report = JSON.parse(run(['--json',...args]).stdout);
    assert.ok(report.check && text.includes(report.check));
    assert.doesNotMatch(text+' '+JSON.stringify(report),/signatureCraftToy|Lineage|Dials|heroBlueprint|culturalConcept|closingGrammar|palette|bans.md/i);
    assert.equal(report.steps.length,3);
    assert.match(text,/verify its destination/);
  }
});

test('a contact directory can be complete without sales stages or editing', () => {
  const start = brief => JSON.parse(run(['--no-taste', '--json', brief]).stdout);
  for (const brief of [
    'Build a read-only CRM dashboard. Search for a member and open their details.',
    'Design a contact directory page for our association.',
    'A read-only CRM sales pipeline with a list of deals.'
  ]) {
    const plan = start(brief);
    assert.equal(plan.archetype, 'crm', brief);
    assert.equal(plan.decision?.kind, 'directory', brief);
    assert.match(plan.check, /similar names/);
    assert.match(plan.moment.next, /focus.*position/);
    assert.doesNotMatch(JSON.stringify(plan), /failed save|edit one record|moving a deal|next stage|timeline|time range|drawer|portrait/i);
  }
  const pipeline = start('Build a CRM pipeline board where sales reps move deals between stages.');
  assert.match(pipeline.moment.change, /deal.*stage/);
  assert.match(pipeline.check, /stage.*totals/);
  for (const journey of ['crm','app']) {
    assert.equal(firstPass('Read-only contact list', 'crm', journey)?.kind, 'directory');
    assert.equal(firstPass('CRM, deal pipeline', 'crm', journey), null);
    assert.equal(firstPass('Edit contacts', 'crm', journey)?.kind, 'record');
  }
  const edit = start('Build a CRM workspace to edit contacts and save changes.');
  assert.match(edit.check, /[Ee]dit.*save/);
  assert.equal(start('Build a search bar for the CRM contact directory.').scope, 'component');
  assert.equal(start('Build a landing page for contact directory software.').archetype, 'landing');
});

test('first build explains the choice, transition and outcome for the requested job', () => {
  const start=(...args)=>JSON.parse(run(['--no-taste','--json',...args]).stdout);
  for(const [brief,kind,decision,check] of [
    ['a restaurant landing page','landing',/commitment/,/destination/],
    ['landing page for analytics software','landing',/promise/,/destination/],
    ['lighting store selling furniture','product',/price/,/arrow keys/],
    ['video sales letter for a workshop','video',/without pressing play/,/Block playback/],
    ['VSL funnel analytics dashboard','dashboard',/exception/,/filter/],
    ['VSL for an analytics dashboard','video',/pressing play/,/Block playback/],
    ['landing page for a rooftop solar installer','landing',/promise/,/destination/],
    ['ceramics brand launch','landing',/promise/,/destination/],
    ['solar production dashboard','dashboard',/time range/,/filter/],
    ['workshop registration','landing',/evidence|proof/,/destination/],
    ['lead magnet for course creators','landing',/promise/,/destination/],
    ['skip video sales letter, show a bistro menu','landing',/promise/,/destination/],
  ]){
    const result=start(brief+' PRIVATE_TOKEN_03');
    assert.equal(result.interaction.kind,kind,brief);
    assert.match(result.interaction.choice,decision);
    assert.match(result.interaction.verify,check);
    assert.ok(result.interaction.measure && result.interaction.motion);
    assert.doesNotMatch(JSON.stringify(result.interaction),/PRIVATE_TOKEN/);
    assert.match(result.steps[0],/Back.*crop.*reduced motion/);
    assert.ok(run(['--no-taste',brief]).stdout.includes(result.interaction.motion),brief);
  }
  for(const brief of ['settings dashboard','API documentation','iOS app','comparison pricing page','sign-in form','reset password','OAuth consent']){
    assert.equal(start(brief).interaction,undefined,brief);
  }
  assert.match(start('account login').check,/account step/);
  assert.match(start('ceramics brand launch').decision.check,/launch/);
  assert.equal(start('installer le CLI').visitor.journey,'docs');
  assert.equal(start('landing page for SSO software').interaction.kind,'landing');
  assert.equal(start('--options','video sales letter').interaction,undefined);
  assert.ok(start('--no-steps','video sales letter').interaction);
});

test('access metrics stay in the dashboard while an actual login keeps its recovery check', () => {
  const start = brief => JSON.parse(run(['--no-taste','--json',brief]).stdout);
  for (const brief of [
    'Login failure rate dashboard by browser and country',
    'Dashboard comparing weekly sign-up rate by acquisition source',
    'Email verification failure rate dashboard by market',
    'Authentication analytics dashboard showing successful and failed logins'
  ]) {
    const out = start(brief);
    assert.equal(out.scope,'page',brief);
    assert.equal(out.decision?.kind,'comparison',brief);
    assert.match(out.check,/zero baseline/,brief);
    assert.doesNotMatch(out.check,/account step/,brief);
  }
  for (const brief of ['Login page for an analytics dashboard','Password reset form','Multi-screen revenue dashboard with login'])
    assert.match(start(brief).check,/account step/,brief);
  for (const brief of ['Signup funnel by channel','Password reset completion and failure rates','Rate of failed logins by country'])
    assert.equal(firstPass(brief,'dashboard')?.kind,'comparison',brief);
  for (const brief of ['Signup flow with optional invite','Signup form with conversion tracking','Login rate limits','Login button for a revenue dashboard'])
    assert.notEqual(firstPass(brief,'dashboard')?.kind,'comparison',brief);
});

test('a read-only report preserves data disclosures and limits failure checks to real requests', () => {
  const brief = 'Read-only finance dashboard comparing revenue against budget for a closed quarter. Offline demo with a visible illustrative data disclosure.';
  const args = ['--no-taste', brief];
  const plan = JSON.parse(run(['--json', ...args]).stdout);
  assert.equal(plan.decision.kind, 'comparison');
  assert.match(plan.check, /[Rr]econcile.*source/);
  assert.match(plan.steps[0], /source.*disclosures visible.*[Ll]abel illustrative data/);
  const text = run(args).stdout;
  assert.ok(text.includes(plan.steps[0]) && text.includes(plan.interaction.verify));
  assert.doesNotMatch(bans().join(' '), /illustrative|demo data|sample data/i);

  const live = JSON.parse(run(['--json', '--no-taste', 'Operations dashboard with server-side filters']).stdout);
  for (const {interaction} of [plan, live]) {
    assert.match(interaction.verify, /zero, missing data and no matches/);
    assert.match(interaction.verify, /local filters.*source rows/);
    assert.match(interaction.verify, /Only if filters send requests.*loading.*stale replies.*recovery.*failure/);
    assert.doesNotMatch(interaction.motion, /replies|responses/);
  }
});

test('first drafts distinguish resource allocation, a short confirmation and product scale', () => {
  const plan = brief => JSON.parse(run(['--json','--no-taste',brief]).stdout);
  for (const topic of ['equipment scheduling','port vessel scheduling','crew conflicts','room assignments']) {
    const result=plan(topic+' dashboard');
    assert.equal(result.decision.kind,'allocation');
    assert.match(result.decision.check,/filters.*Undo/);
    assert.match(result.interaction.layout,/trigger/);
  }
  for (const topic of ['flower shop bouquets','florist selling bouquets by size']) {
    const result=plan(topic);
    assert.equal(result.decision.kind,'flowers');
    assert.equal(result.interaction.kind,'product');
    assert.match(result.decision.lead,/same scale/);
  }
  assert.equal(plan('crew scheduling settings dashboard').decision,undefined);
  assert.equal(plan('social post scheduling dashboard').decision,undefined);
  assert.equal(plan('software for flower shops').decision.kind,'software');
  assert.equal(plan('flower shop newsletter signup').decision,undefined);
  assert.match(plan('workshop video sales letter').interaction.layout,/compact review/);
  assert.match(plan('guided hiking trips').interaction.layout,/short laptop/);
});

test('navigation links do not turn a homepage into a checkout, pricing screen or tutorial', () => {
  const start = (...args) => JSON.parse(run(['--no-taste', '--json', ...args]).stdout);
  for (const links of ['quickstart and pricing links', 'links to pricing and docs', 'a checkout link']) {
    const brief = 'Design a marketing homepage for a toolkit for coding agents. Include ' + links + '.';
    const plan = start(brief);
    assert.equal(plan.decision.kind, 'software', brief);
    assert.equal(plan.interaction.kind, 'landing');
    assert.match(plan.study.content, /actual input/);
    assert.ok(run(['--no-taste', brief]).stdout.includes(plan.study.craft));
  }
  assert.equal(start('Build a pricing page for a website builder').archetype, 'pricing');
  assert.equal(start('Quickstart documentation with a homepage link').archetype, 'docs');
  assert.equal(start('Build the checkout for our website').archetype, 'pricing');
  assert.equal(start('A landing page for surf school lessons').decision.kind, 'timetable');
  assert.equal(start('Store custom race bib printing').decision.kind, 'print');
});

test('study uses only fixed prompts and preserves settings, approvals and options', () => {
  const start = (...args) => JSON.parse(run(['--no-taste', '--json', ...args]).stdout);
  for (const kind of ['royalty', 'channel mix', 'revenue by market', 'expense breakdown']) {
    const result = start(kind + ' dashboard PRIVATE_TITLE');
    assert.equal(result.decision.kind, 'breakdown');
    assert.match(result.study.content, /share of the whole/);
    assert.match(result.study.refine, /up to three/);
    assert.doesNotMatch(JSON.stringify(result.study), /PRIVATE_TITLE/i);
  }
  assert.equal(start('inventory dashboard').decision.kind, 'inventory');
  assert.equal(start('dashboard without revenue splits').decision, undefined);
  for (const term of ['royalty dashboard settings', 'sign in', 'API documentation', 'pricing page'])
    assert.equal(start(term).study, undefined);
  assert.equal(start('--options', 'dashboard').study, undefined);
});


test('a named workflow editor outranks sample records and their outcomes', () => {
  const start = brief => JSON.parse(run(['--no-taste', '--json', brief]).stdout);
  for (const name of ['workflow editor', 'automation builder', 'routing designer']) {
    const result = start('Build a responsive ' + name + ' for venues. Small groups get a room guide. Try Birch Studio. Deliver a self-contained website.');
    assert.equal(result.archetype,'dashboard');
    assert.equal(result.visitor.journey,'app');
    assert.equal(result.decision.kind,'workflow');
    assert.match(result.interaction.choice,/rule/);
    assert.match(result.study.content,/connector/);
  }
  for (const [brief, expected] of [
    ['Landing page for a workflow editor','landing'],
    ['Workflow editor pricing page','pricing'],
    ['Quickstart docs for the automation builder','docs'],
    ['Workflow editor for iOS','mobile-app']
  ]) assert.equal(start(brief).archetype,expected,brief);
});

test('scope keeps a local change or component out of page design and preserves token edits', () => {
  const start = (...args) => JSON.parse(run(['--no-taste','--json',...args]).stdout);
  for (const [brief,scope] of [
    ['Fix the layout shift when opening the filter drawer','edit'],
    ['Animate this button on our landing page','edit'],
    ['Make the existing table responsive','edit'],
    ['Tighten spacing','edit'],
    ['A tactile timer widget for a tea site','component'],
    ['Build a language switcher for the booking page','component']
  ]) {
    const result = start(brief);
    assert.equal(result.scope,scope,brief);
    assert.equal(result.steps.length,3);
    for (const key of ['idea','playbook','moment','base','decision','study','interaction']) assert.equal(result[key],undefined);
    assert.doesNotMatch(result.steps.join(' '),/hero|brand mark|headline|logo/i);
    assert.match(result.check,scope==='component'?/exact downstream value|Switch language/:/scroll positions/);
  }
  const rail = start('A railway website with a trip finder and a language selector');
  assert.equal(rail.decision.kind,'journey');
  assert.match(rail.check,/connection.*Switch language/);
  assert.equal(start('A trail card for the trip overview').scope,'component');
  assert.equal(start('A gift card site').scope,'page');
  assert.deepEqual(start('Tighten spacing').edit,{rhythm:'tight'});
  assert.deepEqual(start('--no-steps','A timer widget').steps,[]);
  for(const brief of ['Website with a timer widget','A dashboard for managing filters','A component library','A tea timer landing page']) {
    const result=start(brief);
    assert.equal(result.scope,'page',brief);
    assert.ok(result.playbook);
  }
  const product = start('A multi-screen order dashboard with filters');
  assert.equal(product.scope,'project');
  assert.match(product.check,/component_compare.*scroll positions/);
  assert.match(product.steps[1],/breakpoint/);
  assert.equal(start('--scope','component','Website with a timer widget').scope,'component');
  assert.equal(run(['--scope','guess','a widget']).status,2);
});

test('studio preserves the task, its narrow layout and the check when the industry shelf misses', () => {
  for (const [brief, kind] of [
    ['A website for a rural railway timetable','journey'],
    ['A website for a marine ecology field station','fieldwork'],
    ['A community pottery workshop website','timetable'],
    ['A website for a film festival','timetable'],
    ['An edge computing platform website','network']
  ]) {
    const plan = (...args) => JSON.parse(run(['--json','--no-taste',...args,brief]).stdout);
    const ordinary = plan(), studio = plan('--studio');
    assert.equal(studio.decision.kind,kind,brief);
    for (const key of ['decision','check','moment','idea','composition','steps']) assert.deepEqual(studio[key],ordinary[key],key);
    assert.match(studio.composition,/actual size/);
    assert.equal(studio.briefExpansion,undefined);
    const text=run(['--studio','--no-taste',brief]).stdout;
    assert.ok(text.includes(ordinary.decision.lead) && text.includes(ordinary.check));
    assert.doesNotMatch(text,/saas-ops|Dry-Run Rule Builder|Concept:|Hero:|wordmark.inspector|Scale >=/i);
  }
});

test('a client project is a study and keeps the actual product as the interaction', () => {
  const studio = brief => JSON.parse(run(['--json','--no-taste','--studio',brief]).stdout);
  const edge = studio('Otherkind Cloudflare Workers');
  assert.equal(edge.decision.kind,'network');
  assert.equal(edge.industryWorld,'developer');
  assert.match(edge.briefExpansion.signatureInteractive,/request/);
  assert.match(edge.studyNote,/Optional study/);
  for (const brief of ['A timer widget', 'Change only the header spacing','A sign-in page']) {
    const narrow = studio(brief);
    for (const key of ['composition','culturalConcept','briefExpansion','matches','dials']) assert.equal(narrow[key],undefined,brief);
  }
});

test('a comparison, hosting requirement or settings subject cannot supply a new product', () => {
  const studio = brief => JSON.parse(run(['--json','--no-taste','--studio',brief]).stdout);
  for (const brief of ['A billing settings page for Cloudflare Workers','An email preferences screen for a local theatre']) {
    const result=studio(brief);
    assert.match(result.check,/saved value.*Cancel/);
    assert.equal(result.briefExpansion,undefined);
    assert.equal(result.moment,undefined);
  }
  const bakery=studio('A landing page for a bakery with photos hosted on Cloudflare');
  assert.equal(bakery.decision.kind,'dining');
  assert.equal(studio('A bakery homepage, use Cloudflare Workers for hosting').decision.kind,'dining');
  assert.equal(studio('A bakery website using a CDN for images').decision.kind,'dining');
  assert.equal(studio('An inventory dashboard with user preferences and a stock list').decision.kind,'inventory');
  assert.equal(studio('A mobile app to split bills with dietary preferences').decision.kind,'split');
  assert.equal(studio('A website for a wetland research station').decision.kind,'fieldwork');
  assert.notEqual(bakery.signatureCraftToy,'procedural-halftone-canvas');
  assert.equal(studio('A film festival website inspired by Otherkind Cloudflare Workers').decision.kind,'timetable');
  const portfolio=studio('A one-page portfolio for a bookbinding workshop, no classes or programme');
  assert.doesNotMatch(JSON.stringify(portfolio),/syllabus|cohort schedule/i);
});

test('the component skill stays subordinate to a larger task', () => {
  const start = (...args) => JSON.parse(run(['--no-taste','--json',...args]).stdout);
  for (const brief of [
    'an approval card','a tool call inspector','a range trimmer',
    'a before-and-after image comparison','a language switcher'
  ]) {
    const plan = start('Build ' + brief + ' for an app with PRIVATE_SENTINEL');
    assert.equal(plan.scope,'component',brief);
    assert.equal(plan.component.skill, 'seenry-components');
    assert.equal(plan.component.example, undefined);
    assert.ok(plan.component.build && plan.component.check);
    assert.doesNotMatch(JSON.stringify(plan.component),/PRIVATE/i);
    assert.match(plan.check,/trigger.*neighbour.*scrollbars/);
  }
  const brief = 'A regional rail timetable website with a language switcher';
  const page = start(brief);
  assert.equal(page.scope,'page');
  assert.equal(page.component.skill, 'seenry-components');
  assert.match(page.interaction.verify,/midnight.*missed connection/);
  assert.doesNotMatch(page.interaction.choice,/offer/);
  assert.doesNotMatch(start('A photo comparison slider').check,/visible mark|thumb mapping/);
  assert.match(page.check,/connection.*Switch language/);
  assert.deepEqual(start('--studio',brief).component,page.component);
  assert.match(run(['--no-taste',brief]).stdout,/Use seenry-components/);
  for (const q of ['Fix the jump when opening a language menu', 'Show me two options for an approval card',
    'A site for an approval software company','A landing page for a video editor', 'A site without a language picker'])
    assert.equal(start(q).component, undefined,q);
});

test('a component keeps the relevant checks from its host task', () => {
  for (const [brief, part, context] of [
    ['a file uploader for the account settings page', /rejected file/, /preference/],
    ['a reset password dialog for our account page', /Escape/, /expired link/],
    ['a date picker for a hotel booking dashboard', /time zone/, /unavailable night/],
    ['a filter menu for the inventory dashboard', /zero results/, /low-stock SKU/]
  ]) {
    const result=JSON.parse(run(['--no-taste','--json','Design '+brief]).stdout);
    assert.equal(result.scope,'component',brief);
    assert.match(result.component.check,part,brief);
    assert.match(result.check,context,brief);
    assert.equal(result.playbook,undefined);
  }
});

test('the evidence in a homepage brief changes the composition even when the category is the same', () => {
  const directions = new Set();
  for (const [brief, detail] of [
    ['Compare two lenses on the same night scene.', /framing and exposure/],
    ['Compare summer and winter tree canopies.', /ground line.*landmark/],
    ['Explain a payout timeline. Link to API docs.', /waiting interval.*time stamps/],
    ['Compare an original passage and its translation.', /sentence or paragraph/],
    ['Show a trail map with distance between checkpoints.', /stops.*distance/],
    ['Compare the measured battery duration of two devices under load.', /test conditions.*reference point/],
  ]) {
    const result = run(['--json','--no-taste','Build a homepage for PRIVATE_CLIENT. ' + brief]);
    assert.equal(result.status,0,result.stderr);
    const plan = JSON.parse(result.stdout);
    assert.equal(plan.scope,'page');
    assert.match(plan.composition,detail,brief);
    assert.doesNotMatch(plan.composition,/PRIVATE_CLIENT/i);
    directions.add(plan.composition);
  }
  assert.equal(directions.size,6);
});

test('a page read on a phone stays a page, and still work does not acquire a made-up demo', () => {
  const plan = brief => JSON.parse(run(['--json','--no-taste',brief]).stdout);
  const cases = [
    ['A web page for a tool library showing visiting hours. It has to work on a phone.', /day it applies/],
    ['A photo essay with interviews and street portraits.', /point of view/],
    ['A still illustrated guide to darning wool in three steps', /instruction beside/],
    ['A web page for a club. Show the puzzle of the week and where to participate.', /featured material/],
    ['A dashboard comparing two translations side by side', /paragraph/],
    ['Dashboard of reservoir levels compared with the flood threshold', /unequal capacities/],
    ['A dashboard showing the temporary closures of public footpaths', /reopening/]
  ];
  for (const [brief,composition] of cases) {
    const output = plan(brief + ' PRIVATE_CLIENT_86');
    assert.equal(output.scope, 'page',brief);
    assert.notEqual(output.archetype,'mobile-app');
    assert.match(output.composition,composition,brief);
    assert.ok(output.job && output.check);
    assert.doesNotMatch(JSON.stringify(output), /PRIVATE_CLIENT_86|swap, count|Show software working|The number follows|reverse movement|to the bag/i);
    assert.equal(output.moment,undefined);
  }
  const timing = 'Make a web page for a community oven. Does a bake fit before closing time? I can set the start time and duration in minutes. Works on a phone. No animations.';
  const output = run(['--no-taste',timing]).stdout;
  assert.match(output,/finish and the margin/);
  assert.match(output,/at and after the boundary/);
  assert.match(output,/shortest, longest and error results.*classic scrollbars/);
  const audio = plan('Build a portfolio website for a sound design studio. Let directors listen to clips from six films and get in touch.');
  assert.match(audio.check,/Play, pause and switch/);
  assert.equal(audio.moment,undefined);
  assert.doesNotMatch(JSON.stringify(audio),/morph|grows its picture/);
  assert.doesNotMatch(output,/mobile-app|hold, travel|moments.md|undo|counter|playbook|animated interactions/i);
  assert.equal(plan('A native phone app to split a dinner bill').archetype,'mobile-app');
});

test('no motion keeps product actions and their evidence, including in a studio build', () => {
  for (const extra of [[],['--studio']]) {
    const plan = JSON.parse(run(['--json','--no-taste',...extra,'A product page selling custom coffee. Choose weight and grind. No motion.']).stdout);
    assert.equal(plan.decision.kind,'coffee');
    assert.match(plan.check,/pack size/);
    assert.equal(plan.moment,undefined);
    assert.match(plan.steps[0],/No animation/);
    assert.doesNotMatch(JSON.stringify(plan),/travel to the bag|reverse movement midway|pause halfway|swap, count/i);
  }
});

test('an operational map can be for monitoring without granting permission to dispatch', () => {
  const plan = brief => JSON.parse(run(['--json','--no-taste',brief]).stdout);
  const view = plan('A dispatch dashboard for a bus fleet. Show live delays by route on a map and table. Selecting a route highlights its vehicles.');
  assert.match(view.check,/markers.*selection by ID/);
  assert.doesNotMatch(JSON.stringify(view),/booking|clash|Undo|drag/i);
  const snapshot = plan('Delivery dashboard. Show shipment locations on a map beside a list. Read only.');
  assert.match(snapshot.check,/closest markers/);
  assert.doesNotMatch(snapshot.check,/select|edit/i);
  const edit = plan('Fleet dispatch dashboard. Assign drivers to vehicles on the map and table.');
  assert.equal(edit.decision.kind,'allocation');
});

test('a visual study follows the named concern without adding unrelated starter parts',()=>{
 const brief='A gallery page using the attached screenshot. Fix the typography.';
 const json=JSON.parse(run(['--no-taste','--json',brief]).stdout);
 assert.equal(json.visualStudy.source,'supplied');
 assert.equal(json.visualStudy.focus,'type');
 assert.equal(json.base,undefined);
 assert.equal(json.moment,undefined);
 const text=run(['--no-taste',brief]).stdout;
 assert.ok(text.includes(json.visualStudy.compare));
 assert.ok(text.includes(json.visualStudy.verify));
 assert.match(json.visualStudy.repair,/line measure/);
 assert.ok(text.includes(json.visualStudy.repair));
 const compact=JSON.parse(run(['--no-taste','--json','--source','project','--focus','grouping','--scope','component','Sort menu']).stdout);
 assert.equal(compact.visualStudy.focus,'grouping');
 assert.equal(compact.visualStudy.source,'project');
 assert.equal(compact.scope,'component');
 assert.equal(run(['--source','unverified','Design a shop']).status,2);
});

test('a named public example and a display-only component keep their scope',()=>{
 const plan=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const named=plan('A design studio website with the quality of otherkind.design');
 assert.equal(named.visualStudy.source,'supplied');
 assert.equal(named.base,undefined);
 const label=plan('A static status label');
 assert.equal(label.scope,'component');
 assert.equal(label.visualStudy.focus,'grouping');
 assert.doesNotMatch(label.visualStudy.compare,/reversal|trigger/);
});
