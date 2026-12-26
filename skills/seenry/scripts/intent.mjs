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
const targets = String.raw`(?:quick ?start|docs?|documentation|pricing|sign[ -]?in|login|checkout)`;
const links = new RegExp(String.raw`\b${targets}(?:\s*(?:,|and|&|\/)\s*${targets})*\s+links?\b|\blinks? to (?:the )?${targets}(?:\s*(?:,|and|&|\/)\s*${targets})*\b`, 'g');

export function requestedText(brief) {
 const text = String(brief || '').slice(0,4096).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
  .replace(/\b(?:skip|exclude|without|no|avoid|omit|do not include)\s+[^,.;!?\n]{1,75}/g,' ');
 return /\b(?:home ?page|marketing site|landing page|website)\b/.test(text) ? text.replace(links,' ') : text;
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

// Distinguish the requested deliverable from the thing it describes.
export function pagePurpose(text) {
 if (workflowEditor(text)) return 'dashboard';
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
 // A trade or service can include the words "installer" or "installation".
 // Preserve explicit documentation requests and instructions in other languages.
 const site = /\b(landing page|website|homepage|marketing site|service page)\b/.test(text);
 const hits=rules.filter(([,id,re])=>re.test(site && id==='instructions'
   ?text.replace(/\b(?:installers?|installation)\b/g,' '):text));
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
