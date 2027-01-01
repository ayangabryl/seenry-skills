import {reportKind, readingKind} from './screen-journeys.mjs';
// Keep raw briefs on the client. Return only a public task label and evidence IDs.
// A named deliverable or transaction is stronger than an industry keyword.
const rules = [
 ['vsl','funnel',/\b(vsl|video sales|sales letter|offer funnel|webinar funnel|course sales|launch funnel|book[- ]a[- ]call|masterclass|direct response|opt[- ]in funnel|apply now funnel)\b/],
 ['campaign','release',/\b(?:music|album|record|single) release (?:campaign|landing page)\b/],
 ['campaign','acquisition',/\b(waitlist|lead capture|lead magnet|workshop registration|single offer|campaign landing|event registration|webinar signup|newsletter signup|landing page for (?:a |an )?(?:webinar|workshop))\b/],
 ['campaign','conversion',/\b(sign ?ups?|join|enrol\w*|register|reserv\w*|book|claim|inscription|inscrib\w*)\b.{0,70}\b(event|webinar|session|lesson|workshop|seminar|class|waitlist|free|atelier|taller|clase)\b/],
 ['campaign','resource',/\b(download\w*|get|claim|descarga\w*)\b.{0,54}\b(ebook|e-book|report|pdf|whitepaper|checklist|map|guide|kit)\b/],
 ['marketing','discovery',/\b(separate paths|marketing (?:site|homepage)|company homepage|service overview|explore (?:our |the )?services|discover (?:our |the )?services)\b/],
 ['marketing','audiences',/\b(overview|introduce|home ?page|present|presenter)\b.{0,100}\b(tuition|fees|plans|locations|audiences|groups|services|teams|pricing|features)\b/],
 ['marketing','comparison',/\b(compare|explore|evaluate|comparer|comparar)\b.{0,75}\b(plans|tiers|features|options|subscriptions|forfaits|offres|fees|services|precios)\b/],
 ['product','purchase',/\b(add.{0,32}(?:cart|bag|basket)|checkout|anad\w*.{0,24}(?:carrito|cesta)|product detail|pdp|buy now)\b/],
 ['product','variant',/\b(shopper\w*|buyer\w*|sell\w*|buy|order)\b.{0,78}\b(size|finish\w*|color|colour|shade|variant\w*|choose|pick|custom|price|binding|material)\b/],
 ['docs','instructions',/\b(developer portal|quick ?start|getting started|how to|documentation|troubleshoot\w*|guide to|installation|guia para|configurer|installer)\b/],
 ['docs','example',/\b(setup|deploy\w*|install\w*|run|walk|explain|example|sample|first)\b.{0,90}\b(command|cli|curl|api|sdk|example|errors?|output|response|steps?|configur\w*|integration)\b/],
 ['portfolio','projects',/\b(portfolio|selected (?:work|projects)|showreel|reel|commissions|realisations|published (?:work|drawings)|completed (?:projects|spaces|interiors)|installations|case studies|proyectos)\b/],
 ['portfolio','commission',/\b(hire (?:a |an |the |this )?(?:photographer|artist|designer|studio|her|him|them)|commission (?:a |an |the |this )?(?:piece|project|artist|her|him|them)|curator\w*|creative directors?|encargo\w*)\b/],
 ['app','session',/\b(admin dashboard|moderators?|signed[ -]in|logged[ -]in|authenticated|operator\w*|workspace|internal tool|staff|crm|pipeline|deals|revops|connectes|conectado\w*)\b/],
 ['docs','setup',/\b(api|sdk|cli|library|plugin|integration)\b.{0,60}\b(setup|first request|getting started|installation|configure|developer guide)\b/],
 ['campaign','inbound',/\b(ad|poster|newsletter|email|qr code)\b.{0,80}\b(registration|signup|signups|waitlist|download|reserve|rsvp)\b/],
 ['app','operation',/\b(filter|sort|review|search|update|mark\w*|assign\w*|triage|record|retry|attribuer|marcar)\b.{0,75}\b(records?|status|assigned|owner|assign\w*|table|seated|tasks?|stock|submissions?|orders?|tickets?|save|retry|reviewer|envios|requests?|returns?|loans?)\b/]
];

// A saved trip or lesson plan is not a subscription. Keep explicit billing
// signals and the short surface aliases in sync between the CLI and director.
export const pricingQuery = /^(?:plan|plans)$|\b(?:pricing|tiers?|billing page|(?:subscription|paid|monthly|annual|yearly|saas|membership|upgrade|compare|compare our|choose a|select a|change|upgrade your) plans?|plan (?:comparison|selector|picker|upgrade)|plans and pricing)\b/i;

