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
    const {stdout} = run(['--no-taste', brief]); assert.match(stdout, new RegExp(`Read first\\n  references/mechanics/${playbook}\\.md`)); assert.match(stdout, new RegExp(`--mode ${mode} `)); assert.ok(stdout.indexOf('Read first') < stdout.indexOf('The moment'), brief);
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
    assert.match(result.check,scope==='component'?/exact visible and saved values|Switch language/:/peak drift in both scroll owners/);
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
  assert.match(product.check,/component_compare.*peak drift in both scroll owners/);
  assert.match(product.steps[1],/breakpoint/);
  assert.equal(start('--scope','component','Website with a timer widget').scope,'component');
  assert.equal(run(['--scope','guess','a widget']).status,2);
});


test('content-led public guides lead with an answer and a meaningful detail, not a purchase path', () => {
  const start = brief => JSON.parse(run(['--no-taste','--json',brief]).stdout);
  const guide = start('Create a content-led coastal tidepool access guide for a fictional field station, with tide windows, route access and a low-impact checklist');
  assert.equal(guide.decision.kind, 'guide');
  assert.equal(guide.interaction.kind, 'guide');
  assert.match(guide.decision.lead, /reader’s decision/);
  assert.match(guide.moment.change, /linked information/);
  assert.match(guide.check, /retained selection/);
  assert.match(guide.steps[0], /useful answer first/);
  const sales = start('Landing page for a paid guided hiking trip with online booking');
  assert.notEqual(sales.decision?.kind, 'guide');
});


test('single prompts scope a named-host preservation edit and tactile fader locally', () => {
  const start = brief => JSON.parse(run(['--no-taste','--json',brief]).stdout);
  const edit = start('On an existing theatre usher seat register, add an unchecked-only filter to the existing toolbar and preserve row order, shortcuts and the reading position.');
  assert.equal(edit.scope,'edit');
  assert.match(edit.check,/peak drift in both scroll owners/);
  const reserve = start('Keep the existing seed exchange inventory unchanged except add an inline reserved packet quantity editor with undo.');
  assert.equal(reserve.scope,'edit');
  const fader = start('Build a tactile kiln ramp rate control with a ceramic fader, 25 degree per hour detents from 50 to 200, a saved setpoint and reset.');
  assert.equal(fader.scope,'component');
  assert.match(fader.check,/endpoint marks/);
  assert.match(fader.check,/keeping every detent/);
  assert.doesNotMatch(start('Build a notification badge').steps.join(' '),/detent/);
  assert.equal(start('Build an inventory control dashboard with filters').scope,'page');
});


test('caption workspaces verify exact cue boundaries and delivery instead of generic queue totals', () => {
  const start = brief => JSON.parse(run(['--no-taste','--json',brief]).stdout);
  const workspace = start('Build a dense multi-route caption production workspace for intake, cue editor and delivery review with filter, edit two timecoded lines, verify local preview and undo.');
  assert.equal(workspace.scope,'project');
  assert.equal(workspace.decision.kind,'captions');
  assert.match(workspace.check,/out time before the in time/);
  assert.match(workspace.interaction.verify,/unavailable local preview/);
  assert.match(workspace.moment.change,/saved cue intact/);
  assert.notEqual(start('Create a landing page for subtitle editing software').decision?.kind,'captions');
});

test('rockers and calibration workspaces use outcome-specific checks', () => {
  const start = brief => JSON.parse(run(['--no-taste','--json',brief]).stdout);
  const rocker = start('Build a tactile letterpress ink-pressure rocker with seven exact steps, a specimen preview, save and reset.');
  assert.equal(rocker.scope,'component');
  assert.match(rocker.check,/shared edge/);
  assert.doesNotMatch(start('Create a storefront page for wooden porch rockers').steps.join(' '),/shared edge/);
  const edit = start('Keep the existing climbing-wall route card unchanged except add a compact grade stepper with undo and preserve the hold map.');
  assert.equal(edit.scope,'edit');
  assert.match(edit.check,/actual hit reach/);
  const project = start('Build a dense multi-route meteorological sensor calibration workspace for queue, calibration and export. Filter sensors, edit a measured offset, verify corrected temperature, return and undo.');
  assert.equal(project.scope,'project');
  assert.equal(project.decision.kind,'calibration');
  assert.match(project.check,/invalid increments/);
  assert.match(project.interaction.verify,/both bounds/);
  assert.match(project.moment.change,/preserves the saved probe/);
  assert.notEqual(start('Create a landing page for sensor calibration services').decision?.kind,'calibration');
});

test('overlay requests exercise current-focus input and recovery', () => {
  const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
  const drawer=start('Fix the layout shift when opening the filter drawer');
  assert.equal(drawer.scope,'edit');
  assert.match(drawer.check,/current-focus Tab and Shift\+Tab/);
  assert.match(drawer.check,/surviving record/);
  assert.match(drawer.check,/peak drift/);
});

test('two-axis pad, content-led bulletin and lending rules route to meaningful outcomes', () => {
  const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
  const pad=start('Build a tactile ceramic glaze mixing pad with two independent five-step axes for water and pigment, a sample swatch, saved batch and reset.');
  assert.equal(pad.scope,'component');
  assert.match(pad.check,/each axis independently/);
  const radio=start('Create a content-led community radio programme and local transmitter bulletin page for a fictional station, with a daily schedule, accessibility information and a time filter.');
  assert.equal(radio.decision.kind,'guide');
  const library=start('Build a dense multi-route interlibrary loan workspace for incoming requests, lending decision and dispatch review. Filter by readiness, change a due date under a lending rule, return and undo.');
  assert.equal(library.scope,'project');
  assert.equal(library.decision.kind,'lending');
  assert.match(library.check,/outside either boundary/);
  assert.match(library.interaction.verify,/dispatch date/);
  assert.notEqual(start('Create a landing page for interlibrary loan software').decision?.kind,'lending');
});

test('duplex print, a detented lever, reading and resource conflicts target their exact outcomes', () => {
  const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
  const print=start('Keep the existing tea tasting card unchanged except add a true two-sided print action, with a reverse carrying the exact brew ratios and readable orientation.');
  assert.equal(print.scope,'edit');
  assert.match(print.check,/both actual print-media sides/);
  const lever=start('Build a tactile sailing rig tension control with an eight-detent pull lever, visible deflection, exact saved tension and reset.');
  assert.equal(lever.scope,'component');
  assert.match(lever.check,/cancellation restores/);
  const reading=start('Create a content-led neighbourhood oral-history transcript page with synthetic excerpts, chapter navigation, reading options and an accessible transcript.');
  assert.equal(reading.decision.kind,'guide');
  const booking=start('Build a dense multi-route makerspace workbench booking workspace for availability, booking detail and handoff. Filter benches, edit a time interval under a conflict rule, return and undo.');
  assert.equal(booking.decision.kind,'allocation');
  assert.match(booking.check,/adjacent interval and an overlap/);
  assert.match(booking.decision.phone,/marks proportional/);
});

test('canonical unit conversion, independent stops and content-led inventory evidence stay scoped', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const weather=start('Keep the existing weather forecast card unchanged except add a compact Celsius/Fahrenheit unit toggle, preserving every forecast value, chart mark, and reading position.');
 assert.equal(weather.scope,'edit');
 assert.match(weather.check,/canonical measurements/);
 const ruler=start('Build a tactile mechanical typewriter tab-stop ruler with six independently selectable stops, a live sample line, save and reset.');
 assert.equal(ruler.scope,'component');
 assert.match(ruler.check,/each actual stop independently/);
 const guide=start('Create a content-led public bicycle parking and repair station information page for a fictional civic location, with actual station amenities, a repair checklist and location selection.');
 assert.equal(guide.decision.kind,'guide');
 const pantry=start('Build a dense multi-route community food pantry batch inventory workspace for receipts, stock review and dispatch reconciliation. Filter by expiry, reserve a quantity under an availability rule, verify totals and undo.');
 assert.equal(pantry.decision.kind,'inventory');
 assert.match(pantry.check,/invalid excess/);
});

test('copy recovery, detented selectors, and measured parcel labels demand actual outcomes', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const copy=start('Keep the existing ceramics workshop ticket confirmation unchanged except add a copy reservation-code action with visible success, recoverable clipboard failure and unchanged ticket art.');
 assert.equal(copy.scope,'edit');
 assert.match(copy.check,/only confirm success after the write resolves/);
 const stitches=start('Build a tactile sewing machine stitch-length selector with nine exact detents, a live stitched sample, save and reset.');
 assert.equal(stitches.scope,'component');
 assert.match(stitches.check,/genuine zero state/);
 const parcel=start('Build a dense multi-route parcel packing workspace for receipt queue, dimension verification and dispatch label. Filter by exceptions, edit measurements under a volumetric-weight rule, verify the exact local label and undo.');
 assert.equal(parcel.scope,'project');
 assert.match(parcel.check,/volumetric and chargeable weight/);
 assert.match(parcel.check,/exact saved label/);
 assert.match(parcel.check,/opened decision at 200% text/);
});

