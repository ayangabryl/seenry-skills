"""Validate installable skills, markdown links & anchors, version uniformity, example calls, and motion runtime hashes; no network or library mutations."""
import hashlib
import importlib.util
import json
import re
import unicodedata
from pathlib import Path
import yaml
from jsonschema import Draft202012Validator

root = Path(__file__).resolve().parents[1]
SEMVER_RE = re.compile(r'^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$')
LINK_RE = re.compile(r'(?<!!)\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)')
HEADING_RE = re.compile(r'^#{1,6}\s+(.+?)\s*#*\s*$')
EXPLICIT_ID_RE = re.compile(r'\{#([a-zA-Z0-9_-]+)\}\s*$')
HTML_ID_RE = re.compile(r'<a\s+[^>]*(?:id|name)=["\']([^"\']+)["\']', re.I)


def strip_code(markdown: str) -> str:
    """Remove fenced code blocks and inline code spans so code examples never trigger false link checks."""
    out = []
    in_fence = False
    fence_char = ''
    for line in markdown.splitlines():
        stripped = line.lstrip()
        if not in_fence and (stripped.startswith('```') or stripped.startswith('~~~')):
            in_fence = True
            fence_char = stripped[:3]
            out.append('')
            continue
        if in_fence:
            if stripped.startswith(fence_char):
                in_fence = False
            out.append('')
            continue
        out.append(re.sub(r'`[^`]*`', '', line))
    return '\n'.join(out)


def github_slug(heading: str) -> str:
    """Match GitHub Flavored Markdown heading anchor generation."""
    text = EXPLICIT_ID_RE.sub('', heading).strip()
    # Unwrap inline markdown links/formatting inside headings
    text = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', text)
    text = re.sub(r'[*_~`]', '', text)
    text = unicodedata.normalize('NFKD', text).lower()
    # Keep unicode letters, numbers, spaces, hyphens, underscores (GitHub keeps underscores/hyphens and drops punctuation)
    cleaned = []
    for ch in text:
        cat = unicodedata.category(ch)
        if ch in (' ', '-', '_') or cat[0] in ('L', 'N'):
            cleaned.append(ch)
    slug = ''.join(cleaned).strip().replace(' ', '-')
    return slug


def extract_anchors(path: Path, cache: dict) -> set:
    resolved = path.resolve()
    if resolved in cache:
        return cache[resolved]
    raw = resolved.read_text(encoding='utf-8')
    anchors = set()
    counts = {}
    in_fence = False
    fence_char = ''
    for line in raw.splitlines():
        stripped = line.lstrip()
        if not in_fence and (stripped.startswith('```') or stripped.startswith('~~~')):
            in_fence = True
            fence_char = stripped[:3]
            continue
        if in_fence:
            if stripped.startswith(fence_char):
                in_fence = False
            continue
        for m in HTML_ID_RE.finditer(line):
            anchors.add(m.group(1).lower())
        hm = HEADING_RE.match(line)
        if hm:
            heading_text = hm.group(1)
            explicit = EXPLICIT_ID_RE.search(heading_text)
            if explicit:
                anchors.add(explicit.group(1).lower())
            base = github_slug(heading_text)
            if not base:
                continue
            n = counts.get(base, 0)
            counts[base] = n + 1
            anchors.add(base if n == 0 else f'{base}-{n}')
    cache[resolved] = anchors
    return anchors


def check_links(doc: Path, body: str, anchor_cache: dict) -> int:
    checked = 0
    for raw_link in LINK_RE.findall(strip_code(body)):
        if re.match(r'^(?:https?:|mailto:|tel:|data:)', raw_link, re.I):
            continue
        checked += 1
        if raw_link.startswith('#'):
            target = doc
            anchor = raw_link[1:]
        elif '#' in raw_link:
            rel, anchor = raw_link.split('#', 1)
            target = (doc.parent / rel).resolve()
        else:
            target = (doc.parent / raw_link).resolve()
            anchor = ''
        assert target.exists(), f'Missing reference: {doc.relative_to(root)} -> {raw_link}'
        if anchor:
            assert target.is_file(), f'Anchor target is not a file: {doc.relative_to(root)} -> {raw_link}'
            anchors = extract_anchors(target, anchor_cache)
            assert anchor.lower() in anchors, (
                f'Broken anchor: {doc.relative_to(root)} -> {raw_link} '
                f'(available in {target.relative_to(root)}: {sorted(anchors)[:8]})'
            )
    return checked