// Linked destinations are not the requested screen. Limit the exception to
// explicit sites and named navigation targets, not a pricing page or a guide.
const target = String.raw`(?:(?:the|our|its|their) )?(?:quick ?start|(?:(?:api|sdk|developer) )?(?:docs?|documentation)|api reference|developer portal|(?:online|web) ?(?:store|shop)|storefront|pricing|sign[ -]?in|login|checkout)`;
const targets = String.raw`${target}(?:\s*(?:,|and|&|\/)\s*${target})*`;
const links = new RegExp(String.raw`\b${targets}\s+links?\b(?! to\b)|\blink(?:s|ing)? to ${targets}\b`, 'g');

// A deployment target is not a subject or an art direction reference.
export function withoutHosting(brief) {
 return String(brief || '')
  .replace(/\b(?:use |using )?cloudflare(?: (?:workers|images|pages|r2))? (?:for (?:hosting|deployment|serving|deploys)|hosting)\b/gi,' ')
  .replace(/\b(?:using|use|via) (?:cloudflare(?: (?:workers|images|pages|r2))?|(?:a |the )?cdn) for\b/gi,' ')
  .replace(/\b(?:host(?:ed|ing)?|deploy(?:ed|ing)?|publish(?:ed|ing)?|serv(?:e|ed|ing))\s+(?:(?:it|this|the site|the images)\s+)?(?:on|to|by|via|at|using|with|from)\s+cloudflare(?:\s+(?:pages|workers|images|r2))?\b/gi,' ');
}

// Only a comparison cue makes a named project a visual reference. Keep the
// full name together so that its client cannot become the requested product.
const studio = String.raw`otherkind(?:\.design)?(?:['’]s)?`;
const client = String.raw`cloudflare(?: workers)?`;
const project = String.raw`(?:the )?(?:${studio}(?: (?:(?:work (?:for|on)|for|×|x) )?${client})?|${client})(?: (?:site|website|case study|homepage|project|design))?(?: by ${studio})?`;
const referenceBefore = new RegExp(String.raw`\b(?:inspired by|in the (?:style|spirit) of|(?:look|feel|quality|level) (?:of|like)|(?:visual )?reference[: ]+|like)\s*${project}\b`, 'g');
const referenceAfter = new RegExp(String.raw`\b${project} (?:as (?:a |the )?(?:visual |design )?reference|(?:as|for) (?:visual |design )?inspiration)\b`, 'g');
// "Make the filters as polished as their site" still asks for filters.
// Stop before the host, the next requirement or the end of the sentence.
const qualityReference = /\b(?:(?:look|feel) )?as (?:polished|refined|precise) as [^,;!?\n]{1,90}?(?=\s+(?:and|but|with|for|on|to|in|using|including|that|where)\b|[,;:!?\n]|\.(?:\s|$)|$)/g;

// Keep requested sources available even when they introduce the task.
export function briefText(brief) {
 return withoutHosting(String(brief || '').slice(0,4096)).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
  .replace(/\b(?:skip|exclude|without|no|avoid|omit|do not include)\s+[^,.;!?\n]{1,75}/g,' ');
}