test('calendar files, net tare and shared capacity check exact derived results', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const file=start('Keep the existing fictional cinema matinee ticket card unchanged except add a local calendar-file export with the exact screening date, time and venue, preserving ticket art.');
 assert.equal(file.scope,'edit');
 assert.match(file.check,/daylight-saving offset/);
 const tare=start('Build a tactile mechanical kitchen scale tare control with gross and net readouts, exact 50 gram steps, saved tare and reset.');
 assert.equal(tare.scope,'component');
 assert.match(tare.check,/gross-minus-tare/);
 const circuit=start('Build a dense multi-route fictional market stall power allocation workspace for assignments, load check and handoff. Filter overloaded circuits, edit one assigned load under a capacity rule, verify totals and undo.');
 assert.equal(circuit.scope,'project');
 assert.match(circuit.check,/exact capacity, an excess/);
 assert.match(circuit.check,/same totals at handoff/);
});


test('map legends, decimal abacus, public transport guide and rights clearance stay outcome-led', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const map=start('Keep the fictional exhibition floor-plan card unchanged except add a tactile legend visibility toggle that preserves the illustrated map, selected gallery and reading position.');
 assert.equal(map.scope,'edit');
 assert.match(map.check,/visible and accessible state agrees/);
 const abacus=start('Build a tactile wooden three-column decimal abacus with exact units, tens and hundreds carries, live total, save and reset.');
 assert.equal(abacus.scope,'component');
 assert.match(abacus.check,/99→100/);
 const railway=start('Create a content-led fictional heritage railway visitor guide with the temporarily closed platform, alternative step-free route, departure windows and a preparation checklist.');
 assert.equal(railway.decision.kind,'guide');
 const rights=start('Build a dense multi-route fictional editorial image-rights clearance workspace for review queue, usage scope and publication handoff. Filter missing rights, amend permitted usage under a nonexclusive grant, verify eligibility and undo.');
 assert.equal(rights.scope,'project');
 assert.equal(rights.decision.kind,'workflow');
 assert.match(rights.check,/nonempty fully covered request/);
});


test('bilingual fragments, independent guide coordinates and terminology export focus the task', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const label=start('Keep the existing fictional textile provenance label unchanged except add a bilingual caption toggle for English and Spanish, preserving the original motif, accession number and reading position.');
 assert.equal(label.scope,'edit');
 assert.match(label.check,/its own language attribute/);
 const punch=start('Build a tactile paper punch registration control with two independent metal guide latches, a live sheet and exact two-hole preview, save and reset.');
 assert.equal(punch.scope,'component');
 assert.match(punch.check,/constant pitch/);
 const archive=start('Create a content-led fictional municipal print archive reading room guide with access hours, permitted photography, document-handling information and a visit checklist.');
 assert.equal(archive.decision.kind,'guide');
 const glossary=start('Build a dense multi-route fictional translation glossary quality workspace for term review, localized equivalents and delivery export. Filter unresolved terms, amend one Spanish equivalent under a terminology rule, verify exact saved export and undo.');
 assert.equal(glossary.decision.kind,'workflow');
 assert.match(glossary.check,/Unicode normalization/);
 assert.match(glossary.check,/actual UTF-8 export/);
});


test('magnification, one impression on release, public microscopy guide and unique accession rules', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const stamp=start('Keep the existing fictional postal stamp catalogue card unchanged except add a magnified detail disclosure with focus recovery, preserving the printed stamp artwork, catalogue number and reading position.');
 assert.equal(stamp.scope,'edit');assert.match(stamp.check,/panel overflow independently of the root/);assert.match(stamp.check,/internal text collisions/);
 const lever=start('Build a tactile mechanical date-stamp lever with press-and-hold preview, one exact impression on release, cancellation, saved impression count and reset.');
 assert.equal(lever.scope,'component');assert.match(lever.check,/blur during keyboard hold/);assert.match(lever.check,/Reserve the widest preview/);
 const guide=start('Create a content-led fictional university microscopy open-day guide with specimen session capacity, accessible benches, screen-viewing alternatives and a preparation checklist.');
 assert.equal(guide.archetype,'landing');assert.equal(guide.decision.kind,'guide');
 const accession=start('Build a dense multi-route fictional herbarium accession cataloguing workspace for intake queue, duplicate validation and printable accession tag. Filter unresolved specimens, amend one accession under a unique identifier rule, verify the exact local tag and undo.');
 assert.equal(accession.decision.kind,'workflow');assert.match(accession.check,/excluding its own record/);
});


test('character boundaries, drafting geometry, compost information and reciprocal pairing use exact outcomes', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const note=start('Keep the existing fictional independent bookshop order confirmation card unchanged except add an editable pickup note with a character limit and undo, preserving the receipt illustration, order number and reading position.');
 assert.equal(note.scope,'edit');assert.match(note.check,/emoji and composed characters/);assert.match(note.check,/pre-edit reading position/);
 const compass=start('Build a tactile hinged drafting compass with exact millimetre radius detents, a live arc and endpoint preview, saved radius and reset.');
 assert.equal(compass.scope,'component');assert.match(compass.check,/equal leg lengths/);
 const guide=start('Create a content-led fictional municipal compost drop-off guide with accepted materials, contamination information, opening hours, step-free access and a preparation checklist.');
 assert.equal(guide.decision.kind,'guide');
 const pair=start('Build a dense multi-route fictional community language exchange pairing workspace for unmatched participants, compatibility review and handoff. Filter unmatched records, select one compatible reciprocal-language pair under availability and uniqueness rules, verify the same match and undo.');
 assert.equal(pair.decision.kind,'workflow');assert.match(pair.check,/both participants unmatched/);
});


test('low-light preservation, exact retained timer and wall gaps drive targeted checks', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const theme=start('Keep the existing fictional hillside trail notice card unchanged except add a compact low-light theme switch, preserving the illustrated route, selected stop, reading position and content.');
 assert.equal(theme.scope,'edit');assert.match(theme.check,/selected mark contrast in both states/);
 const timer=start('Build a tactile mechanical hourglass timer with an exact 30-second interval, pause and resume, reset, and retained remaining time after reload.');
 assert.equal(timer.scope,'component');assert.match(timer.check,/pause at a partial second/);assert.match(timer.check,/Reserve the longest status/);
 const guide=start('Create a content-led fictional night market access guide with opening hours, stall layout, quiet entrance, step-free alternative and a preparation checklist.');
 assert.equal(guide.decision.kind,'guide');
 const wall=start('Build a dense multi-route fictional exhibition wall-hanging layout workspace for artwork list, spacing review and installation handoff. Filter unplaced works, place one work under an exact wall-length and gap rule, verify the proportional layout and undo.');
 assert.equal(wall.decision.kind,'workflow');assert.match(wall.check,/gaps between neighbors/);
});

test('fractional ingredients, caliper jaw geometry and crop ratio use exact outcomes', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const recipe=start('Keep the existing fictional community bakery recipe card unchanged except add an accessible 2/4/6 serving selector with exact fractional ingredient amounts, preserving the original illustration, recipe identity and reading position.');
 assert.equal(recipe.scope,'edit');assert.match(recipe.check,/exact fractions/);
 const caliper=start('Build a tactile mechanical two-jaw caliper with exact half-millimetre steps, a live jaw-gap preview, saved measurement and reset.');
 assert.equal(caliper.scope,'component');assert.match(caliper.check,/opposing jaw faces/);
 const guide=start('Create a content-led fictional municipal lost-property collection guide with opening hours, proof-of-ownership options, step-free access and a preparation checklist.');
 assert.equal(guide.decision.kind,'guide');
 const crop=start('Build a dense multi-route fictional illustrated landscape print-proof workspace for proof queue, crop inspection and delivery handoff. Filter aspect-ratio exceptions, adjust one crop under pixel bounds and ratio rules, verify the exact crop dimensions and positioning, then undo.');
 assert.equal(crop.scope,'project');assert.equal(crop.decision.kind,'workflow');assert.match(crop.check,/cross multiplication/);
});

test('weighted lot checks, directional lock gates, fitted sizes and two-side clearance use exact outcomes', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const lot=start('Keep the existing fictional coastal saltworks jar label unchanged except add a compact lot-code checksum verification, preserving the original illustration, lot identity and reading position.');
 assert.equal(lot.scope,'edit');assert.match(lot.check,/leading zeros/);
 const lock=start('Build a tactile mechanical combination-lock dial with three exact numbered stops, visible gate alignment, reversible turn direction, cancellation, saved unlocked state and reset.');
 assert.equal(lock.scope,'component');assert.match(lock.check,/wrong turn direction/);
 const guide=start('Create a content-led fictional community ice-rink skate fitting guide with size bands, pickup hours, seated fitting, step-free access and a preparation checklist.');
 assert.equal(guide.decision.kind,'guide');assert.match(guide.check,/each shared boundary/);
 const dispatch=start('Build a dense multi-route fictional municipal snow clearance dispatch workspace for street queue, clearance review and dispatch handoff. Filter blocked segments, assign one route under exact vehicle width and side-clearance rules, verify the same street and vehicle at handoff and undo.');
 assert.equal(dispatch.decision.kind,'workflow');assert.match(dispatch.check,/both required side clearances/);
});

