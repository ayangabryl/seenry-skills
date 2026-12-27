"""Find, download and generate license-clear assets, and record provenance.

Python 3.9+, standard library only. Every command appends to <out>/manifest.json.

  images   Openverse search (CC0 / public domain by default), downloads files
  art      Public-domain artworks from The Met Open Access (CC0), full resolution
  art-set  One art-directed set in one style family (frames trimmed, resized): imagery without a generator
  icons    Iconify search restricted to permissively licensed sets, downloads SVGs
  icon     Download named icons, e.g. lucide:play ph:pause-fill
  generate Text-to-image through OpenAI or Gemini when an API key is set
  sheet    Write contact.html showing every asset in the manifest for side-by-side review

Examples:
  python3 assets.py images "vinyl record studio" --count 6 --out assets/raw
  python3 assets.py art "hands fresco" --count 6 --out assets/art
  python3 assets.py art-set --style impressionist --subject "field garden water" --count 8 --out img
  python3 assets.py icons "calendar" --set lucide --count 4 --out assets/icons
  python3 assets.py icon lucide:play lucide:pause --out assets/icons
  python3 assets.py generate "..." --provider openai --size 1536x1024 --out assets/gen
  python3 assets.py sheet --out assets/raw
"""
import argparse
import base64
import html
import json
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) SeenryAssets/3.0'}
OPENVERSE = 'https://api.openverse.org/v1/images/'
ICONIFY = 'https://api.iconify.design'
# Icon sets whose licenses allow commercial use without attribution in the UI.
ICON_SETS = {
    'lucide': 'ISC', 'ph': 'MIT', 'tabler': 'MIT', 'heroicons': 'MIT', 'iconoir': 'MIT',
    'radix-icons': 'MIT', 'mingcute': 'Apache-2.0', 'solar': 'CC-BY-4.0', 'ri': 'Apache-2.0',
    'material-symbols': 'Apache-2.0', 'simple-icons': 'CC0-1.0 (brand marks remain trademarks)',
}
LICENSE_URLS = {'cc0': 'https://creativecommons.org/publicdomain/zero/1.0/',
                'pdm': 'https://creativecommons.org/publicdomain/mark/1.0/'}


def fetch(url, data=None, headers=None, limit=40_000_000):
    request = Request(url, data=data, headers={**UA, **(headers or {})})
    with urlopen(request, timeout=90) as response:
        return response.read(limit), response.headers.get('Content-Type', '')


class Refused(Exception):
    """A source that will not answer now. Asking again in a loop only makes it last longer."""

    def __init__(self, source, reason, lasting=True):
        super().__init__(f'{source} is not answering: {reason}.')
        self.lasting = lasting


def ask(url, source):
    """One search request, with a refusal explained in words instead of a traceback."""
    reasons = {401: 'it wants an account for a request this large', 403: 'it blocked this address for now',
               429: 'too many requests came from this address'}
    try:
        body, _ = fetch(url)
    except HTTPError as error:
        error.close()
        raise Refused(source, f'{reasons.get(error.code, "the service has a problem")} ({error.code})', error.code in reasons) from None
    except (URLError, TimeoutError, OSError) as error:
        raise Refused(source, f'no connection ({getattr(error, "reason", error)})') from None
    try:
        return json.loads(body)
    except ValueError:
        raise Refused(source, 'it sent a web page instead of results, usually a check for robots') from None


NEXT_ROUTE = {
    'Openverse': 'python3 assets.py art "<subject>" for public-domain paintings and drawings',
    'The Met': 'python3 assets.py images "<one or two nouns>" for photographs',
}


def explain(error, source):
    return (f'{error} Do not repeat the search in a loop; it may take a day to open again.\n'
            'Take the next route instead: a picture the person supplied, the image tool of your host, '
            f'{NEXT_ROUTE.get(source, "another source")}, or no picture at all. A page led by its type and the '
            'working product looks better than a weak image.')


def slug(text, size=48):
    return re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-')[:size] or 'asset'


def manifest_path(out):
    return Path(out) / 'manifest.json'