// In “use our Popover to build a filter menu”, the new task starts at
// “build”. Require an explicit instruction so “use a button to submit”
// still names the button. A platform can still constrain the result.
function afterReuse(text) {
 const start = text.trimStart().replace(/^(?:(?:never|do not|don['’]?t) [^,.;!?]{1,75})?[,.;:]\s*/, '');
 const lead = /^(?:(?:can|could|would) you )?(?:please )?(?:re)?us(?:e|ing)\s+[^.;!?]{1,160}?(?:\s+to\s+|,\s*)(?=(?:please )?(?:build|create|make|design|implement|add|fix|repair|update|change|adjust|improve|replace|restyle)\b)/.exec(start);
 if (!lead) return text;
 const platform = lead[0].match(handheld);
 return start.slice(lead[0].length) + (platform ? ' using ' + platform[0] : '');
}

export function requestedText(brief) {
 // A denied action is a constraint. Do not pass its verb to the
 // workflow classifier as if the user had requested a writable editor.
 const text = afterReuse(briefText(brief)).replace(/\b(?:(?:should|do|does|must|can|would)(?:n['’]t| not)|cannot)(?: need to| have to| be able to)? (?:edit|modify|change|update|move|reschedule|reassign|delete)\b(?= (?:anything|(?:the |any )?(?:data|values?|bookings?|jobs?|records?|orders?|assignments?|entries|shifts?|schedule))\b|[.,!?;]|$)/g,'read only');
 // A visual modifier describes the treatment. Preserve the original brief
 // for art direction, and keep editorial publications and studios intact.
 const subject = text.replace(qualityReference,' ').replace(referenceBefore,' ').replace(referenceAfter,' ')
  .replace(/\b(?:design )?(?:studio|agency) (?:made|built|designed|created) (?:it|this|the (?:page|site))\b/g,' ')
  .replace(/\beditorial(?=[ -](?:design|style|type|typography|feel|look|tone|illustrations?|photography|layout|aesthetic|art direction)\b(?! (?:studio|agency|practice|business|firm|services?|portfolio)\b))/g,' ');
 if (!/\b(?:home ?page|marketing (?:site|page)|landing page|website)\b/.test(subject)) return subject;
 // In a pitch for a documentation product, “documentation” describes
 // the offering. Keep an actual docs page or portal as the destination.
 return subject.replace(links,' ').replace(
  /\b((?:home ?page|marketing (?:site|page)|landing page|website) (?:for|about|promoting) (?:[\w-]+ ){0,4})(?:docs?|documentation) (?=(?:startup|company|tool|platform|software|product|service|saas)\b)/g,
  '$1');
}

// Ancillary preferences don't replace the main product workflow.
export function preferenceScreen(text) {
 const primary = String(text || '').split(/\b(?:with|including|featuring|plus)\b/i, 1)[0];
 return /\b(?:settings|preferences)\b/i.test(primary);
}

// A passenger searches for a departure and opens a ticket. A support agent
// can search a queue of tickets about those same departures.
export const supportQueue = /\b(?:help ?desk|service desk|support (?:teams?|agents?|dashboard|desk|inbox|queue|tickets?)|ticket (?:queues?|inbox)|triage|sla|(?:re)?assign\w* (?:the )?tickets?)\b/;
export function passengerJourney(text) {
 const t = text.replace(/[-_]+/g, ' ');
 return /\b(?:rail|railway|railroad|trains?|ferr(?:y|ies)|bus(?:es)?|transit|trams?)\b/.test(t)
   && /\b(?:(?:trip|journey|route) (?:planner|finder|search)|departures?|timetables?|train times|(?:find|catch|choose|search for) (?:the |a |an |next |my |our |earlier |later )*(?:trains?|ferr(?:y|ies)|bus(?:es)?|trams?))\b/.test(t)
   && !/\b(?:museum|photography|portfolio|model railway|merchandise)\b/.test(t)
   && !supportQueue.test(t);
}

// A sample record or the document a rule sends can name another type of page.
// Only prioritize a named editor in the request, never a pitch or help page for one.
export function workflowEditor(text) {
 const match = /\b(?:workflow|automation|routing|rule|process|pipeline)[ -](?:builder|designer|editor)\b/.exec(text);
 if (!match || match.index > 160) return false;
 const lead = text.slice(0,match.index);
 const rest = text.slice(match.index + match[0].length).trimStart();
 return !/\b(?:website|home ?page|landing|marketing (?:page|site)|pricing|vsl|sales page|guide|docs?|documentation|tutorial|case study|blog|portfolio|checkout|help (?:page|center)|how to)\b/.test(lead)
   && !/^(?:pricing|plans|home ?page|landing|website|marketing (?:page|site)|guide|docs?|documentation|tutorial|case study|blog|sales page|vsl|sign[ -]?in|onboarding)\b/.test(rest)
   && !/\b(?:ios|android|swiftui|expo|react native|mobile app)\b/.test(text);
}

// People name the thing they want before they say who it is for: "a dashboard for a coffee shop", "a landing page for
// booking software". Read that noun. Whatever follows "for" is the subject, never the screen.
const nouns = [
 ['site',/\b(?:landing(?: ?pages?)?|web ?sites?|web ?pages?|home ?pages?|marketing (?:site|page)s?|launch page|one[- ]pager|(?:single|one)[- ]page (?:invitation|site|portfolio|campaign|experience)|(?:event|invitation) page|micro ?site|coming soon(?: page)?|sites?)\b/g],
 ['docs',/\b(?:docs(?: site)?|documentation|api reference|changelog|knowledge base|style ?guide|design system|component library(?: page)?|(?:developer|docs|documentation|quick ?start) portal|help cent(?:er|re)|wiki|handbook)\b/g],
 ['shop',/\b(?:product (?:detail )?pages?|pdp|storefront|online (?:store|shop)|web ?(?:store|shop)|e-?commerce(?: (?:site|store|shop|website))?)\b/g],
 ['pricing',/\b(?:pricing(?: (?:page|table|screen)s?)?|plans page|paywall|(?:cart and )?checkout(?: (?:page|flow|screen|form))?|payment form|order summary|billing page|plan (?:comparison|selector|picker))\b/g],
 ['phone',/\b(?:(?:mobile|phone|ios|iphone|android|native) (?:apps?|screens?|ui)|(?:home|lock|splash|onboarding) screens?|mobile paywall|(?:smart ?|apple )?watch (?:app|face)s?)\b/g],
 ['app',/\bapps?\b/g],
 ['product',/\b(?:web apps?|desktop apps?|dashboards?|tools?|systems?|trackers?|tracking|planners?|managers?|boards?|screens?|panels?|consoles?|clients?|players?|generators?|editors?|builders?|calendars?|inbox|queues?|portals?|kiosks?|terminals?|schedulers?|organi[sz]ers?|viewers?|browsers?|monitors?|interface|ui|workspaces?|back ?office|point of sale|pos|whiteboards?|spreadsheets?|calculators?|configurators?|simulators?|messengers?|inventory|rotas?|rosters?|timesheets?|kanban|task list|work orders?|appointments|expenses|wallets?|todo(?: list)?|(?:staff|shift|crew) schedule|settings|(?:log ?in|sign ?in|(?<!newsletter |waitlist |event |webinar |course |class |beta )(?:sign ?up|register)) (?:page|screen|form))\b/g]
];
const breaks = /\b(?:for|that|which|where|who|to|with|about|of|so)\b|[,.;:(\n]|\s[-–—]\s/;
const personal = /\b(?:habits?|fitness|workouts?|running|runners?|meditat\w*|mindful\w*|sleep|weather|quiz|trivia|kids?|children|famil(?:y|ies)|recipes?|meals?|diary|journal(?:ing)?|dating|travel|trips?|transit|commut\w*|pets?|plants?|garden\w*|periods?|water|steps?|calories?|food delivery|rides?|parking|language|flashcards?|vocabulary|shopping list|grocer(?:y|ies)|podcasts?|music|horoscope|birthdays?|friends|couples?|baby|parents?|mood|hiking|surf|prayer|banking|crypto|budget(?:ing)?|(?:next|bus|train|tram|ferry) (?:times?|bus|train|tram|ferry)|departures|split\w*|(?:restaurant|dinner) bills?)\b/;
const handheld = /\b(?:ios|iphone|android|swiftui|expo|react native|mobile app|phone app|(?:on|in) (?:a|an|my|your|their|the|one) (?:phone|iphone|mobile|hand)|one[- ]handed)\b/;
const selling = /\b(?:crm|(?:sales|deals?) pipeline|deals|revops|prospects|leads?|attio|hubspot|salesforce|outreach|relationship intelligence)\b/;

export function namedScreen(brief) {
 // Export targets and supported viewport sizes describe the deliverable,
 // but neither a calendar download nor phone support names an app.
 const text = brief.replace(/\b(?:calendar (?:file|download|export)|(?:on|for) (?:a )?(?:phone|mobile)(?:s)? (?:and|or) (?:a )?(?:desktop|laptop)s?)\b/g, ' ').replace(/\bclient (?=(?:services?|stories|testimonials|work|projects)\b)/g, 'customer ').replace(/\bpoint of sale\b/g, 'pos').replace(/\bto[- ]?dos?\b/g, 'todo');
 for (const part of text.split(breaks)) {
  let last = null;
  for (const [kind, words] of nouns) for (const match of part.matchAll(words)) {
   const end = match.index + match[0].length;
   if (!last || end > last.end || end === last.end && match[0].length > last.size) last = {kind, end, size: match[0].length, part};
  }
  if (!last) continue;
  if (last.kind === 'app' || /\bwallets?$/.test(part.slice(0, last.end))) return handheld.test(text) || personal.test(text) ? 'phone' : selling.test(part) ? 'crm' : 'product';
  if (last.kind === 'product') return handheld.test(text) && !/\b(?:dashboard|admin|console|back ?office)s?\b/.test(part) ? 'phone' : selling.test(part) ? 'crm' : 'product';
  return last.kind === 'pricing' && handheld.test(text) ? 'phone' : last.kind;
 }
 return handheld.test(text) ? 'phone' : null;
}

// Which kind of site someone means, once they have asked for a site. A coffee shop is a place, a clay studio is no CRM.
export function siteKind(text) {
 if (/\b(?:docs?|documentation|api reference|developer portal|knowledge base)\b/.test(text)) return 'docs';
 if (/\b(?:ecommerce|e-commerce|storefront|(?:online|web) ?(?:store|shop)|dtc|merch|apparel|sneakers?|eyewear|skincare|furniture store|add to (?:cart|bag))\b/.test(text)) return 'ecommerce';
 if (readingKind(text)) return 'studio';
 if (/\b(?:marketing (?:campaign|launch)|campaign|product launch|brand site|brand (?:campaign|launch)|launch page|editorial brand|otherkind|collins|daylight|storytelling|rebrand|flagship launch)\b/.test(text)) return 'marketing';
 if (!/\b(?:software|apps?|saas|platform)\b/.test(text) && /\b(?:agency|portfolio|selected works?|case stud(?:y|ies)|architects?|architecture|atelier|editorial|magazine|journal|manifesto|exhibition|archive|photographer|creative director|showreel|studio)\b/.test(text)) return 'studio';
 return 'landing';
}

// Distinguish the requested deliverable from the thing it describes.
export function pagePurpose(text) {
 if (workflowEditor(text)) return 'dashboard';
 if (reportKind(text) && namedScreen(text)==='product' &&
     /\b(?:dashboard|analytics|reporting|observability|monitoring|reports?)\b/.test(text)) return 'dashboard';
 // A pitch for a dashboard and a dashboard tracking that pitch are different jobs.
 if (/\b(?:vsl|video sales (?:letter|funnel)|sales (?:letter|page)) (?:for|about|selling|promoting)\b.{0,90}\bdashboard\b/.test(text)) return;
 if (/\b(?:landing page|marketing (?:site|page)|website|homepage) (?:for|about)\b/.test(text) &&
     /\b(?:analytics|dashboard|monitoring|reporting)\b/.test(text) &&
     !/\b(?:vsl|video sales|checkout|pricing|newsletter)\b/.test(text)) return 'landing';
 if (/\bdashboard\b/.test(text) && /\b(?:vsl|video sales|funnel|webinar)\b/.test(text) &&
     /\b(?:metrics|performance|conversion|analytics|reporting|tracking)\b/.test(text) &&
     !/\b(?:landing page|sales page|marketing site)\b/.test(text)) return 'dashboard';
}

export function intent(brief,suggested){
 const text=requestedText(brief);
 if(pagePurpose(text)==='dashboard')return {journey:'app',signals:['app.operation'],ambiguous:false};
 if (readingKind(text) && ['site',null].includes(namedScreen(text)) && !suggested) return {journey:null,signals:[],ambiguous:false};
 // A trade or service can include the words "installer" or "installation".
 // Preserve explicit documentation requests and instructions in other languages.
 const site = /\b(landing page|website|homepage|marketing site|service page)\b/.test(text);
 // A public staff biography is distinct from a signed-in staff workspace.
 const copy = site ? text.replace(/\bstaff (?=(?:bios?|biographies|portraits?|profiles?|stories|headshots?)\b)/g, 'team ') : text;
 const hits=rules.filter(([,id,re])=>{
  if (site && id==='instructions') return re.test(copy.replace(/\b(?:installers?|installation)\b/g,' '));
  if (id==='operation' && passengerJourney(copy)) return re.test(copy.replace(/\b(?:tickets?|status)\b/g,' '));
  return re.test(copy);
 });
 const kinds=new Set(hits.map(([k])=>k));
 const known=rules.some(([k])=>k===suggested);
 let journey=known?suggested:null;
 if(kinds.size===1)journey=hits[0][0];
 if(kinds.has('vsl'))journey='vsl';
 if(kinds.has('app')&&kinds.has('campaign')&&kinds.size===2&&hits.some(([,id])=>id==='session')&&hits.some(([,id])=>id==='resource'))journey='app';
 // Recovery instructions about an action are not themselves a transaction.
 if(kinds.has('docs')&&/\b(troubleshoot\w*|quick ?start|getting started|documentation)\b/.test(text)&&!kinds.has('campaign'))journey='docs';
 if(kinds.has('product')&&kinds.has('campaign')&&kinds.size===2&&/\b(cart|basket|checkout)\b/.test(text))journey='product';
 return {journey,signals:hits.map(([k,reason])=>k+'.'+reason),ambiguous:kinds.size>1};
}
export function buildMode(args,brief,profile){
 const direct=args.includes('--direct')||/\b(just build it|no options|skip the canvas|straight in code)\b/i.test(brief);
 return !direct&&(args.includes('--options')||/\b(show|give|make|compare) (me )?(two|three|2|3|some) (design |visual )?(options|alternatives|directions|concepts)\b/i.test(brief)||profile.includes('show two or three options on the Seenry canvas'))?'options':'build';
}