test('civil date boundaries, independently hinged reach and tile reserve outcomes stay scoped', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const clock=start('Keep the existing fictional independent clockmaker service tag unchanged except add a compact accessible elapsed calendar-days disclosure, including leap-day and local-date boundaries, preserving the original clock illustration, ticket identity and reading position.');
 assert.equal(clock.scope,'edit');assert.match(clock.check,/invalid rollover date/);
 const ruler=start('Build a tactile mechanical folding ruler with independently hinged 0, 90 and 180 degree joints, live end-to-end reach, exact saved geometry, cancellation and reset.');
 assert.equal(ruler.scope,'component');assert.match(ruler.check,/second relative to the first/);
 const guide=start('Create a content-led fictional community beekeeping open-day visitor guide with session capacity, protective clothing, step-free observation, an observation-only alternative and a preparation checklist.');
 assert.equal(guide.decision.kind,'guide');assert.match(guide.check,/observation-only alternative/);
 const mosaic=start('Build a dense multi-route fictional community mosaic tile fabrication workspace for panel queue, sheet layout and assembly handoff. Filter incomplete panels, allocate one exact tile set by colour and count under a stock reserve rule, verify the same panel and inventory totals at handoff and undo.');
 assert.equal(mosaic.decision.kind,'workflow');assert.match(mosaic.check,/actual tiles by colour/);assert.match(mosaic.check,/repeated allocation/);
});

test('signed decimal tolerance, logarithmic marks, task station and engraved order checks stay scoped', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const beam=start('Keep the existing fictional architectural salvage beam tag unchanged except add a compact accessible signed length comparison with an exact half-millimetre tolerance, preserving the original beam illustration, lot identity and reading position.');
 assert.equal(beam.scope,'edit');assert.match(beam.check,/negative and positive tolerance boundaries/);
 const slide=start('Build a tactile mechanical two-factor slide-rule index with logarithmic scale marks, exact multiplication result, saved factor pair, cancellation and reset.');
 assert.equal(slide.scope,'component');assert.match(slide.check,/product’s own logarithmic position/);
 const guide=start('Create a content-led fictional municipal rain garden volunteer guide with task choices, time windows, accessible raised beds, an indoor alternative and a preparation checklist.');
 assert.equal(guide.decision.kind,'guide');assert.match(guide.check,/actual highlighted route or mark/);
 const bars=start('Build a dense multi-route fictional community bar-instrument repair desk for work queue, graduated bar arrangement and assembly handoff. Filter misplaced sets, reorder one set by exact pitch and engraved bar ID, verify visible physical order and the same set at handoff and undo.');
 assert.equal(bars.decision.kind,'workflow');assert.match(bars.check,/actual visual slot order/);
});

test('inspection disclosure, iris geometry, station marks and assembly prerequisites stay scoped', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing fictional stained-glass conservation label unchanged except add a compact accessible reversible inspection note disclosure, preserving the original coloured panel illustration, accession and reading position.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/unchanged artwork and accession/);
 const iris=start('Build a tactile mechanical adjustable iris aperture with exact full-stop values and a visible polygon opening, saved aperture, cancellation and reset.');
 assert.equal(iris.scope,'component');assert.match(iris.check,/radius inversely from the f-number/);
 const page=start('Create a content-led fictional community shoreline cleanup visitor guide with accepted items, collection windows, accessible sorting station, indoor alternative and preparation checklist.');
 assert.equal(page.decision.kind,'guide');assert.match(page.check,/highlighted map mark/);
 const project=start('Build a dense multi-route fictional community puppet workshop for kit queue, assembly dependencies and handoff. Filter blocked kits, complete one exact dependency sequence under required parts, verify the same kit and dependency status at handoff and undo.');
 assert.equal(project.decision.kind,'workflow');assert.match(project.check,/prerequisites or required parts/);
});

test('canonical display units, two-pan masses, sensory seating and numeric dot patterns stay scoped', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing fictional mountain snowfall observation card unchanged except add a compact accessible centimetre/inch display switch which preserves the canonical millimetre reading, original snow-stake illustration, station identity and reading position.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/canonical millimetre measurement/);
 const balance=start('Build a tactile mechanical two-pan balance with four independently selectable calibrated masses, exact difference, visible beam tilt, saved mass placement, cancellation and reset.');
 assert.equal(balance.scope,'component');assert.match(balance.check,/actual visible masses/);
 const guide=start('Create a content-led fictional public planetarium visitor guide with showtimes, dark-room transition, sensory-friendly show, step-free seating and a preparation checklist.');
 assert.equal(guide.decision.kind,'guide');assert.match(guide.check,/actual aisle-light indication/);
 const signs=start('Build a dense multi-route fictional municipal tactile-sign fabrication workspace for room-number plate queue, dot-pattern review and fabrication handoff. Filter invalid plates, correct one numeric Braille code using an explicit digit legend, verify exact embossed dot identities and the same room plate at handoff and undo.');
 assert.equal(signs.decision.kind,'workflow');assert.match(signs.check,/all six actual slots in each physical two-column cell/);
});

test('clipboard recovery, interlocked levers, table availability and DMX ranges stay scoped', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing fictional municipal water meter service tag unchanged except add a compact accessible copy-to-clipboard action for the exact meter serial with confirmation and fallback, preserving the original illustrated meter, serial identity and reading position.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/older completion must not overwrite the latest confirmation/);
 const lever=start('Build a tactile mechanical signal-box lever pair with three exact detents per lever, a visible linkage, interlocking incompatible positions, saved lever pair, cancellation and reset.');
 assert.equal(lever.scope,'component');assert.match(lever.check,/actual linkage and gate clearance/);
 const page=start('Create a content-led fictional municipal public chess garden visitor guide with table availability, beginner session times, step-free seating, quiet practice tables and a preparation checklist.');
 assert.equal(page.decision.kind,'guide');assert.match(page.check,/individual table identities and availability/);
 const patch=start('Build a dense multi-route fictional community theatre lighting patch workspace for fixture queue, DMX address review and crew handoff. Filter unpatched fixtures, assign one exact contiguous address range under universe bounds and overlap rules, verify the same fixture and occupied channels at handoff and undo.');
 assert.equal(patch.decision.kind,'workflow');assert.match(patch.check,/legible proportional address window/);
});

test('minor-unit deposits, pulley geometry, enclosure routes and print registration stay scoped', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing fictional independent shoe repair claim ticket unchanged except add a compact accessible editable deposit and balance breakdown with exact minor-unit currency and Undo, preserving the original stitched sole illustration, ticket identity and reading position.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/integer minor units/);
 const pulley=start('Build a tactile mechanical pulley demonstrator with selectable one-, two- and four-strand reeving, exact ideal pull force, live rope path, saved configuration, cancellation and reset.');
 assert.equal(pulley.scope,'component');assert.match(pulley.check,/wheel centers and tangent connections/);
 const guide=start('Create a content-led fictional municipal public dog garden orientation guide with opening windows, separate quiet enclosure, step-free entries, water stations and a preparation checklist.');
 assert.equal(guide.decision.kind,'guide');assert.match(guide.check,/graphical contrast against the path and backing/);
 const project=start('Build a dense multi-route fictional community screenprinting registration workspace for edition queue, layer alignment and print handoff. Filter misregistered layers, adjust one exact signed X/Y registration offset under an alignment tolerance, verify matching visible registration marks and the same edition at handoff and undo.');
 assert.equal(project.decision.kind,'workflow');assert.match(project.check,/both distant corners and an enlarged registration detail/);
});

test('ambiguous clock changes, conserved fluid, glyph annotations and finite-accessory allocation stay scoped', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing fictional independent observatory transmission notice unchanged except add a compact accessible UTC/local time switch for an autumn clock-change interval, preserving the exact elapsed duration, original orbit illustration, notice identity and reading position.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/time-zone offset or abbreviation for each endpoint/);
 const piston=start('Build a tactile educational hydraulic piston demonstrator with three exact displacement detents, a visible paired piston and conserved fluid volume, saved setup, cancellation and reset.');
 assert.equal(piston.scope,'component');assert.match(piston.check,/actual widths, piston positions and filled fluid geometry/);
 const guide=start('Create a content-led editorial letterform field guide for an imaginary independent type workshop, with original explanatory text, annotated baseline and x-height specimens, a reading size control and a local-font fallback.');
 assert.equal(guide.decision.kind,'guide');assert.match(guide.check,/actual rendered glyph metrics/);
 const project=start('Build a dense multi-route fictional community equipment library workspace for kit checkout queue, accessory compatibility review and lending handoff. Filter incomplete kits, assign one exact compatible cable from finite inventory, verify the same kit and accessory identity at handoff and undo.');
 assert.equal(project.decision.kind,'workflow');assert.match(project.check,/exact cable identity and stock owner/);
});

test('coordinate carry, ratchet seam travel, gathering support and exact seed counts stay scoped', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing fictional geology sample label unchanged except add a compact accessible decimal-degree and degrees-minutes-seconds coordinate display switch with exact hemisphere identity and explicit rounding, preserving the original rock cross-section illustration, sample identifier and reading position.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/normalize a 60-second or 60-minute carry/);
 const ratchet=start('Build a tactile mechanical ratchet index with twelve exact thirty-degree detents, a visible pawl and tooth engagement, a direction selector, cancellation, saved position and reset.');
 assert.equal(ratchet.scope,'component');assert.match(ratchet.check,/actual clockwise and counterclockwise seam travel/);
 const guide=start('Create a content-led fictional paper conservation studio guide explaining how to inspect a folded pamphlet, with original annotated gathering diagrams, a step selector, safe handling information and local-font fallback.');
 assert.equal(guide.decision.kind,'guide');assert.match(guide.check,/support geometry under both sides/);
 const project=start('Build a dense multi-route fictional community seed bank viability-testing workspace for sample queue, germination count review and storage handoff. Filter insufficient tests, enter one exact germinated count against a fixed denominator and threshold, verify the same sample and visible seed-cell identities at handoff and undo.');
 assert.equal(project.decision.kind,'workflow');assert.match(project.check,/visible ordered tally, each germinated cell identity/);
});