def record(out, entries):
    path = manifest_path(out)
    existing = json.loads(path.read_text(encoding='utf-8')) if path.exists() else []
    known = {e['file'] for e in existing}
    existing += [e for e in entries if e['file'] not in known]
    path.write_text(json.dumps(existing, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    return path


def now():
    return datetime.now(timezone.utc).isoformat(timespec='seconds')


def ext_for(content_type, url):
    for key, ext in (('png', '.png'), ('webp', '.webp'), ('svg', '.svg'), ('gif', '.gif')):
        if key in content_type or url.lower().split('?')[0].endswith(ext):
            return ext
    return '.jpg'


def openverse(args):
    """Search results, a page at a time. Openverse gives visitors without an account 20 per page at most."""
    size = max(6, min(args.count * 3, 20))
    params = {'q': args.query, 'license': args.license, 'page_size': size, 'mature': 'false'}
    if args.orientation:
        params['aspect_ratio'] = {'landscape': 'wide', 'portrait': 'tall', 'square': 'square'}[args.orientation]
    if args.category:
        params['category'] = args.category
    for page in range(1, 4):
        found = ask(OPENVERSE + '?' + urlencode({**params, 'page': page}), 'Openverse')
        results = found.get('results', [])
        yield from results
        if len(results) < size or page >= (found.get('page_count') or 1):
            return


def cmd_images(args):
    out = Path(args.out); out.mkdir(parents=True, exist_ok=True)
    entries, refused, results = [], None, openverse(args)
    while len(entries) < args.count:
        try:
            item = next(results, None)
        except Refused as error:
            refused = error
            break
        if item is None:
            break
        if (item.get('width') or 0) < args.min_width:
            continue
        url = item.get('url')
        try:
            body, ctype = fetch(url)
        except Exception as error:  # a dead source is common; keep scouting
            print(f'skip {url}: {error}', file=sys.stderr)
            continue
        name = f"{slug(item.get('title') or args.query)}-{item['id'][:8]}{ext_for(ctype, url)}"
        (out / name).write_bytes(body)
        license_code = item.get('license', '')
        entries.append({
            'file': name, 'kind': 'photo' if item.get('category') == 'photograph' else 'image',
            'title': item.get('title'), 'creator': item.get('creator'), 'creator_url': item.get('creator_url'),
            'source_page': item.get('foreign_landing_url'), 'source_file': url, 'provider': item.get('provider'),
            'license': f"{license_code.upper()} {item.get('license_version') or ''}".strip(),
            'license_url': item.get('license_url') or LICENSE_URLS.get(license_code),
            'attribution': item.get('attribution'), 'width': item.get('width'), 'height': item.get('height'),
            'query': args.query, 'retrieved': now(),
            'notes': 'Verify the source page still shows this license before shipping.',
        })
        print(f"{name}  {item.get('width')}x{item.get('height')}  {license_code}  {item.get('foreign_landing_url')}")
    if refused and not entries:
        raise SystemExit(explain(refused, 'Openverse'))
    path = record(out, entries)
    print(f'{len(entries)} image(s) → {path}')
    if refused:
        print(f'{refused} Work with these.', file=sys.stderr)
    if not entries:
        print('Nothing usable. Openverse search is literal: use 1–2 concrete nouns ("vinyl", "portrait"), drop filters, '
              'lower --min-width, or allow attribution licenses with --license cc0,pdm,by.', file=sys.stderr)


def collection_license(prefix):
    try:
        data, _ = fetch(f'{ICONIFY}/collection?prefix={quote(prefix)}&info=true')
        info = json.loads(data).get('info', {})
        return (info.get('license') or {}).get('spdx') or ICON_SETS.get(prefix, 'unknown'), info.get('name', prefix)
    except Exception:
        return ICON_SETS.get(prefix, 'unknown'), prefix


def save_icons(names, out, size, color):
    out = Path(out); out.mkdir(parents=True, exist_ok=True)
    entries, licenses = [], {}
    for full in names:
        prefix, _, name = full.partition(':')
        if prefix not in ICON_SETS:
            print(f'skip {full}: set "{prefix}" is not in the permissive allowlist {sorted(ICON_SETS)}', file=sys.stderr)
            continue
        query = {'height': size} if size else {}
        if color:
            query['color'] = color
        svg, _ = fetch(f'{ICONIFY}/{prefix}/{name}.svg' + ('?' + urlencode(query) if query else ''))
        file = f'{prefix}-{name}.svg'
        (out / file).write_bytes(svg)
        if prefix not in licenses:
            licenses[prefix] = collection_license(prefix)
        spdx, set_name = licenses[prefix]
        entries.append({'file': file, 'kind': 'icon', 'title': full, 'creator': set_name,
                        'source_page': f'https://icon-sets.iconify.design/{prefix}/{name}/',
                        'license': spdx, 'retrieved': now()})
        print(f'{file}  {spdx}')
    return record(out, entries), len(entries)


def cmd_icons(args):
    sets = [args.set] if args.set else ['lucide', 'ph', 'tabler']
    params = {'query': args.query, 'limit': max(32, args.count), 'prefixes': ','.join(sets)}
    data, _ = fetch(f'{ICONIFY}/search?' + urlencode(params))
    found = json.loads(data).get('icons', [])[:args.count]
    if not found:
        print('No icons found; try a simpler noun or another set.'); return
    path, count = save_icons(found, args.out, args.size, args.color)
    print(f'{count} icon(s) → {path}')


def cmd_icon(args):
    path, count = save_icons(args.names, args.out, args.size, args.color)
    print(f'{count} icon(s) → {path}')


def generate_openai(prompt, size, model, quality, background):
    key = os.environ.get('OPENAI_API_KEY')
    if not key:
        raise SystemExit('OPENAI_API_KEY is not set.')
    body = {'model': model or 'gpt-image-1', 'prompt': prompt, 'size': size, 'n': 1}
    if quality:
        body['quality'] = quality
    if background:
        body['background'] = background
    data, _ = fetch('https://api.openai.com/v1/images/generations', json.dumps(body).encode(),
                    {'Authorization': f'Bearer {key}', 'Content-Type': 'application/json'})
    item = json.loads(data)['data'][0]
    if 'b64_json' in item:
        return base64.b64decode(item['b64_json']), '.png', body['model']
    return fetch(item['url'])[0], '.png', body['model']


def generate_gemini(prompt, size, model, quality, background):
    key = os.environ.get('GEMINI_API_KEY') or os.environ.get('GOOGLE_API_KEY')
    if not key:
        raise SystemExit('GEMINI_API_KEY (or GOOGLE_API_KEY) is not set.')
    model = model or 'gemini-2.5-flash-image'
    hint = f' Aspect ratio {size}.' if size else ''
    body = {'contents': [{'parts': [{'text': prompt + hint}]}]}
    data, _ = fetch(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
                    json.dumps(body).encode(), {'x-goog-api-key': key, 'Content-Type': 'application/json'})
    for candidate in json.loads(data).get('candidates', []):
        for part in candidate.get('content', {}).get('parts', []):
            inline = part.get('inlineData') or part.get('inline_data')
            if inline:
                mime = inline.get('mimeType') or inline.get('mime_type') or 'image/png'
                return base64.b64decode(inline['data']), '.' + mime.split('/')[-1].replace('jpeg', 'jpg'), model
    raise SystemExit('Gemini returned no image; check the model name and prompt policy.')


def cmd_generate(args):
    provider = args.provider or ('openai' if os.environ.get('OPENAI_API_KEY') else
                                 'gemini' if os.environ.get('GEMINI_API_KEY') or os.environ.get('GOOGLE_API_KEY') else None)
    if not provider:
        raise SystemExit('No image provider key found (OPENAI_API_KEY or GEMINI_API_KEY). Use the host image tool if it has one, '
                         'or source a license-free image with the images command.')
    if args.dry_run:
        print(json.dumps({'provider': provider, 'prompt': args.prompt, 'size': args.size, 'model': args.model}, indent=2)); return
    out = Path(args.out); out.mkdir(parents=True, exist_ok=True)
    make = generate_openai if provider == 'openai' else generate_gemini
    image, ext, model = make(args.prompt, args.size, args.model, args.quality, args.background)
    name = f'{args.name or slug(args.prompt)}{ext}'
    (out / name).write_bytes(image)
    path = record(out, [{'file': name, 'kind': 'generated', 'provider': provider, 'model': model, 'prompt': args.prompt,
                         'size': args.size, 'license': 'Generated; check the provider terms for commercial use',
                         'retrieved': now()}])
    print(f'{name} → {path}')


def cmd_sheet(args):
    out = Path(args.out)
    entries = json.loads(manifest_path(out).read_text(encoding='utf-8'))
    cells = []
    for e in entries:
        meta = ' · '.join(str(x) for x in (e.get('kind'), e.get('license'), e.get('creator')) if x)
        cells.append(f'<figure><img src="{html.escape(e["file"])}" loading="lazy"><figcaption><b>{html.escape(e["file"])}</b>'
                     f'<span>{html.escape(meta)}</span></figcaption></figure>')
    page = ('<!doctype html><meta charset="utf-8"><title>Asset candidates</title><style>'
            'body{margin:24px;font:13px/20px system-ui;background:#f6f6f7;color:#1a1a1a}'
            'main{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px}'
            'figure{margin:0;background:#fff;border-radius:12px;padding:8px;box-shadow:0 0 0 1px #0000000f}'
            'img{width:100%;aspect-ratio:4/3;object-fit:contain;background:#eee;border-radius:6px;display:block}'
            'figcaption{display:grid;gap:2px;padding:8px 4px 4px}span{color:#666}</style><main>' + ''.join(cells) + '</main>')
    target = out / 'contact.html'
    target.write_text(page, encoding='utf-8')
    print(target)


MET = 'https://collectionapi.metmuseum.org/public/collection/v1.1'
MET_OBJECTS = 'https://collectionapi.metmuseum.org/public/collection/v1/objects'


def met(path):
    """One answer from the museum. Nothing when only this one is missing; Refused when it has stopped answering."""
    try:
        return ask(path, 'The Met')
    except Refused as error:
        if error.lasting:
            raise
        return {}


class Pictures:
    """Downloads from the museum. Three failures in a row mean it has stopped serving them."""
    failed = 0

    def get(self, url):
        try:
            answer = fetch(url)
        except Exception as error:
            self.failed += 1
            print(f'skip {url}: {error}', file=sys.stderr)
            if self.failed == 3:
                raise Refused('The Met', 'three pictures in a row did not arrive') from None
            return None, ''
        self.failed = 0
        return answer


def cmd_art(args):
    """Paintings, drawings and prints The Met has released as CC0: concept imagery without an image generator."""
    out = Path(args.out); out.mkdir(parents=True, exist_ok=True)
    params = {'q': args.query, 'hasImages': 'true', 'isPublicDomain': 'true', 'limit': min(args.count * 6, 60)}
    if args.medium:
        params['medium'] = args.medium
    entries, refused, pictures = [], None, Pictures()
    try:
        for oid in ask(MET + '/search?' + urlencode(params), 'The Met').get('objectIDs') or []:
            if len(entries) >= args.count:
                break
            obj = met(f'{MET_OBJECTS}/{oid}')
            url = obj.get('primaryImage')
            if not obj.get('isPublicDomain') or not url:
                continue
            body, ctype = pictures.get(url)
            if not body:
                continue
            name = f"{slug(obj.get('title') or args.query)}-{oid}{ext_for(ctype, url)}"
            (out / name).write_bytes(body)
            entries.append({
                'file': name, 'kind': 'artwork', 'title': obj.get('title'), 'creator': obj.get('artistDisplayName') or None,
                'date': obj.get('objectDate'), 'medium': obj.get('medium'), 'source_page': obj.get('objectURL'), 'source_file': url,
                'provider': 'The Metropolitan Museum of Art Open Access', 'license': 'CC0 1.0',
                'license_url': 'https://creativecommons.org/publicdomain/zero/1.0/', 'query': args.query, 'retrieved': now(),
                'notes': 'Public domain; credit is optional but kind. Crop and treat it as part of the identity.',
            })
            print(f"{name}  {obj.get('artistDisplayName') or 'unknown'}, {obj.get('objectDate')}  {obj.get('objectURL')}")
    except Refused as error:
        refused = error
        if not entries:
            raise SystemExit(explain(refused, 'The Met')) from None
    path = record(out, entries)
    print(f'{len(entries)} artwork(s) → {path}')
    if refused:
        print(f'{refused} Work with these.', file=sys.stderr)
    if not entries:
        print('Nothing usable. Search is by keyword: try the subject and the medium ("hands fresco", "coins engraving").', file=sys.stderr)


# Style families for art-set: one coherent look per page, like a photo series shot in one light.
ART_STYLES = {
    'impressionist': {'departments': [11, 1], 'artists': ['Monet', 'Van Gogh', 'Pissarro', 'Sisley', 'Renoir', 'Morisot', 'Corot', 'Courbet', 'Sargent', 'Cassatt', 'Cézanne', 'Boudin'], 'kinds': ('Paintings',), 'use': 'calm, warm, human: finance, wellness, hospitality, consumer apps'},
    'dutch': {'departments': [11], 'artists': ['Claesz', 'Heda', 'Kalf', 'Ruysch', 'Huysum', 'Vermeer', 'Hooch', 'Ruisdael', 'Hobbema', 'Cuyp'], 'kinds': ('Paintings',), 'use': 'food, craft, objects, interiors, retail'},
    'japanese': {'departments': [6], 'artists': ['Hokusai', 'Hiroshige', 'Hasui', 'Utamaro', 'Kuniyoshi', 'Yoshida'], 'kinds': ('Prints', 'Paintings'), 'use': 'precise, graphic, calm: software, tools, travel'},
    'drawings': {'departments': [9, 11], 'artists': ['Rembrandt', 'Degas', 'Seurat', 'Van Gogh', 'Ingres', 'Dürer', 'Piranesi', 'Constable'], 'kinds': ('Drawings', 'Prints'), 'use': 'quiet, editorial, architectural: studios, publishing, developer tools'},
    'american': {'departments': [1, 11], 'artists': ['Homer', 'Inness', 'Church', 'Bierstadt', 'Kensett', 'Sargent', 'Hassam', 'Twachtman', 'Whistler'], 'kinds': ('Paintings',), 'use': 'open landscapes and light: outdoors, travel, energy'},
    'photographs': {'departments': [19], 'artists': ['Stieglitz', 'Steichen', 'Atget', 'Emerson', 'Talbot', 'Evans', 'Strand', 'White'], 'kinds': ('Photographs',), 'use': 'documentary, black and white: culture, editorial, archives'},
}


def trim_frame(path, max_side):
    """Remove museum frames and scan borders: trim a uniform edge, then a small safety margin; resize."""
    try:
        from PIL import Image, ImageChops
    except ImportError:
        return False
    im = Image.open(path).convert('RGB')
    w, h = im.size
    inner = im.crop((int(w * .02), int(h * .02), int(w * .98), int(h * .98)))
    bg = Image.new('RGB', inner.size, inner.getpixel((0, 0)))
    diff = ImageChops.difference(inner, bg).convert('L').point(lambda v: 255 if v > 28 else 0)
    box = diff.getbbox()
    if box and (box[2] - box[0]) > inner.size[0] * .6 and (box[3] - box[1]) > inner.size[1] * .6:
        inner = inner.crop(box)
    w, h = inner.size
    inner = inner.crop((int(w * .025), int(h * .025), int(w * .975), int(h * .975)))
    inner.thumbnail((max_side, max_side))
    inner.save(path, quality=86)
    return True


def cmd_art_set(args):
    style = ART_STYLES[args.style]
    out = Path(args.out); out.mkdir(parents=True, exist_ok=True)
    subjects = [w for w in (args.subject or '').split() if w] or ['']
    want = args.count + 3  # a few extra, then drop the works that break the set's light and color
    entries, per_artist, seen, refused, pictures = [], {}, set(), None, Pictures()

    def full(artist):
        return len(entries) >= want or per_artist.get(artist, 0) >= args.per_artist

    def works():
        for artist in style['artists']:
            for subject in subjects:
                for dept in style['departments']:
                    if full(artist):
                        break
                    params = {'q': f'{artist} {subject}'.strip(), 'hasImages': 'true', 'isPublicDomain': 'true', 'departmentId': dept, 'limit': 12}
                    for oid in met(MET + '/search?' + urlencode(params)).get('objectIDs') or []:
                        if oid not in seen and not full(artist):
                            seen.add(oid)
                            yield artist, oid, met(f'{MET_OBJECTS}/{oid}')

    try:
        for artist, oid, obj in works():
            name_ok = artist.lower().split()[-1] in (obj.get('artistDisplayName') or '').lower()
            kind_ok = (obj.get('classification') or '') in style['kinds'] or any(k.lower() in (obj.get('objectName') or '').lower() for k in style['kinds'])
            url = obj.get('primaryImage')
            if not (obj.get('isPublicDomain') and url and name_ok and kind_ok):
                continue
            body, _ = pictures.get(url)
            if not body:
                continue
            name = f"{args.style}-{slug(obj.get('title') or 'work', 32)}-{oid}.jpg"
            (out / name).write_bytes(body)
            trim_frame(out / name, args.max_side)
            per_artist[artist] = per_artist.get(artist, 0) + 1
            entries.append({
                'file': name, 'kind': 'artwork', 'style': args.style, 'title': obj.get('title'), 'creator': obj.get('artistDisplayName'),
                'date': obj.get('objectDate'), 'medium': obj.get('medium'), 'source_page': obj.get('objectURL'), 'source_file': url,
                'provider': 'The Metropolitan Museum of Art Open Access', 'license': 'CC0 1.0',
                'license_url': 'https://creativecommons.org/publicdomain/zero/1.0/', 'retrieved': now(),
                'notes': 'Frame trimmed. Credit the paintings in the footer.',
            })
            print(f"{name}  {obj.get('artistDisplayName')}, {obj.get('objectDate')}")
    except Refused as error:
        refused = error
        if not entries:
            raise SystemExit(explain(refused, 'The Met')) from None
    if not entries:
        print(f'Nothing found for "{args.subject}" in this style. Use one or two plain nouns, or leave --subject out.', file=sys.stderr)
        return
    if len(entries) > args.count:
        entries = same_light(out, entries, args.count)
    path = record(out, entries)
    print(f"{len(entries)} {args.style} work(s) → {path}. Use: {style['use']}. Review them together (assets.py sheet --out {args.out}) and drop any that break the set.")
    if refused:
        print(f'{refused} Work with these.', file=sys.stderr)


def same_light(out, entries, count):
    """Keep the works closest to the set's own brightness and colour strength."""
    try:
        from PIL import Image, ImageStat
    except ImportError:
        return entries

    def tone(entry):
        stat = ImageStat.Stat(Image.open(out / entry['file']).convert('HSV').resize((64, 64)))
        return stat.mean[2] / 255, stat.mean[1] / 255

    def middle(values):
        return sorted(values)[len(values) // 2]

    tones = {e['file']: tone(e) for e in entries}
    light, strength = middle([t[0] for t in tones.values()]), middle([t[1] for t in tones.values()])
    ranked = sorted(entries, key=lambda e: abs(tones[e['file']][0] - light) * 2 + abs(tones[e['file']][1] - strength))
    for entry in ranked[count:]:
        (out / entry['file']).unlink(missing_ok=True)
        print(f"dropped {entry['file']} (breaks the set's light or color)")
    return ranked[:count]


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest='command', required=True)
    p = sub.add_parser('images'); p.add_argument('query'); p.add_argument('--count', type=int, default=6)
    p.add_argument('--license', default='cc0,pdm', help='Openverse license codes, e.g. cc0,pdm or cc0,pdm,by')
    p.add_argument('--orientation', choices=['landscape', 'portrait', 'square']); p.add_argument('--category', choices=['photograph', 'illustration', 'digitized_artwork'])
    p.add_argument('--min-width', type=int, default=800); p.add_argument('--out', default='assets/raw'); p.set_defaults(run=cmd_images)
    p = sub.add_parser('art'); p.add_argument('query'); p.add_argument('--count', type=int, default=6); p.add_argument('--medium')
    p.add_argument('--out', default='assets/art'); p.set_defaults(run=cmd_art)
    p = sub.add_parser('art-set'); p.add_argument('--style', choices=sorted(ART_STYLES), default='impressionist'); p.add_argument('--subject', default='')
    p.add_argument('--count', type=int, default=8); p.add_argument('--per-artist', type=int, default=2); p.add_argument('--max-side', type=int, default=1800)
    p.add_argument('--out', default='assets/art'); p.set_defaults(run=cmd_art_set)
    p = sub.add_parser('icons'); p.add_argument('query'); p.add_argument('--set', choices=sorted(ICON_SETS)); p.add_argument('--count', type=int, default=6)
    p.add_argument('--size', type=int); p.add_argument('--color'); p.add_argument('--out', default='assets/icons'); p.set_defaults(run=cmd_icons)
    p = sub.add_parser('icon'); p.add_argument('names', nargs='+'); p.add_argument('--size', type=int); p.add_argument('--color')
    p.add_argument('--out', default='assets/icons'); p.set_defaults(run=cmd_icon)
    p = sub.add_parser('generate'); p.add_argument('prompt'); p.add_argument('--provider', choices=['openai', 'gemini'])
    p.add_argument('--model'); p.add_argument('--size', default='1536x1024'); p.add_argument('--quality', choices=['low', 'medium', 'high'])
    p.add_argument('--background', choices=['transparent', 'opaque', 'auto']); p.add_argument('--name'); p.add_argument('--out', default='assets/gen')
    p.add_argument('--dry-run', action='store_true'); p.set_defaults(run=cmd_generate)
    p = sub.add_parser('sheet'); p.add_argument('--out', default='assets/raw'); p.set_defaults(run=cmd_sheet)
    args = parser.parse_args(argv)
    args.run(args)


if __name__ == '__main__':
    main()
