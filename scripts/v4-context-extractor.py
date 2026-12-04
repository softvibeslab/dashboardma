#!/usr/bin/env python3
"""Bounded V4 extraction over a private Unix socket. No network/file paths from clients."""
import argparse
import csv
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import time
import zipfile
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from http.server import BaseHTTPRequestHandler, HTTPServer
from socketserver import ThreadingMixIn

MAX_BYTES = 20 * 1024 * 1024
MAX_TEXT_BYTES = 2 * 1024 * 1024
MAX_CHARS = 500000
MAX_FRAGMENTS = 800
UUID = re.compile(r'^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
CONFIG = {'version': '1', 'textBytes': MAX_TEXT_BYTES, 'characters': MAX_CHARS, 'fragments': MAX_FRAGMENTS, 'pdfPages': 200, 'ocrPages': 50, 'ocrPixels': 20000000, 'languages': ['eng', 'spa']}
EXTRACTOR = {'id': 'v4-native-context', 'version': '1', 'configHash': hashlib.sha256(json.dumps({'configuration':CONFIG,'implementationHash':hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}, sort_keys=True, separators=(',', ':')).encode()).hexdigest()}
SEMAPHORE = threading.BoundedSemaphore(1)

class Unsupported(Exception):
    pass

class Budget:
    def __init__(self, progress):
        self.started = time.monotonic()
        self.ocr_seconds = 0
        self.progress = progress
        self.fragments = []
        self.chars = 0
        self.text_bytes = 0
        self.limits = []
        self.coverage = {'unit': 'character', 'discoveredUnits': None, 'processedUnits': 0, 'omittedUnits': None, 'limitations': self.limits, 'ocr': {'engineId': None, 'engineVersion': None, 'configuredLanguages': [], 'processedUnits': 0, 'failedUnits': 0, 'omittedUnits': 0, 'units': []}}
    def remaining(self):
        return max(0, 180 - (time.monotonic() - self.started))
    def limit(self, text):
        if text not in self.limits:
            self.limits.append(text)
    def add(self, text, kind, label, start=None, end=None, box=None, ocr=None):
        if not isinstance(text, str) or not text.strip():
            return False
        text = text.replace('\x00', '')
        kept = False
        offset = 0
        while offset < len(text):
            if self.remaining() <= 0 or len(self.fragments) >= MAX_FRAGMENTS or self.chars >= MAX_CHARS or self.text_bytes >= MAX_TEXT_BYTES:
                self.limit('Texto parcial: se alcanzó el presupuesto de extracción.');break
            piece = text[offset:offset + min(2000, MAX_CHARS - self.chars)]
            # Consumers validate JS UTF-16 length; never split a Unicode code point.
            while len(piece.encode('utf-16-le')) // 2 > 2000:
                piece = piece[:-1]
            while piece and self.text_bytes + len(piece.encode()) > MAX_TEXT_BYTES:
                piece = piece[:-1]
            if not piece:
                self.limit('Texto parcial: se alcanzó el presupuesto de extracción.');break
            loc = {'kind': kind, 'label': label, 'start': start, 'end': end, 'box': box}
            if kind == 'lines':
                loc['start'] = (start or 0) + offset
                loc['end'] = loc['start'] + len(piece)
                first_line = 1 + text[:offset].count('\n')
                last_line = first_line + piece.rstrip('\n').count('\n')
                loc['label'] = f'Líneas {first_line}–{last_line}; caracteres {loc["start"]}–{loc["end"]}'
            self.fragments.append({'text': piece, 'locator': loc, 'ocrUnitOrdinal': ocr})
            self.chars += len(piece);self.text_bytes += len(piece.encode());offset += len(piece);kept = True
        return kept
    def finish(self, media_type):
        c = self.coverage
        if c['discoveredUnits'] is not None:
            c['omittedUnits'] = max(0, c['discoveredUnits'] - c['processedUnits'])
            if c['omittedUnits']:
                self.limit('Hay unidades no procesadas; consulta la cobertura por fuente.')
        status = 'partial' if self.limits else 'ready'
        if not self.fragments:
            status = 'unsupported'
            self.limit('No se obtuvo texto legible; el original no se considera leído por Hermes.')
        return {'status': status, 'mediaType': media_type, 'extractor': EXTRACTOR, 'fragments': self.fragments, 'coverage': c, 'errorCode': 'context-unreadable' if status == 'unsupported' else None}


def tool(args, timeout, maximum=4 * 1024 * 1024):
    if timeout <= 0:
        raise TimeoutError('budget')
    env = {key: os.environ[key] for key in ('PATH', 'TESSDATA_PREFIX', 'LANG') if key in os.environ}
    # Files cap subprocess output; pipes would buffer unbounded malformed-document output.
    with tempfile.TemporaryFile() as output, tempfile.TemporaryFile() as stderr:
        result = subprocess.run(args, stdout=output, stderr=stderr, timeout=timeout, env=env, check=False)
        if result.returncode:
            raise Unsupported('El formato está cifrado, dañado o no pudo procesarse.')
        if output.tell() > maximum:
            raise Unsupported('La salida del extractor supera el límite de seguridad.')
        output.seek(0)
        return output.read()


def checked_original(request):
    if not isinstance(request, dict) or set(request) != {'caseId', 'fileId', 'version', 'name', 'originalHash'}:
        raise Unsupported('Solicitud del extractor inválida.')
    if not all(UUID.fullmatch(str(request[k])) for k in ('caseId', 'fileId')) or not isinstance(request['version'], int) or not 1 <= request['version'] <= 60:
        raise Unsupported('Identidad del archivo inválida.')
    if not isinstance(request['name'], str) or len(request['name']) > 300 or not re.fullmatch(r'[a-f0-9]{64}', str(request['originalHash'])):
        raise Unsupported('Metadatos del archivo inválidos.')
    root = Path(os.environ.get('V4_DATA_DIR', '/data'))
    parts = ['context-files', request['caseId'], request['fileId'], str(request['version']), 'original']
    current = root
    if root.is_symlink():
        raise Unsupported('Directorio inválido.')
    for part in parts:
        current = current / part
        if current.is_symlink():
            raise Unsupported('Ruta no admitida.')
    if not current.is_file() or not 0 < current.stat().st_size <= MAX_BYTES:
        raise Unsupported('Archivo ausente o fuera del límite.')
    data = current.read_bytes()
    if hashlib.sha256(data).hexdigest() != request['originalHash']:
        raise Unsupported('La huella del original no coincide.')
    return current, data


def xml(data):
    if b'<!DOCTYPE' in data.upper() or b'<!ENTITY' in data.upper():
        raise Unsupported('XML con entidades no admitido.')
    return ET.fromstring(data)


def checked_zip(data):
    z = zipfile.ZipFile(io.BytesIO(data))
    entries = z.infolist()
    if len(entries) > 2000 or sum(e.file_size for e in entries) > 80 * 1024 * 1024:
        raise Unsupported('El paquete Office excede el límite descomprimido.')
    for e in entries:
        p = PurePosixPath(e.filename)
        if e.flag_bits & 1 or p.is_absolute() or '..' in p.parts or '\\' in e.filename or (e.external_attr >> 16) & 0o170000 == 0o120000:
            raise Unsupported('Entrada de paquete no admitida.')
    if len({e.filename for e in entries}) != len(entries):
        raise Unsupported('Entradas duplicadas en paquete.')
    if any('vbaproject' in e.filename.lower() or 'vbaData' in e.filename for e in entries):
        raise Unsupported('Los archivos Office con macros no están admitidos.')
    if '[Content_Types].xml' in z.namelist() and b'macroenabled' in z.read('[Content_Types].xml').lower():
        raise Unsupported('Los archivos Office con macros no están admitidos.')
    return z


def docx(data, b):
    z = checked_zip(data)
    if 'word/document.xml' not in z.namelist():
        raise Unsupported('El archivo no contiene un DOCX válido.')
    ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
    body = xml(z.read('word/document.xml')).find('w:body', ns)
    if body is None:
        raise Unsupported('DOCX sin cuerpo.')
    items = list(body);b.coverage.update(unit='paragraph', discoveredUnits=len(items))
    for i, element in enumerate(items, 1):
        if element.tag.endswith('}tbl'):
            for row_index, row in enumerate(element.findall('w:tr', ns), 1):
                cells = [' '.join(t.text or '' for t in cell.findall('.//w:t', ns)) for cell in row.findall('w:tc', ns)]
                b.add(' | '.join(cells), 'docx-table', f'Tabla {i}, fila {row_index}', row_index, row_index)
        else:
            b.add(' '.join(t.text or '' for t in element.findall('.//w:t', ns)), 'docx-paragraph', f'Párrafo {i}', i, i)
        b.coverage['processedUnits'] += 1
        if b.remaining() <= 0:
            break
    if any(name.startswith('word/media/') or re.match(r'word/(header|footer)', name) for name in z.namelist()):
        b.limit('Imágenes, encabezados o pies de DOCX inventariados; no extraídos.')
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'


def xlsx(data, b):
    z = checked_zip(data);names = set(z.namelist())
    if 'xl/workbook.xml' not in names or 'xl/_rels/workbook.xml.rels' not in names:
        raise Unsupported('El archivo no contiene un XLSX válido.')
    ns = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    relationships = {}
    for rel in xml(z.read('xl/_rels/workbook.xml.rels')):
        if rel.attrib.get('TargetMode') == 'External':
            b.limit('Relaciones externas de XLSX no consultadas.');continue
        target = rel.attrib.get('Target', '')
        p = PurePosixPath(target)
        if '..' in p.parts or '\\' in target:
            raise Unsupported('Ruta de hoja inválida.')
        relationships[rel.attrib.get('Id')] = target.lstrip('/') if target.startswith('/') else 'xl/' + target
    shared = []
    if 'xl/sharedStrings.xml' in names:
        shared = [''.join(e.text or '' for e in si.findall('.//s:t', ns)) for si in xml(z.read('xl/sharedStrings.xml'))]
    sheets = xml(z.read('xl/workbook.xml')).findall('s:sheets/s:sheet', ns)
    if len(sheets) > 20:
        b.limit('XLSX parcial: máximo veinte hojas.')
    b.coverage.update(unit='cell', discoveredUnits=None)
    count = 0
    for sheet in sheets[:20]:
        target = relationships.get(sheet.attrib.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'))
        if target not in names:
            b.limit('Una hoja XLSX no pudo resolverse.');continue
        root = xml(z.read(target))
        for cell in root.findall('.//s:sheetData/s:row/s:c', ns):
            count += 1
            if count > 50000 or b.remaining() <= 0:
                b.limit('XLSX parcial: límite de celdas o tiempo.');return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            value = cell.findtext('s:v', default='', namespaces=ns)
            if cell.attrib.get('t') == 's':
                try:value = shared[int(value)]
                except (ValueError, IndexError):b.limit('Una celda no pudo interpretarse.');continue
            elif cell.attrib.get('t') == 'inlineStr':
                value = ''.join(t.text or '' for t in cell.findall('.//s:t', ns))
            formula = cell.findtext('s:f', default='', namespaces=ns)
            text = (f'Fórmula (sin ejecutar): {formula}; valor guardado: {value}' if formula else value)
            b.add(text, 'xlsx-range', f"{sheet.attrib.get('name', 'Hoja')}!{cell.attrib.get('r', '?')}", count, count)
            b.coverage['processedUnits'] += 1
    if len(sheets) <= 20:
        b.coverage['discoveredUnits'] = count
    if any(n.startswith('xl/media/') or n.startswith('xl/externalLinks/') for n in names):
        b.limit('Imágenes o enlaces externos de XLSX no extraídos.')
    return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'


class ReadableHTML(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True);self.skip = 0;self.parts = []
    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style', 'head', 'template', 'noscript', 'iframe', 'svg'):
            self.skip += 1
        elif tag in ('p', 'div', 'br', 'li', 'h1', 'h2', 'h3', 'tr', 'section') and not self.skip:
            self.parts.append('\n')
    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'head', 'template', 'noscript', 'iframe', 'svg') and self.skip:
            self.skip -= 1
        elif tag in ('p', 'div', 'li', 'h1', 'h2', 'h3', 'tr') and not self.skip:
            self.parts.append('\n')
    def handle_data(self, data):
        if not self.skip:self.parts.append(data)


def text_document(data, extension, b):
    text = data.decode('utf-8', errors='strict')
    if '\x00' in text:
        raise Unsupported('El archivo no es texto UTF-8 legible.')
    b.coverage.update(unit='character', discoveredUnits=len(text))
    if extension in ('html', 'htm'):
        parser = ReadableHTML();parser.feed(text)
        lines = [re.sub(r'\s+', ' ', p).strip() for p in ''.join(parser.parts).splitlines()]
        body = '\n'.join(line for line in lines if line)
        if len(re.sub(r'\W', '', body)) < 3:
            raise Unsupported('La página no tiene texto legible sin ejecutar JavaScript.')
        b.add(body, 'html-block', 'Cuerpo HTML capturado', 0, len(body))
        b.coverage.update(discoveredUnits=len(body), processedUnits=min(len(body), b.chars));return 'text/html'
    if extension == 'json':
        value = json.loads(text)
        pretty = json.dumps(value, ensure_ascii=False, indent=2)
        b.add(pretty, 'json-pointer', '/', 0, len(pretty));b.coverage['processedUnits'] = len(text) if b.chars == len(pretty) else 0;return 'application/json'
    if extension == 'csv':
        try:dialect = csv.Sniffer().sniff(text[:8192])
        except csv.Error:dialect = csv.excel
        rows = csv.reader(io.StringIO(text), dialect);count = 0;cells = 0
        for count, row in enumerate(rows, 1):
            b.add(' | '.join(row), 'csv-cells', f'Registro {count}, columnas 1–{len(row)}', count, count)
            cells += len(row)
            if len(b.fragments) >= MAX_FRAGMENTS or b.chars >= MAX_CHARS or b.text_bytes >= MAX_TEXT_BYTES:
                b.limit('CSV parcial: se alcanzó el límite de fragmentos/texto.');break
        b.coverage.update(unit='cell', discoveredUnits=None, processedUnits=cells);return 'text/csv'
    b.add(text, 'lines', 'Texto, líneas desde 1', 0, len(text));b.coverage['processedUnits'] = b.chars;return 'text/plain'


def ocr_image(image_file, b, ordinal, kind, label, timeout):
    from PIL import Image
    with Image.open(image_file) as image:
        width, height = image.size
        if width * height > 20000000:
            raise Unsupported('La imagen supera veinte megapíxeles.')
        if getattr(image, 'n_frames', 1) != 1:
            raise Unsupported('Solo imágenes estáticas; animación no admitida.')
    start = time.monotonic()
    try:
        raw = tool(['tesseract', str(image_file), 'stdout', '-l', 'eng+spa', '-c', 'tessedit_create_tsv=1'], min(timeout, b.remaining()), 8 * 1024 * 1024)
    finally:
        b.ocr_seconds += time.monotonic() - start
    rows = list(csv.DictReader(io.StringIO(raw.decode('utf8', errors='strict')), delimiter='\t'))
    words = [row for row in rows if row.get('text', '').strip() and row.get('level') == '5']
    confidence = []
    lines = {}
    for row in words:
        key = (row.get('block_num'), row.get('par_num'), row.get('line_num'))
        lines.setdefault(key, []).append(row)
        try:
            c = float(row['conf'])
            if 0 <= c <= 100:confidence.append(c)
        except (ValueError, KeyError):pass
    for line in lines.values():
        x = min(int(w['left']) for w in line);y = min(int(w['top']) for w in line)
        right = max(int(w['left']) + int(w['width']) for w in line);bottom = max(int(w['top']) + int(w['height']) for w in line)
        box = {'x': x, 'y': y, 'width': right-x, 'height': bottom-y, 'imageWidth': width, 'imageHeight': height}
        b.add(' '.join(w['text'] for w in line), kind, label, ordinal, ordinal, box, ordinal)
    return {'ordinal': ordinal, 'method': 'ocr', 'status': 'read' if words else 'no-text', 'language': None, 'confidence': {'value': sum(confidence)/len(confidence), 'min': 0, 'max': 100, 'metric': 'mean_word_confidence'} if confidence else None}


def setup_ocr(b):
    b.coverage['ocr'].update(engineId='tesseract', engineVersion=tool(['tesseract', '--version'], 3).decode().splitlines()[0][:120], configuredLanguages=['eng', 'spa'])


def pdf(original, b):
    info = tool(['pdfinfo', str(original)], min(10, b.remaining()), 32000).decode(errors='replace')
    match = re.search(r'^Pages:\s+(\d+)', info, re.M)
    if not match:raise Unsupported('PDF sin páginas verificables.')
    count = int(match.group(1));b.coverage.update(unit='page', discoveredUnits=count)
    limit = min(200, count)
    # One page at a time bounds native output and permits accurate partial coverage.
    with tempfile.TemporaryDirectory(prefix='v4-ocr-') as temp:
        native_started = time.monotonic();ocr_count = 0
        for page in range(1, limit + 1):
            if b.remaining() <= 0:break
            b.progress({'stage': 'extracting', 'processedUnits': page-1, 'totalUnits': count})
            ocr_attempted = False
            try:
                remaining_native = max(0, 60 - (time.monotonic()-native_started-b.ocr_seconds))
                text = tool(['pdftotext', '-layout', '-f', str(page), '-l', str(page), str(original), '-'], min(remaining_native, b.remaining()), 2*1024*1024).decode('utf8', errors='strict').replace('\f', '').strip()
                if len(re.sub(r'\W', '', text)) >= 20:
                    b.add(text, 'pdf-page', f'Página {page}', page, page)
                    b.coverage['ocr']['units'].append({'ordinal':page,'method':'native','status':'read','language':None,'confidence':None})
                else:
                    if ocr_count >= 50 or b.ocr_seconds >= 120:
                        if text:b.add(text, 'pdf-page', f'Página {page}, texto nativo parcial', page, page)
                        b.coverage['ocr']['omittedUnits'] += 1;b.limit('OCR parcial: límite de páginas o tiempo.');continue
                    if not b.coverage['ocr']['engineId']:setup_ocr(b)
                    ocr_attempted = True
                    b.progress({'stage': 'ocr', 'processedUnits': page-1, 'totalUnits': count})
                    prefix = Path(temp) / ('page-' + str(page))
                    raster_start = time.monotonic()
                    try:
                        tool(['pdftoppm', '-f', str(page), '-l', str(page), '-singlefile', '-scale-to', '4000', '-png', str(original), str(prefix)], min(30, 120-b.ocr_seconds, b.remaining()), 1000)
                    finally:
                        b.ocr_seconds += time.monotonic()-raster_start
                    unit = ocr_image(str(prefix)+'.png', b, page, 'pdf-page', f'Página {page}, OCR', 120-b.ocr_seconds)
                    Path(str(prefix)+'.png').unlink(missing_ok=True);ocr_count += 1;b.coverage['ocr']['units'].append(unit)
                    if unit['status'] != 'read':b.limit(f'Página {page}: OCR sin texto legible.')
                    b.coverage['ocr']['processedUnits'] += 1
                b.coverage['processedUnits'] += 1
            except (Unsupported, TimeoutError, subprocess.TimeoutExpired, FileNotFoundError):
                if ocr_attempted:b.coverage['ocr']['failedUnits'] += 1
                b.coverage['ocr']['units'].append({'ordinal':page,'method':'ocr' if ocr_attempted else 'native','status':'failed','language':None,'confidence':None})
                b.limit(f'Página {page}: extracción u OCR no disponible o incompleto.')
        if count > 200:b.limit('PDF parcial: máximo doscientas páginas.')
    return 'application/pdf'


def extract(request, progress=lambda _event: None):
    b = Budget(progress);media_type = 'application/octet-stream'
    try:
        original, data = checked_original(request)
        extension = Path(request['name']).suffix.lower().lstrip('.')
        progress({'stage': 'extracting', 'processedUnits': 0, 'totalUnits': None})
        if extension == 'pdf':
            if not data.startswith(b'%PDF-'):raise Unsupported('Firma PDF inválida.')
            media_type = pdf(original, b)
        elif extension in ('png', 'jpg', 'jpeg', 'webp'):
            from PIL import Image
            with Image.open(io.BytesIO(data)) as image:
                expected = {'png':'PNG','jpg':'JPEG','jpeg':'JPEG','webp':'WEBP'}[extension]
                if image.format != expected:raise Unsupported('El contenido no coincide con el formato.')
            setup_ocr(b);b.coverage.update(unit='image', discoveredUnits=1)
            progress({'stage':'ocr','processedUnits':0,'totalUnits':1})
            unit = ocr_image(original, b, 1, 'ocr-image', 'Imagen 1, OCR', 120)
            b.coverage['ocr']['units'].append(unit);b.coverage['ocr']['processedUnits'] = 1;b.coverage['processedUnits'] = 1
            if unit['status'] != 'read':b.limit('OCR sin texto legible; no se interpreta el contenido visual.')
            media_type = {'png':'image/png','jpg':'image/jpeg','jpeg':'image/jpeg','webp':'image/webp'}[extension]
        elif extension == 'docx':media_type = docx(data, b)
        elif extension == 'xlsx':media_type = xlsx(data, b)
        elif extension in ('txt','md','sql','csv','json','html','htm'):media_type = text_document(data, extension, b)
        else:raise Unsupported('Formato no compatible con extracción.')
        return b.finish(media_type)
    except (Unsupported, UnicodeError, ValueError, ET.ParseError, zipfile.BadZipFile, OSError, csv.Error, subprocess.TimeoutExpired, TimeoutError, RecursionError) as error:
        b.limit(str(error)[:180] if isinstance(error, Unsupported) else 'Extracción no disponible: formato inválido o límite de operación.')
        return b.finish(media_type)


def capabilities():
    tools = {};available = True
    for command in ('pdftotext', 'pdftoppm', 'tesseract'):
        found = shutil.which(command)
        tools[command] = found is not None
        available &= found is not None
    languages = []
    if tools.get('tesseract'):
        try:languages = [line.strip() for line in tool(['tesseract','--list-langs'],3).decode().splitlines()[1:] if line.strip()]
        except Exception:pass
    try:
        import PIL
        tools['pillow'] = PIL.__version__
    except ImportError:tools['pillow'] = None;available = False
    available &= all(language in languages for language in ('eng', 'spa'))
    return {'available':bool(available),'version':'1','extractor':EXTRACTOR,'capabilities':{'pdf':bool(tools.get('pdftotext')),'docx':True,'xlsx':True,'text':True,'html':True,'ocr':bool(available),'languages':languages},'tools':tools}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):pass
    def do_GET(self):
        if self.path != '/health':self.send_error(404);return
        data = json.dumps(capabilities()).encode();self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
    def do_POST(self):
        if self.path != '/extract':self.send_error(404);return
        try:
            size = int(self.headers.get('Content-Length',0))
            if not 0 < size <= 2048:raise ValueError()
            request = json.loads(self.rfile.read(size))
        except Exception:self.send_error(400);return
        if not SEMAPHORE.acquire(blocking=False):self.send_error(409);return
        self.send_response(200);self.send_header('Content-Type','application/x-ndjson');self.end_headers()
        def emit(event):
            self.wfile.write((json.dumps(event,ensure_ascii=False,separators=(',',':'))+'\n').encode());self.wfile.flush()
        try:
            result = extract(request, lambda event: emit({'type':'progress',**event}))
            emit({'type':'result','result':result})
        except (BrokenPipeError, ConnectionResetError):pass
        finally:SEMAPHORE.release()