test('bidirectional caption preservation, proportional rack travel, wing geometry and four-edge allowance stay scoped', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing fictional maritime instrument catalogue card unchanged except add a compact accessible English and Arabic caption switch with correct bidirectional text and intact accession, preserving the original compass illustration, catalogue identity and reading position.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/Isolate the unchanged Latin accession/);
 const rack=start('Build a tactile mechanical rack-and-pinion linear carriage with seven exact tooth-pitch detents, visible gear engagement and proportional carriage travel, saved position, cancellation and reset.');
 assert.equal(rack.scope,'component');assert.match(rack.check,/same tooth pitch/);
 const page=start('Create a content-led fictional natural history wing-shape field guide with three original teaching silhouettes, exact diagram span, area and aspect ratio, a comparison selector and local-font fallback.');
 assert.equal(page.decision.kind,'guide');assert.match(page.check,/actual selected silhouette/);
 const project=start('Build a dense multi-route fictional community sewing pattern cutting workspace for pattern queue, seam allowance review and cut handoff. Filter insufficient allowances, set one exact uniform seam allowance under a minimum rule, verify actual cut bounds and the same pattern piece at handoff and undo.');
 assert.equal(project.decision.kind,'workflow');assert.match(project.check,/rendered gap independently on all four sides/);
});

test('humidity precision, mechanical tally carry, halftone geometry and dilution stay scoped', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start("Keep the existing fictional archive climate observation card unchanged except add a compact accessible editable upper humidity alert threshold with exact tenths, current reading and Undo, preserving the original hygrometer illustration, observation identity and reading position.");
 assert.equal(edit.scope,'edit');assert.match(edit.check,/canonical integer tenths/);
 const tally=start("Build a tactile mechanical four-wheel tally counter with exact decimal carry, borrow and wrap at 0099/0100 and 9999/0000, press-and-hold cancellation, saved four-digit count and reset.");
 assert.equal(tally.scope,'component');assert.match(tally.check,/one-row directional travel/);
 const page=start("Create a content-led fictional print workshop halftone field guide with three original dot-screen plates, exact rows, columns and pitch, a comparison selector and local-font fallback.");
 assert.equal(page.decision.kind,'guide');assert.match(page.check,/actual mark count/);
 const project=start("Build a dense multi-route fictional community water-quality teaching lab workspace for sample queue, dilution review and report handoff. Filter invalid dilution records, edit one exact sample volume under a fixed total and allowed range, verify the corresponding diluent, exact rational factor and proportional fill marks, then retain the same sample at handoff and undo.");
 assert.equal(project.decision.kind,'workflow');assert.match(project.check,/actual contiguous proportional fill/);
});

test('reversible pickup, independent latch ownership, form fields and ingredient unions stay scoped', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start("Keep the existing fictional botanical illustration archive loan card unchanged except add a compact accessible pickup-location change in a reversible popover, preserving the original specimen illustration, loan identifier and reading position until confirmed.");
 assert.equal(edit.scope,'edit');assert.match(edit.check,/saved location, draft choice/);
 const latch=start("Build a tactile mechanical two-tab safety latch with two independent spring-loaded release tabs, simultaneous press required, an accessible sequential keyboard equivalent, native cancellation, saved latch state and reset.");
 assert.equal(latch.scope,'component');assert.match(latch.check,/overlapping presses on distinct tabs/);
 const page=start("Create a content-led fictional community repair workshop application guide with three original annotated form fragment diagrams, an application-step selector, practical preparation information and a local-font fallback.");
 assert.equal(page.decision.kind,'guide');assert.match(page.check,/rendered highlight bounds and annotation endpoint/);
 const project=start("Build a dense multi-route fictional community meal preparation teaching workspace for meal queue, ingredient substitution review and handoff. Filter blocked meals, choose one exact substitute under a declared allergen matrix, verify the actual ingredient and allergen identities and the same meal at handoff and undo.");
 assert.equal(project.decision.kind,'workflow');assert.match(project.check,/union of declared allergens/);
});

test('roll identity, Geneva dwell, true drainage scale and exact included angles stay scoped', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start("Keep the existing fictional independent photography contact-sheet viewer unchanged except add a compact accessible film-frame bookmark with exact roll and frame identity and Undo, preserving the original photographs, selected frame and independent scrolling position.");
 assert.equal(edit.scope,'edit');assert.match(edit.check,/exact roll-and-frame pair/);
 const geneva=start("Build a tactile mechanical Geneva indexing drive with four exact quarter-turn indexed outputs, visible dwell and drive phases, an engaged drive pin, saved index, interruption, cancellation and reset.");
 assert.equal(geneva.scope,'component');assert.match(geneva.check,/actual crank pin during its engagement arc/);
 const page=start("Create a content-led fictional architecture exhibition guide explaining three roof drainage details with original annotated section diagrams, exact rise and run and slope percentages, a comparison selector and local-font fallback.");
 assert.equal(page.decision.kind,'guide');assert.match(page.check,/rendered slope and its rise\/run dimension endpoints/);
 const project=start("Build a dense multi-route fictional community tool sharpening teaching workspace for blade queue, two-side bevel review and release handoff. Filter mismatched bevels, edit one exact side angle under a required included-angle rule, verify actual edge directions and the same blade at handoff and undo.");
 assert.equal(project.decision.kind,'workflow');assert.match(project.check,/equality to the required included angle/);
});

test('new transactional, mechanical, diagram and rule handoff tasks receive reusable scoped checks', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start("Keep the existing fictional coastal ferry lost-property collection confirmation unchanged except add a compact accessible collection-time change with an unconfirmed draft, Confirm, Cancel and Undo, preserving the original receipt illustration, claim identity and reading position.");
 assert.equal(edit.scope,'edit');assert.match(edit.check,/unconfirmed draft, current committed value/);
 const cam=start("Build a tactile mechanical eccentric cam follower with five exact thirty-degree detents, visible follower lift and contact, saved angle, cancellation and reset.");
 assert.equal(cam.scope,'component');assert.match(cam.check,/one current painted value/);
 const lesson=start("Create a content-led fictional science centre prism lesson with three original annotated ray diagrams, exact incident and refracted angles, a comparison selector and local-font fallback.");
 assert.equal(lesson.decision.kind,'guide');assert.match(lesson.check,/actual mark positions, angles or scale/);
 const project=start("Build a dense multi-route fictional community ceramics kiln workspace for load queue, firing eligibility review and handoff. Filter blocked loads, select one exact firing schedule under required temperature and available capacity rule with delayed local availability, verify the same load and schedule at handoff and undo.");
 assert.equal(project.decision.kind,'workflow');assert.match(project.check,/availability checks out of order/);
 const marketing=start('Build a tactile mechanical-themed landing page for a cam manufacturer with pricing and contact.');
 assert.equal(marketing.scope,'page');
 const simulator=start('Build a tactile mechanical simulator for a science centre with a dashboard and settings.');
 assert.notEqual(simulator.scope,'component');
 const queue=start('Build a dense multi-route fictional community kiln workspace for load queue and handoff with filters and status notes.');
 assert.equal(queue.decision.kind,'queue');
 const campaign=start('Create a content-led fictional science exhibit landing page with an annotated ray diagram and signup.');
 assert.notEqual(campaign.decision?.kind,'guide');
});

test('selected references, paired handles, ordered pathways and shared drafts receive scoped checks', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing fictional oral-history transcript reader unchanged except add a compact accessible copy-reference action for a selected passage, preserving exact source line identities, the original transcript typography, selected passage and independent reading scroll position.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/pending write and its feedback to the selected identity/);
 const component=start('Build a tactile two-handle rehearsal tempo interval selector with exact integer BPM endpoints from 40–180, minimum 10 BPM separation, visible proportional positions, independent keyboard and touch ownership, cancellation, saved interval and reset.');
 assert.equal(component.scope,'component');assert.match(component.check,/minimum allowed separation/);assert.match(component.check,/actual hit reach of each handle/);
 const page=start('Create a content-led fictional civic records guide explaining three document-request pathways with practical eligibility, fees, opening windows, a comparison selector and local-font fallback.');
 assert.equal(page.decision.kind,'guide');assert.match(page.check,/complete ordered steps and linked facts/);
 const project=start('Build a dense multi-route fictional neighborhood repair cafe parts-bin workspace for repair queue, reserved parts review and pickup handoff. Filter shortages, allocate exact quantities from shared inventory with independent draft records, verify available and reserved counts and the same repair identity at handoff and undo.');
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'inventory');assert.match(project.check,/live available stock plus that record’s existing reservation/);
 const slider=start('Build a tactile volume slider with exact steps and reset.');
 assert.doesNotMatch(slider.check,/minimum allowed separation/);
 const compare=start('Create an editorial pricing page showing two service packages and a comparison selector.');
 assert.doesNotMatch(compare.check,/complete ordered steps/);
 const stock=start('Build a stock dashboard with incoming quantities and shipment dates.');
 assert.doesNotMatch(stock.check,/Undo made impossible/);
});

