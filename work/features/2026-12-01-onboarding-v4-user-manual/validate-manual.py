"""Validate the delivered documentation, without contacting production."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit
from collections import Counter
import json
import re
import subprocess
import unicodedata
from pypdf import PdfReader

FEATURE = Path(__file__).resolve().parent
ROOT = FEATURE.parents[2]
WIKI = ROOT / 'docs/onboarding-v4/wiki'


class Document(HTMLParser):
    def __init__(self, markup):
        super().__init__()
        self.ids, self.links, self.blocks, self.stack = [], [], [], []
        self.article = False
        self.feed(markup)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            self.ids.append(attrs['id'])
        if tag in ('a', 'img'):
            self.links.append(attrs.get('href' if tag == 'a' else 'src', ''))
        if tag == 'article':
            self.article = True
        if self.article and tag in ('p', 'li', 'td', 'th', 'h2', 'h3', 'figcaption'):
            self.stack.append([tag, []])

    def handle_data(self, data):
        for _, parts in self.stack:
            parts.append(data)

    def handle_endtag(self, tag):
        if self.stack and self.stack[-1][0] == tag:
            _, parts = self.stack.pop()
            self.blocks.append(' '.join(parts))
        if tag == 'article':
            self.article = False


def norm(text):
    return ''.join(c for c in unicodedata.normalize('NFKC', text).lower() if c.isalnum())


cache = {}


def document(path):
    path = path.resolve()
    if path not in cache:
        markup = path.read_text() if path.suffix == '.html' else subprocess.check_output(['pandoc', str(path), '-t', 'html'], text=True)
        cache[path] = Document(markup)
    return cache[path]


files = [WIKI / 'user-manual.md', WIKI / 'user-manual.html', WIKI / 'user-guide.md', WIKI / 'technical-reference.md', WIKI / 'onboarding-equipo.md', WIKI / 'README.md', WIKI.parent / 'README.md', WIKI.parent / 'hermes-chat-operations.md']
errors, local_links, fragments = [], 0, 0
for path in files:
    parsed = document(path)
    for name, count in Counter(parsed.ids).items():
        if count > 1:
            errors.append(f'Duplicate ID: {path.name}#{name}')
    for link in parsed.links:
        url = urlsplit(link)
        if url.scheme or url.netloc:
            continue
        target = (path.parent / unquote(url.path)).resolve() if url.path else path
        local_links += 1
        if not target.exists():
            errors.append(f'Missing target: {path.name} -> {link}')
            continue
        if url.fragment and target.suffix in ('.html', '.md'):
            fragments += 1
            if unquote(url.fragment) not in document(target).ids:
                errors.append(f'Missing anchor: {path.name} -> {link}')

pdf = PdfReader(WIKI / 'user-manual.pdf')
page_text = [page.extract_text() for page in pdf.pages]
clean_text = '\n'.join(re.sub(r'Onboarding V4 · Manual de usuario y administración · 01 dic 2026\s*\d+\s*/\s*\d+', '', text) for text in page_text)
normalized = norm(clean_text)
blocks = document(WIKI / 'user-manual.html').blocks
missing = [block for block in blocks if norm(block) and norm(block) not in normalized]
if missing:
    errors.extend(f'Missing PDF content: {block[:150]}' for block in missing)
if len(pdf.pages) != 16:
    errors.append(f'Expected cover + 15 sections, found {len(pdf.pages)} pages')
for number, text in enumerate(page_text[1:], 1):
    if not text.lstrip().startswith(f'{number:02d}.'):
        errors.append(f'Page {number + 1} does not start at section {number:02d}')
report = {
    'documentsChecked': len(files),
    'localLinksChecked': local_links,
    'fragmentsChecked': fragments,
    'pdfPages': len(pdf.pages),
    'pdfTextBlocksChecked': len(blocks),
    'missingPdfBlocks': len(missing),
    'errors': errors,
}
(FEATURE / 'evidence/content-checks.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(report, ensure_ascii=False, indent=2))
raise SystemExit(1 if errors else 0)