class UnixServer(ThreadingMixIn, HTTPServer):
    address_family = socket.AF_UNIX
    daemon_threads = True
    def server_bind(self):
        self.socket.bind(self.server_address)
        self.server_name = 'localhost'
        self.server_port = 0


def main():
    parser = argparse.ArgumentParser();parser.add_argument('--extract-json',action='store_true');parser.add_argument('--health',action='store_true');args = parser.parse_args()
    socket_path = os.environ.get('V4_CONTEXT_EXTRACTOR_SOCKET','/run/v4-extractor/extractor.sock')
    if args.extract_json:
        request = json.loads(sys.stdin.read(2049));print(json.dumps(extract(request),ensure_ascii=False));return
    if args.health:
        import http.client
        connection = http.client.HTTPConnection('localhost',timeout=5)
        connection.sock = socket.socket(socket.AF_UNIX,socket.SOCK_STREAM);connection.sock.settimeout(5);connection.sock.connect(socket_path)
        connection.request('GET','/health');response = connection.getresponse();data = json.loads(response.read());connection.close()
        sys.exit(0 if response.status==200 and data.get('available') else 1)
    target = Path(socket_path);target.parent.mkdir(parents=True,exist_ok=True)
    if target.exists():
        if not target.is_socket():raise RuntimeError('Invalid socket path')
        target.unlink()
    server = UnixServer(socket_path,Handler);os.chmod(socket_path,0o660);server.serve_forever()

if __name__ == '__main__':main()