test('record-owned toggle, full turns, comparable material and ordered timecode review stay scoped', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing fictional mountain shelter packing checklist and its original route sketch unchanged except add a compact keyboard- and touch-accessible packed toggle for the selected equipment row, retaining each exact item identity, independent reading position and saved state with Undo.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/Select a different row before Undo/);
 const component=start('Build a tactile mechanical micrometer teaching component with coarse half-millimetre turns and fine hundredth-millimetre steps, a visible sleeve and thimble with signed motion at the carry seam, exact 0–5.00 mm reading, interruption, cancellation, saved value and reset.');
 assert.equal(component.scope,'component');assert.match(component.check,/one exact unwrapped value/);assert.match(component.check,/signed full-turn travel/);
 const page=start('Create a content-led editorial guide for a fictional textile museum explaining plain weave, twill and satin with three original comparable woven specimens, exact over-under sequences, useful labels, a comparison selector and local-font fallback.');
 assert.equal(page.decision.kind,'guide');assert.match(page.check,/every actual visible crossing/);
 const project=start('Build a dense multi-route fictional community radio archive desk for episode queue, ordered segment review and publication handoff. Reorder one segment by keyboard or touch under a fixed programme duration, verify exact segment identities and derived contiguous start and end timecodes, then retain the same episode at handoff and undo.');
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/Recompute every contiguous start and end/);
 const radio=start('Design a radio podcast player and playlist queue with reorderable tracks and timecodes.');
 assert.notEqual(radio.decision?.kind,'workflow');
 const editorial=start('Create a content-led editorial magazine landing page with fabric specimens, a comparison selector and signup.');
 assert.notEqual(editorial.decision?.kind,'guide');
 const toggle=start('Build a compact accessible theme toggle with a saved state and Undo.');
 assert.doesNotMatch(toggle.check,/Select a different row before Undo/);
});

test('selected confirmation, conserved fluid geometry, annotated guide and independent threshold review stay scoped', () => {
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing fictional museum exhibition caption register unchanged except add a compact action to mark the selected caption ready for proofreading, with exact caption identity, an accessible confirmation and undo, original gallery artwork and editorial typography, and independent list scroll retained.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/select another record before Undo/);
 const component=start('Build a tactile educational buoyancy float demonstrator with five exact mass detents, visible waterline and submerged fraction, conserved displaced volume in a rectangular tank, saved mass, cancellation and reset.');
 assert.equal(component.scope,'component');assert.match(component.check,/conserved physical relation/);
 const page=start('Create a content-led fictional botanical museum seed-dispersal field guide comparing wind, water and animal transport, with three original annotated diagrams showing useful structures, an accessible comparison selector and local-font fallback.');
 assert.equal(page.scope,'page');assert.equal(page.decision.kind,'guide');assert.match(page.check,/actual annotation bounds/);
 const project=start('Build a dense multi-route fictional community bicycle fleet inspection workspace for inspection queue, wear measurement review and release handoff. Filter incomplete or held bikes, enter exact pad thickness and chain elongation under declared independent thresholds, verify correct eligibility and same bike at handoff, then undo.');
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/blank or invalid measurement from a genuine zero/);
 assert.equal(start('Build a tactile educational fluid simulator website with an animated waterline.').scope,'page');
 assert.equal(start('Build a field selector for a dashboard.').scope,'component');
 assert.doesNotMatch(start('Build a settings page with a threshold for notifications.').check,/genuine zero/);
});

test('preserved measurement overlays, oscillation phase, event diagrams and page coverage stay scoped',()=>{
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing fictional shell morphology catalogue unchanged except add a compact accessible measurement-line overlay for the selected specimen, with exact tip-to-base length, original shell illustration and type, selected specimen and independent list scroll preserved.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/visible line endpoints/);
 const component=start('Build a tactile educational pendulum length demonstrator with five exact length detents, visible pivot and bob, conserved length during oscillation, exact small-angle model period, saved length, interruption, pause, cancellation and reset.');
 assert.equal(component.scope,'component');assert.match(component.check,/integrate the current phase before retargeting/);
 const page=start('Create a content-led fictional geology museum field guide comparing conformable bedding, angular unconformity and a fault contact, with three original annotated cross-sections, exact sequence of geological events, a comparison selector and local-font fallback.');
 assert.equal(page.scope,'page');assert.equal(page.decision.kind,'guide');assert.match(page.check,/full ordered sequence of events/);
 const project=start('Build a dense multi-route fictional community library digitization desk for scan queue, page coverage review and accessible handoff. Filter missing or duplicate pages, replace one invalid page assignment within a fixed original page range, verify exact unique contiguous page coverage and the same volume at handoff, then undo.');
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/missing, duplicate and invalid assignments/);
 assert.doesNotMatch(start('Build a timeline showing period and length for a marketing campaign.').check,/pivot-to-bob/);
 assert.doesNotMatch(start('Build a multi-route insurance coverage dashboard showing missing policies.').check,/scan identity/);
});

test('ink isolation, gear engagement, track geometry and graph reachability stay scoped',()=>{
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing fictional independent risograph poster proof card unchanged except add a compact accessible ink-layer isolation preview for two exact ink identities, preserving the original composed artwork, registration, selected proof and reading position, with exact restored color on return and reload.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/original composite, each isolated layer/);
 const component=start('Build a tactile mechanical two-gear teaching component with interchangeable driven gears of 12, 24 and 36 teeth, exact opposite signed rotation and tooth engagement under a fixed 12-tooth driver, visible pitch circles, saved configuration, interruption, cancellation and reset.');
 assert.equal(component.scope,'component');assert.match(component.check,/exact tooth-count ratio/);
 const page=start('Create a content-led fictional wetland nature centre animal-track field guide with three original teaching print diagrams, exact visible toe count, stride distance and direction of travel, useful annotated comparison, an accessible selector and local-font fallback.');
 assert.equal(page.scope,'page');assert.equal(page.decision.kind,'guide');assert.match(page.check,/actual visible toe marks/);
 const project=start('Build a dense multi-route fictional community allotment irrigation maintenance desk for zone queue, valve connectivity review and water-access handoff. Toggle one exact isolation valve under a protected-bed connectivity rule, verify the actual downstream connected beds and same zone at handoff, then undo.');
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/independent of edge order/);
 assert.doesNotMatch(start('Create a gear-themed marketing landing page with a product comparison.').check,/tooth-count ratio/);
 assert.doesNotMatch(start('Build a walking guide with stride information and access details.').check,/actual visible toe marks/);
 assert.doesNotMatch(start('Build a dashboard queue of protected records.').check,/graph reachability/);
});

test('record uncertainty disclosure, proportional divider, contour guide and mass reconciliation stay scoped',()=>{
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Preserve the existing fictional museum accession measurement card and its scrollable specimen register. Add a quiet reversible comparison of the previous and current measured length with exact uncertainty intervals, preserving artwork, selected accession, reading position and focus across the new disclosure and reload.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/previous and current uncertainty bounds/);assert.match(edit.check,/content shrink may clamp the scroll/);
 const component=start('Build a tactile proportional divider teaching component with two opposing pairs of marked points, four exact ratio detents, a fixed input opening, an exact scaled output opening, actual endpoint geometry, saved ratio, interruption, cancellation and reset.');
 assert.equal(component.scope,'component');assert.match(component.check,/straight arms of conserved length/);
 const page=start('Create a content-led fictional hill observatory field guide to reading contour intervals, with three original contour maps of the same hill, exact labelled elevation and interval, a useful steepness comparison, accessible choice and local font fallback.');
 assert.equal(page.scope,'page');assert.equal(page.decision.kind,'guide');assert.match(page.check,/actual visible contour identity and elevation step/);
 const project=start('Build a dense multi-route fictional community reuse sorting desk with batch intake, mass reconciliation and transfer handoff. Reassign one exact weighed material parcel among streams subject to the mandatory contamination rule, verify integer gram mass conservation and the same batch at handoff, then undo.');
 assert.equal(project.scope,'project');assert.equal(project.archetype,'dashboard');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/canonical integer grams/);
 assert.doesNotMatch(start('Build an editorial guide to contour map photography and image selection.').check,/actual visible contour identity/);
 assert.doesNotMatch(start('Build a dashboard of body mass readings and monthly trends.').check,/canonical integer grams/);
 assert.equal(start('Build a website for a multi-route operations desk with a review and handoff guide.').scope,'project');
 assert.notEqual(start('Build a website for a multi-route operations desk with a review and handoff guide.').archetype,'dashboard');
});