contract = json.loads((root / 'skills/seenry/references/mcp-tools.json').read_text(encoding='utf-8'))
tools = {t['name']: t for t in contract['tools']}
for tool in tools.values():
    Draft202012Validator.check_schema(tool['inputSchema'])

skills = {}
versions = {}
anchor_cache = {}
total_links = 0

for entry in sorted((root / 'skills').glob('*/SKILL.md')):
    text = entry.read_text(encoding='utf-8')
    parts = text.split('---', 2)
    assert len(parts) == 3 and not parts[0].strip(), f'{entry}: missing frontmatter'
    meta = yaml.safe_load(parts[1])
    name = entry.parent.name
    assert meta['name'] == name and re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', name), f'{entry}: invalid name'
    assert len(name) <= 64 and 1 <= len(meta['description']) <= 1024, f'{entry}: invalid description length'
    version = str((meta.get('metadata') or {}).get('version') or '').strip()
    assert SEMVER_RE.fullmatch(version), f'{entry}: missing or invalid metadata.version ({version!r})'
    versions[name] = version
    ui = yaml.safe_load((entry.parent / 'agents/openai.yaml').read_text(encoding='utf-8'))
    assert not ui.get('dependencies', {}).get('tools'), f'{entry}: core skills must work without mandatory MCP tools'
    total_links += check_links(entry, parts[2], anchor_cache)
    skills[name] = meta

unique_versions = sorted(set(versions.values()))
assert len(unique_versions) == 1, f'Non-uniform skill versions across SKILL.md files: {versions}'

# Verify installer NAMES & RETIRED stay in sync with canonical skills/.
spec = importlib.util.spec_from_file_location('seenry_install', root / 'scripts/install.py')
installer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(installer)
assert set(installer.NAMES) == set(skills.keys()), (
    f'scripts/install.py NAMES mismatch skills/: {sorted(installer.NAMES)} vs {sorted(skills.keys())}'
)
assert not (set(installer.RETIRED) & set(skills.keys())), (
    f'Retired skills still present under skills/: {sorted(set(installer.RETIRED) & set(skills.keys()))}'
)

assert json.loads((root / '.mcp.json').read_text(encoding='utf-8'))['mcpServers']['seenry']['url'] == contract['endpoint']
cases = json.loads((root / 'evals/scenarios.json').read_text(encoding='utf-8'))
calls = 0
for case in cases:
    assert all(name in skills for name in case['skills'])
    assert case['request'] and case['check']
    for call in case['calls']:
        assert call['name'] in tools
        Draft202012Validator(tools[call['name']]['inputSchema']).validate(call['arguments'])
        calls += 1
print(
    f'Validated {len(skills)} skills (uniform v{unique_versions[0]}), '
    f'{len(tools)} tool schemas and {calls} example calls in {len(cases)} scenarios.'
)

# Validate links AND anchors in every supporting markdown document under skills/.
for doc in sorted((root / 'skills').rglob('*.md')):
    if doc.name == 'SKILL.md':
        continue
    total_links += check_links(doc, doc.read_text(encoding='utf-8'), anchor_cache)

for directory in ('number-flow',):
    manifest_path = root / 'skills/seenry-motion/assets' / directory / 'manifest.json'
    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    for item in manifest['files']:
        path = (manifest_path.parent / item['file']).resolve()
        assert path.is_relative_to(manifest_path.parent.resolve()), item['file']
        assert hashlib.sha256(path.read_bytes()).hexdigest() == item['sha256'], item['file']

print(f'Verified {total_links} markdown links/anchors and bundled motion runtime hashes.')