test('actual glyph shaping, polarizer transmission, eclipse occlusion and irregular exposure stay scoped',()=>{
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing fictional independent type foundry specimen register and its original typographic composition unchanged except add a quiet reversible kerning comparison for the selected glyph pair, showing exact measured pair spacing with kerning on and off, preserving original typeface, selected specimen, independent reading position and reload.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/actual shaped glyph-pair range/);assert.match(edit.check,/explicit OpenType kern feature/);assert.match(edit.check,/real reading travel during loading supersedes/i);assert.match(edit.check,/fit fallback glyphs only when their actual range exceeds the stage/);
 const component=start('Build a tactile optical polarizer teaching component with five exact angle detents from 0 to 90 degrees, visible transmission axis and calibrated light patch, exact model intensity from the cosine-squared relation, saved angle, interruption, cancellation and reset.');
 assert.equal(component.scope,'component');assert.match(component.check,/same current painted angle/);
 const page=start('Create a content-led fictional astronomy museum eclipse field guide comparing total, annular and partial eclipses with three original diagrams of a solar disc and lunar occlusion, exact visible portion and aligned observation geometry, a comparison selector and local-font fallback.');
 assert.equal(page.scope,'page');assert.equal(page.decision.kind,'guide');assert.match(page.check,/actual projected circle intersection/);assert.match(page.check,/longest heading in the actual fallback face/);
 const project=start('Build a dense multi-route fictional community cold-storage receiving desk for crate intake, cumulative temperature exposure review and release handoff. Correct one exact timestamped reading under a declared cumulative exposure rule, verify total minutes above the threshold from irregular adjacent intervals including missing or conflicting timestamps, retain the same crate at handoff, then undo.');
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/exact elapsed minutes across each valid adjacent interval/);
 assert.doesNotMatch(start('Build a type foundry launch page with a kerning specimen.').check,/actual shaped glyph-pair range/);
 assert.doesNotMatch(start('Create an eclipse photography portfolio with an annular eclipse selection.').check,/actual projected circle intersection/);
 assert.doesNotMatch(start('Build a cold-storage dashboard with daily temperature trends.').check,/exact elapsed minutes/);
});


test('exact conversion, spirit-level geometry, rope crossings and resistance reconciliation stay scoped',()=>{
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing bakery register unchanged except add a gram-to-ounce display with canonical integer grams and exact conversion constant.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/rounding only the final display/);assert.match(edit.check,/both scroll positions/);assert.match(edit.check,/same toggle footprint/);
 const component=start('Build a tactile spirit-level teaching component with five signed inclination detents and an exact bubble displacement model.');
 assert.equal(component.scope,'component');assert.match(component.check,/tangent orientation/);assert.match(component.check,/intermediate reversal frame/);
 const page=start('Create a content-led maritime museum knot field guide comparing rope-path diagrams with crossing annotations and a selector.');
 assert.equal(page.scope,'page');assert.match(page.check,/same centreline at a real crossing/);assert.match(page.check,/svgPathProximity/);
 const project=start('Build a dense multi-route fictional community electronics teaching desk for circuit-board intake, resistance reconciliation and release handoff. Choose one exact resistor value under a declared series-parallel equivalent resistance rule and current limit, handle an open branch and invalid inputs, verify exact rational equivalent resistance and same board at handoff, then undo.');
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/exact fractions/);assert.match(project.check,/board-owned prior Undo/);
 assert.doesNotMatch(start('Create a bakery homepage with a recipe conversion table.').check,/canonical integer grams untouched/);
 assert.doesNotMatch(start('Create a maritime museum website with photographs of ropes.').check,/ghost rope strokes/);
 assert.doesNotMatch(start('Build an electronics dashboard with current trends.').check,/exact fractions/);
});


test('overnight clocks, cam contact, geological boundaries and booking intervals stay scoped',()=>{
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start("Keep the existing fictional night railway departure register and its original route illustration unchanged except add a quiet reversible 12-hour/24-hour time format for the selected service, preserving the exact absolute minute, midnight/noon and next-day identity, both reading positions and reload.");
 const component=start("Build a tactile eccentric cam teaching component with five exact signed angular detents from −90 to +90 degrees, a visible driven roller on a vertical guide, constant cam and roller radii, an exact declared contact model, a saved angle, reversal, native cancellation and reset.");
 const page=start("Create a content-led fictional river geology museum stratigraphy field guide comparing horizontal deposition, an angular unconformity and a displaced fault in three original cross-section diagrams, with meaningful layer identities, actual shared boundary geometry, ordered geological interpretation, an accessible selector and local-font fallback.");
 const project=start("Build a dense multi-route fictional community theatre costume inventory desk for garment intake, booking interval review and handoff. Change one exact booking window under a declared half-open interval collision rule, allow adjacent non-overlapping bookings, reject invalid input and overlapping exclusive use, retain the same garment and exact booking at handoff, then undo.");
 assert.equal(edit.scope,'edit');assert.match(edit.check,/midnight is 12 AM, noon is 12 PM/);assert.match(edit.check,/both scroll owners/);assert.match(edit.check,/latest visible focused and selected-row anchors/);
 assert.equal(component.scope,'component');assert.match(component.check,/sum of both radii/);assert.match(component.check,/svgCircleClearance/);assert.match(component.check,/intermediate reversal frame/);
 assert.equal(page.scope,'page');assert.equal(page.decision.kind,'guide');assert.match(page.check,/actual sampled layer coverage/);
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/strict overlap on both endpoints/);assert.match(project.check,/independent draft/);assert.match(project.check,/exact shared interval/);assert.match(project.check,/visible close action/);
 assert.doesNotMatch(start('Create a railway holiday guide with a night train photo.').check,/absolute service minutes/);
 assert.doesNotMatch(start('Design a geology museum homepage with sediment photos.').check,/actual sampled layer coverage/);
 assert.doesNotMatch(start('Build a costume booking landing page.').check,/strict overlap/);
});


test('accented cultivar identity, scissor links, actual leaf veins and signature imposition stay scoped',()=>{
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start("Keep the existing fictional seed-library accession register and its original seed packet illustration unchanged except add a quiet reversible common-name/scientific-name display for the selected specimen, preserving exact cultivar and accented name identity, original list order and reading positions through reload.");
 const component=start("Build a tactile scissor-lift teaching component with five exact platform-height detents from 30 to 110 drawing units, two visible crossed links of constant 130-unit length, an exact hinge and platform-contact model, saved height, interruption, native cancellation and reset.");
 const page=start("Create a content-led fictional botanical museum leaf venation field guide comparing pinnate, palmate and parallel venation in three original leaf diagrams, with meaningful vein branching and tip identities, actual vein containment and an accessible selector with local-font fallback.");
 const project=start("Build a dense multi-route fictional community bookbinding imposition desk for signature intake, folio reconciliation and two-sided print handoff. Choose an exact 8, 12 or 16-page signature under a declared complementary page-pair rule, verify every unique folio on front and back in their intended reading orientation, retain the same job and print state at handoff and reload, then undo.");
 assert.equal(edit.scope,'edit');assert.match(edit.check,/including accents and punctuation/);assert.match(edit.check,/out-of-flow measurement/);assert.match(edit.check,/latest focused\/row anchors/);
 assert.equal(component.scope,'component');assert.match(component.check,/actual directed link endpoints and lengths/);assert.match(component.check,/hinge midpoint/);
 assert.equal(page.scope,'page');assert.equal(page.decision.kind,'guide');assert.match(page.check,/actual vein centreline inside its rendered blade/);assert.match(page.check,/svgPathWithinFill/);
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/print reverse for upright glyphs/);assert.match(project.check,/printed page count/);
 assert.doesNotMatch(start('Create a seed exchange homepage with botanical names.').check,/shared common or scientific name/);
 assert.doesNotMatch(start('Create a botanical photography portfolio with leaf textures.').check,/actual vein centreline/);
 assert.doesNotMatch(start('Build a bookbinding studio webpage with print photos.').check,/complementary pair/);
});


test('anchored film zoom, symmetric governor links, actual reed openings and exact custody seals stay scoped',()=>{
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start("Keep the existing fictional microfilm inspection reader and its original synthetic frame artwork unchanged except add a quiet reversible 1×/2× magnification for the selected inspection mark, preserving its actual viewport anchor, frame identity, independent film and index reading positions and reload.");
 const component=start("Build a tactile centrifugal governor teaching component with five exact angular detents from 15 to 75 degrees, symmetric flyweight centres and four constant-length links, an exact declared sleeve-displacement model, saved angle, interruption, native cancellation and reset.");
 const page=start("Create a content-led fictional instrument museum reed-structure field guide comparing single reed, double reed and free reed with three original silent cross-section diagrams, meaningful airflow direction, exact declared opening clearance and aligned marks, an accessible selector and local-font fallback.");
 const project=start("Build a dense multi-route fictional community watershed sample custody desk for accession intake, seal reconciliation and handoff. Choose one exact seven-digit seal under a declared alternating-weight check digit rule, preserve leading zeros, reject a bad check digit or duplicate exclusive seal, verify the actual rendered digits and same sample handoff, reload and Undo.");
 assert.equal(edit.scope,'edit');assert.match(edit.check,/same visible viewport point/);assert.match(edit.check,/actually reachable scroll limit/);assert.match(edit.check,/root and index scroll owners/);
 assert.equal(component.scope,'component');assert.match(component.check,/all four actual directed link lengths/);assert.match(component.check,/intermediate reversal frame/);
 assert.equal(page.scope,'page');assert.equal(page.decision.kind,'guide');assert.match(page.check,/actual two selected surfaces/);assert.match(page.check,/airflow centreline through the open region/);
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/exact seven-character digit string/);assert.match(project.check,/one-leading-zero checksum/);assert.match(project.check,/local svgTextStrip/);
 assert.doesNotMatch(start('Create a microfilm photography portfolio.').check,/same visible viewport point/);
 assert.doesNotMatch(start('Create a silent instrument museum landing page.').check,/actual two selected surfaces/);
 assert.doesNotMatch(start('Build a watershed dashboard with water levels.').check,/exact seven-character digit string/);
});


test('ceramic notation, pantograph linkage, cloud altitude and combined spoke stock stay scoped',()=>{
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing fictional ceramic fragment archive and its original illustrated sherds unchanged except add a quiet reversible catalog/field notation switch for the selected rim profile, preserving exact fragment and excavation context identity, original sequence, independently scrolling index and detail reading positions through reload.');
 const component=start('Build a tactile planar pantograph teaching component with five exact horizontal tracer detents from 20 to 100 drawing units, a fixed scale factor of two, four constant-length parallelogram links and a physically aligned output pen, with saved position, interruption, native cancellation and reset.');
 const page=start('Create a content-led fictional meteorological museum cloud classification field guide comparing low stratus, mid-level altocumulus and high cirrus with original cloud silhouettes, a common altitude scale, exact declared base and top bands and meaningful aligned identification marks, an accessible selector and local-font fallback.');
 const project=start('Build a dense multi-route fictional community bicycle wheel workshop for job intake, spoke inventory reconciliation and build handoff. Choose exact left and right spoke counts and lengths for a 32-hole wheel, check combined stock when both sides use the same length, verify the actual alternating rim marks and physical count, retain the same wheel and committed stock decision through handoff and reload, then undo.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/independent identifiers/);assert.match(edit.check,/saved font\/layout is ready/);
 assert.equal(component.scope,'component');assert.match(component.check,/four actual directed link lengths/);assert.match(component.check,/exact output ratio/);
 assert.equal(page.scope,'page');assert.equal(page.decision.kind,'guide');assert.match(page.check,/actual transformed outline extents/);
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/aggregate both sides by identical stock length/);assert.match(project.check,/angular order/);assert.match(project.check,/local svgCircleRing/);
 assert.doesNotMatch(start('Create a ceramic archive homepage.').check,/independent identifiers/);
 assert.doesNotMatch(start('Create a cloud photography gallery.').check,/actual transformed outline extents/);
 assert.doesNotMatch(start('Build a bicycle spare parts inventory dashboard.').check,/aggregate both sides by identical stock length/);
});


test('star plate orientation, embossing depth, cyanotype paint and exact coverage reconciliation stay scoped',()=>{
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing fictional astronomical photographic plate reader and its original synthetic star field unchanged except add a quiet reversible as-captured/north-up orientation for the selected star, preserving its exact plate and star identity, the actual visible star anchor, the original index order and independently scrolling plate and index reading positions through reload.');
 const component=start('Build a tactile embossing pressure teaching control with five exact depth detents from 0 to 4 drawing units, a visibly raised original geometric stamp whose face, offset relief and declared depth correspond to the same painted state, using keyboard and touch, saved depth, interruption, native cancellation and reset.');
 const page=start('Create a content-led fictional cyanotype print museum tonal field guide comparing three original silent specimen plates, pale, balanced and dense blue, with a declared three-step tonal sample strip, matching actual painted swatches and useful interpretation, an accessible selector and local-font fallback.');
 const project=start('Build a dense multi-route fictional community theater scenery paint batch review for panel intake, coverage reconciliation and build handoff. Choose exact integer panel width and height in centimetres, one or two coats and a whole number of 250 mL cans under a declared 6 square metre per litre coverage model; test exact equality and insufficient stock, verify actual panel outline proportions and the same committed paint batch, reload and undo.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/actual visible selected star/);assert.match(edit.check,/north direction and handedness/);assert.match(edit.check,/near-integer scroll requests/);assert.match(edit.check,/fallback versus loaded heading wraps/);
 assert.equal(component.scope,'component');assert.match(component.check,/actual face-to-relief vector length/);assert.match(component.check,/Zero relief/);assert.match(component.check,/local svgPathBounds/);
 assert.equal(page.scope,'page');assert.equal(page.decision.kind,'guide');assert.match(page.check,/local rasterColorSamples/);
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/integer square centimetres/);assert.match(project.check,/one shared scale/);assert.match(project.check,/late focus theft/);
 assert.doesNotMatch(start('Create an astronomical photography portfolio.').check,/north direction and handedness/);
 assert.doesNotMatch(start('Create a cyanotype artist portfolio.').check,/local rasterColorSamples/);
 assert.doesNotMatch(start('Build a theater paint stock dashboard.').check,/integer square centimetres/);
});


test('survey notation, tangent beam, pattern structure and exact letterpress inventory stay scoped',()=>{
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start('Keep the existing fictional coastal survey station register and its original synthetic chart unchanged except add a quiet reversible decimal-degree/degrees-minutes-seconds coordinate notation for the selected station, preserving exact integer arcseconds and hemisphere including zero, original chart and index order, independent reading positions and reload.');
 const component=start('Build a tactile directional lantern beam teaching control with five exact angle detents from minus 30 to plus 30 degrees, an original visible beam whose actual centreline intersects a fixed screen at the declared tangent-model offset, saved angle, interruption, native cancellation and reset.');
 const page=start('Create a content-led fictional marbled paper museum pattern field guide comparing combed, stone and feather patterns with three original marbled paper plates, meaningful actual pattern mark counts and direction, aligned sample edges, an accessible selector and local-font fallback.');
 const project=start('Build a dense multi-route fictional community letterpress shop for job intake, metal sort inventory reconciliation and composition handoff. Choose one exact case-sensitive line including spaces, aggregate repeated sort identities against declared inventory, reject unsupported or insufficient sorts, verify the actual physically ordered visible sort identities and same committed job, reload and undo.');
 assert.equal(edit.scope,'edit');assert.match(edit.check,/zero south\/west/);assert.match(edit.check,/integer quotient\/remainder/);assert.match(edit.check,/critical subset/);assert.match(edit.check,/explicitly select the fallback/);
 assert.equal(component.scope,'component');assert.match(component.check,/tangent of the current painted angle/);assert.match(component.check,/hit centre/);
 assert.equal(page.scope,'page');assert.equal(page.decision.kind,'guide');assert.match(page.check,/actual primary pigment marks/);
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/local svgTextStrip/);assert.match(project.check,/leading\/trailing spaces/);assert.match(project.check,/local textWhitespace/);
 assert.doesNotMatch(start('Create a coastal survey photography portfolio.').check,/integer quotient\/remainder/);
 assert.doesNotMatch(start('Create a lantern product storefront.').check,/tangent of the current painted angle/);
 assert.doesNotMatch(start('Build a letterpress shop homepage.').check,/local svgTextStrip/);
});

test('bridge patterns, rivet pitch, mineral grain and cut kerfs are scoped to actual outcomes',()=>{
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start("Keep the existing fictional municipal bridge inspection ledger and original condition map unchanged except add a quiet reversible patterned condition-marker reading mode for the selected span, retaining exact condition severity and span identity, map geometry, independent reading positions and reload.");
 const component=start("Build a tactile rivet spacing gauge with five exact pitch detents from 12 to 28 millimetres, five physical hole centres symmetric around a fixed centre, actual equal pitch and edge margins on an original metal plate, live readout, save, interruption, cancellation and reset.");
 const page=start("Create a content-led fictional mineral thin-section atlas comparing quartz, mica and feldspar under crossed polarizers with three original specimen plates, meaningful actual cleavage or twin-band orientations and counts, a connected specimen selector and local-font fallback.");
 const project=start("Build a dense multi-route fictional community picture-frame shop for order intake, moulding stock and cut-list handoff. Reconcile four exact mitred side cut lengths plus saw kerfs against one selected stock stick, verify actual visible ordered cut segments and kerf allocation, reject insufficient stock, keep committed order identity through repeated Save, reload and undo.");
 assert.equal(edit.scope,'edit');assert.match(edit.check,/matching legend swatch/);assert.match(edit.check,/intentional reveal from drift/);assert.match(edit.check,/actual root size before restoring positions/);assert.match(edit.check,/prevent inner horizontal overflow/);assert.match(edit.check,/matching primary only on success/);
 assert.equal(component.scope,'component');assert.match(component.check,/one declared scale/);assert.match(component.check,/metal clearance from the actual hole edge/);
 assert.equal(page.scope,'page');assert.equal(page.decision.kind,'guide');assert.match(page.check,/stroke extents inside the intended grain/);
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/single scale that shows the entire required length/);assert.match(project.check,/local svgRectStrip/);assert.match(project.check,/record-owned prior/);
 assert.doesNotMatch(start('Create a bridge inspection photography portfolio.').check,/matching legend swatch/);
 assert.doesNotMatch(start('Build a rivet spacing gauge product homepage.').check,/metal clearance from the actual hole edge/);
 assert.doesNotMatch(start('Create a mineral photography portfolio.').check,/stroke extents inside the intended grain/);
 assert.doesNotMatch(start('Build a picture frame shop storefront.').check,/single scale that shows the entire required length/);
});

test('accession chronology, spring extension, wildlife tracks and protective packing remain scoped',()=>{
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start("Keep the existing fictional archaeological accession chronology and original chronological strip unchanged except add a quiet reversible BCE/CE and astronomical-year notation for the selected accession, preserving exact canonical integer years including astronomical year zero, chronological order, original illustration, independent reading positions and reload.");
 const component=start("Build a tactile spring extension gauge with five exact load detents from 0 to 8 newtons, an original visible spring whose actual endpoint displacement follows a declared ideal Hooke-law constant, fixed anchor and conserved coil count, live load and extension, save, interruption, cancellation and reset.");
 const page=start("Create a content-led fictional wildlife tracking field guide comparing fox, hare and badger footprints with three original track plates, meaningful actual visible toe counts, pad identities and directional stride cues, a linked specimen selector and graceful local-font and texture failure.");
 const project=start("Build a dense multi-route fictional museum object transport workshop for intake, case fitting and packing handoff. Reconcile an exact rectangular object and four protective foam clearance sides against the selected inner case dimensions, allow a reversible quarter-turn, verify actual object and foam bounds and same committed object identity, reject insufficient clearance, reload and undo.");
 assert.equal(edit.scope,'edit');assert.match(edit.check,/year 0 is 1 BCE/);assert.match(edit.check,/original index dates\/order/);assert.match(edit.check,/matching critical font and actual root size/);
 assert.equal(component.scope,'component');assert.match(component.check,/fixed spring anchor/);assert.match(component.check,/conserved turn count/);assert.match(component.check,/actual content width and short landscape/);
 assert.equal(page.scope,'page');assert.equal(page.decision.kind,'guide');assert.match(page.check,/projected axis overlap alone/);assert.match(page.check,/actual arrow shaft/);
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/inclusive minimum clearance/);assert.match(project.check,/local svgRectClearance/);assert.match(project.check,/four individually identified visually distinguishable foam regions/);assert.match(project.check,/positive foam regions/);
 assert.doesNotMatch(start('Create an archaeological excavation photography portfolio.').check,/year 0 is 1 BCE/);
 assert.doesNotMatch(start('Create a spring extension gauge product homepage.').check,/fixed spring anchor/);
 assert.doesNotMatch(start('Build a wildlife tracking dashboard for researchers.').check,/projected axis overlap alone/);
 assert.doesNotMatch(start('Build a museum transport workshop homepage.').check,/four individually identified visually distinguishable foam regions/);
});

test('frequency notation, U-tube liquid geometry, arch joints and whole-litre allocation remain scoped',()=>{
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start("Keep the existing fictional historical radio observatory frequency register and original synthetic spectral strip unchanged except add a quiet reversible kHz/MHz notation for the selected station, preserving exact canonical integer hertz including non-round boundaries, original index order and spectral marker, independent reading positions and reload.");
 const component=start("Build a tactile U-tube differential manometer with five exact signed pressure detents from minus 200 to plus 200 pascals, a declared ideal 10 Pa per millimetre calibration, actual equal and opposite liquid column displacement about a fixed midpoint, visible connected fluid and menisci, live pressure and height difference, save, interruption, cancellation and reset.");
 const page=start("Create a content-led fictional masonry arch field guide comparing semicircular, segmental and pointed arches with three original stone cross-sections, meaningful actual visible voussoir counts, shared neighboring stone boundaries and crown identity, a linked specimen selector and graceful local font and texture failure.");
 const project=start("Build a dense multi-route fictional municipal street-tree watering allocation workspace for route intake, tank load review and delivery handoff. Choose exact whole-litre allocations for three priority tree beds, reconcile each minimum and the total against the selected tank, verify actual contiguous visible allocation segments and remainder, reject overcapacity or insufficient bed allocations, and keep the same committed route through repeated Save, reload and Undo.");
 assert.equal(edit.scope,'edit');assert.match(edit.check,/integer quotient and zero-padded remainder/);assert.match(edit.check,/original station rows mount/);
 assert.equal(component.scope,'component');assert.match(component.check,/connected liquid endpoints/);assert.match(component.check,/conserved liquid path length/);assert.match(component.check,/signed detent labels/);
 assert.equal(page.scope,'page');assert.equal(page.decision.kind,'guide');assert.match(page.check,/filled interiors occupy opposite sides/);assert.match(page.check,/local svgPolygonJoint/);
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/leading zeros and repeated Save/);assert.match(project.check,/solid segment paint/);assert.match(project.check,/trackMarkPosition/);
 assert.doesNotMatch(start('Create a radio observatory photography portfolio.').check,/integer quotient and zero-padded remainder/);
 assert.doesNotMatch(start('Create a U-tube manometer product homepage.').check,/conserved liquid path length/);
 assert.doesNotMatch(start('Create a masonry architecture portfolio.').check,/filled interiors occupy opposite sides/);
 assert.doesNotMatch(start('Build a street-tree watering service homepage.').check,/leading zeros and repeated Save/);
});


test('coin notation, projectile geometry, crevasse orientation and canal budget remain scoped',()=>{
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start("Keep the existing fictional antique coin archive and original coin impressions unchanged except add a quiet reversible old-pence and shillings-plus-pence face-value notation for the selected coin, preserving exact canonical integer pence including non-round values and the twelve-pence boundary, original index order, coin identity, independent reading positions and reload.");
 const component=start("Build a tactile projectile-path teaching component with five exact horizontal velocity detents from 2 to 10 m/s, a declared ideal model with vertical launch speed 8 m/s and acceleration 8 m/s², actual quadratic flight path, fixed launch and ground, visible apex and impact, exact range and height labels, save, interruption, cancellation and reset.");
 const page=start("Create a content-led fictional glacier crevasse field guide comparing transverse, longitudinal and marginal crevasses with three original plan-view teaching plates, meaningful actual crack orientations and positions relative to a visible flow arrow, linked plate selector and graceful local-font and texture failure.");
 const project=start("Build a dense multi-route fictional canal-lock water budgeting workspace for passage intake, lockage review and gate handoff. Allocate exact whole cubic metres to chamber lift, seepage allowance and reserve under a selected reservoir capacity, verify actual contiguous water-use bands and remaining capacity, reject insufficient reserve or overcapacity, and preserve same committed passage through repeated Save, reload and Undo.");
 assert.equal(edit.scope,'edit');assert.match(edit.check,/integer quotient and remainder by twelve/);assert.match(edit.check,/Fully reveal the control intentionally/);
 assert.equal(component.scope,'component');assert.match(component.check,/sample the live path/);assert.match(component.check,/lock Save until/);
 assert.equal(page.scope,'page');assert.equal(page.decision.kind,'guide');assert.match(page.check,/drawn flow arrow/);assert.match(page.check,/local svgPathChord/);assert.match(page.check,/opposite valley edges/);
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/record-owned prior/);assert.match(project.check,/trackMarkPosition/);
 assert.doesNotMatch(start('Create an antique coin collecting portfolio.').check,/remainder by twelve/);
 assert.doesNotMatch(start('Create a projectile physics exhibition website.').check,/sample the live path/);
 assert.doesNotMatch(start('Create a glacier photography portfolio.').check,/drawn flow arrow/);
 assert.doesNotMatch(start('Build a canal-lock visitor homepage.').check,/record-owned prior/);
});


test('stained glass notation, lens focus, fungal surface and tray placement remain scoped',()=>{
 const start=brief=>JSON.parse(run(['--no-taste','--json',brief]).stdout);
 const edit=start("Keep the existing fictional stained-glass conservation palette register and original leaded-glass panel unchanged except add a quiet reversible hexadecimal and decimal RGB notation for the selected glass sample, preserving exact canonical 8-bit channels including zero and leading-zero boundaries, original index order, actual painted sample, independent reading positions and reload.");
 const component=start("Build a tactile thin-lens focusing teaching component with five exact object-distance detents of 25, 30, 40, 60 and 100 millimetres for a declared ideal converging lens of focal length 20 millimetres, actual object and inverted image arrows, two connected principal rays, exact image distance and signed magnification, save, interruption, cancellation and reset.");
 const page=start("Create a content-led fictional fungal surface morphology field guide comparing gills, pores and teeth with three original underside teaching plates, meaningful actual radial structures, distinct pore openings or tooth marks and their counts, linked specimen selection and graceful local font and texture failure.");
 const project=start("Build a dense multi-route fictional community seed-library tray planning workspace for seed-lot intake, planting layout review and bench handoff. Assign exact labelled seed-lot quantities to individual cells of a six-by-eight tray under per-lot available stock, allow reversible touch and keyboard placement, verify actual occupied cell positions and counts with a visible empty state, reject overstock and preserve the same committed tray through repeated Save, reload and Undo.");
 assert.equal(edit.scope,'edit');assert.match(edit.check,/two digits/);assert.match(edit.check,/local rasterColorSamples/);assert.match(edit.check,/both axes/);
 assert.equal(component.scope,'component');assert.match(component.check,/centre ray passes through/);assert.match(component.check,/local svgPathChord/);assert.match(component.check,/shortest image shaft/);
 assert.equal(page.scope,'page');assert.equal(page.decision.kind,'guide');assert.match(page.check,/separate pore contours/);assert.match(page.check,/stroke paint and overlap/);
 assert.equal(project.scope,'project');assert.equal(project.decision.kind,'workflow');assert.match(project.check,/physical row-major attributeSequence/);assert.match(project.check,/roving keyboard focus/);assert.match(project.check,/intake rows content-height/);assert.match(project.check,/tray-owned prior/);
 assert.doesNotMatch(start('Create a stained-glass artist portfolio.').check,/two digits/);
 assert.doesNotMatch(start('Create a thin-lens camera product homepage.').check,/centre ray passes through/);
 assert.doesNotMatch(start('Create a fungal photography portfolio.').check,/separate pore contours/);
 assert.doesNotMatch(start('Build a seed-library visitor homepage.').check,/tray-owned prior/);
});
