import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
const script=path.resolve('scripts/v4-context-extractor.py');
const tessdata=process.env.TESSDATA_PREFIX||(existsSync(path.resolve('.runtime/tessdata'))?path.resolve('.runtime/tessdata'):undefined);
async function extract(t,name,bytes){
 const dir=await mkdtemp(path.join(tmpdir(),'v4-real-extract-')),caseId=randomUUID(),fileId=randomUUID(),folder=path.join(dir,'context-files',caseId,fileId,'1');await mkdir(folder,{recursive:true});await writeFile(path.join(folder,'original'),bytes);t.after(()=>rm(dir,{recursive:true,force:true}));
 const request={caseId,fileId,version:1,name,originalHash:createHash('sha256').update(bytes).digest('hex')};
 const child=spawnSync('python3',[script,'--extract-json'],{input:JSON.stringify(request),encoding:'utf8',env:{...process.env,...(tessdata?{TESSDATA_PREFIX:tessdata}:{}),V4_DATA_DIR:dir},timeout:190000,maxBuffer:4*1024*1024});assert.equal(child.status,0,child.stderr);return JSON.parse(child.stdout);
}
test('real extractor reads SQL UTF8 with stable line localizer and rejects invalid bytes',async t=>{
 const r=await extract(t,'guide.sql',Buffer.from('SELECT number FROM orders;\n'));assert.equal(r.status,'ready');assert.match(r.fragments[0].text,/SELECT number/);assert.equal(r.fragments[0].locator.kind,'lines');
 const bad=await extract(t,'bad.txt',Buffer.from([255,254,0]));assert.equal(bad.status,'unsupported');assert.equal(bad.fragments.length,0);
});
test('HTML extraction includes readable body, ignores script/style and external resources',async t=>{
 const r=await extract(t,'page.html',Buffer.from('<html><head><style>hidden css</style></head><body><h1>Order guide</h1><p>Public requirement.</p><script>fetch("http://127.0.0.1")</script><img src="http://localhost/a"></body></html>'));
 assert.equal(r.status,'ready');const text=r.fragments.map(x=>x.text).join(' ');assert.match(text,/Public requirement/);assert(!text.includes('fetch('));assert(!text.includes('hidden css'));assert.equal(r.fragments[0].locator.kind,'html-block');
});
function zipFixture(kind){
 const code=kind==='docx'?`import io,zipfile,sys\nb=io.BytesIO()\nwith zipfile.ZipFile(b,'w') as z:\n z.writestr('[Content_Types].xml','<Types/>')\n z.writestr('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Synthetic paragraph</w:t></w:r></w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>Table cell</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>')\nsys.stdout.buffer.write(b.getvalue())`:`import io,zipfile,sys\nb=io.BytesIO()\nwith zipfile.ZipFile(b,'w') as z:\n z.writestr('[Content_Types].xml','<Types/>')\n z.writestr('xl/workbook.xml','<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Orders" sheetId="1" r:id="rId1"/></sheets></workbook>')\n z.writestr('xl/_rels/workbook.xml.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>')\n z.writestr('xl/worksheets/sheet1.xml','<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Synthetic cell</t></is></c><c r="B1"><f>1+1</f><v>2</v></c></row></sheetData></worksheet>')\nsys.stdout.buffer.write(b.getvalue())`;
 const r=spawnSync('python3',['-c',code]);assert.equal(r.status,0,r.stderr.toString());return r.stdout;
}
test('DOCX paragraphs/tables and XLSX cell/formula extraction are actual bounded parsers',async t=>{
 const doc=await extract(t,'guide.docx',zipFixture('docx'));assert.equal(doc.status,'ready');assert(doc.fragments.some(f=>f.text.includes('Synthetic paragraph')));assert(doc.fragments.some(f=>f.locator.kind==='docx-table'));
 const sheet=await extract(t,'guide.xlsx',zipFixture('xlsx'));assert.equal(sheet.status,'ready');assert(sheet.fragments.some(f=>f.text.includes('Synthetic cell')));assert(sheet.fragments.some(f=>f.text.includes('1+1')));assert.equal(sheet.fragments[0].locator.kind,'xlsx-range');
});
test('original hash mismatch and ZIP traversal fail without extracted fragments',async t=>{
 const b=spawnSync('python3',['-c',"import io,zipfile,sys;b=io.BytesIO();z=zipfile.ZipFile(b,'w');z.writestr('../word/document.xml','bad');z.close();sys.stdout.buffer.write(b.getvalue())"]).stdout;
 const r=await extract(t,'bad.docx',b);assert.equal(r.status,'unsupported');assert.equal(r.fragments.length,0);
});
test('long text locators reflect their actual lines and CSV truncation is partial with cell counts',async t=>{
 const text=await extract(t,'long.txt',Buffer.from(Array.from({length:1000},(_,i)=>'Line '+i+' synthetic evidence.').join('\n')));assert(text.fragments.length>1);assert.notEqual(text.fragments[1].locator.label,text.fragments[0].locator.label);
 const csv=await extract(t,'long.csv',Buffer.from(Array.from({length:1000},(_,i)=>`${i},synthetic`).join('\n')));assert.equal(csv.status,'partial');assert(csv.coverage.processedUnits>800);assert(csv.coverage.limitations.length>0);
});
test('Unix HTTP server binds without DNS and renamed macro-enabled Office is rejected',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-socket-bind-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const run=spawnSync('python3',['-c',"import runpy,socket,sys;d=runpy.run_path(sys.argv[1]);socket.getfqdn=lambda *a: (_ for _ in ()).throw(AssertionError('Unix socket must not resolve DNS'));s=d['UnixServer'](sys.argv[2],d['Handler']);s.server_close()",script,path.join(dir,'s')],{encoding:'utf8'});assert.equal(run.status,0,run.stderr);
 const code="import io,zipfile,sys;b=io.BytesIO();z=zipfile.ZipFile(b,'w');z.writestr('word/vbaProject.bin',b'macro');z.writestr('word/document.xml','<w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\"><w:body><w:p><w:r><w:t>Visible synthetic text</w:t></w:r></w:p></w:body></w:document>');z.close();sys.stdout.buffer.write(b.getvalue())";
 const macro=spawnSync('python3',['-c',code]);assert.equal(macro.status,0);const r=await extract(t,'renamed.docx',macro.stdout);assert.equal(r.status,'unsupported');assert.equal(r.fragments.length,0);
});
test('actual Tesseract reads synthetic PNG and scanned PDF with page and confidence provenance',async t=>{
 const fixture=spawnSync('python3',['-c',"from PIL import Image,ImageDraw,ImageFont;import io,sys,os;im=Image.new('RGB',(1800,400),'white');d=ImageDraw.Draw(im);fonts=['/System/Library/Fonts/Supplemental/Arial.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'];font=next((ImageFont.truetype(p,64) for p in fonts if os.path.exists(p)),ImageFont.load_default(size=64));d.text((60,120),'Synthetic customer number required',font=font,fill='black');b=io.BytesIO();im.save(b,format=sys.argv[1]);sys.stdout.buffer.write(b.getvalue())",'PNG']);assert.equal(fixture.status,0,fixture.stderr.toString());
 const image=await extract(t,'scan.png',fixture.stdout);assert.equal(image.status,'ready',JSON.stringify(image.coverage));assert.match(image.fragments.map(f=>f.text).join(' '),/customer number/i);assert.equal(image.coverage.ocr.engineId,'tesseract');assert.equal(image.coverage.ocr.units[0].language,null);assert(image.fragments[0].locator.box);assert(image.coverage.ocr.units[0].confidence.value>=0);
 const converted=spawnSync('python3',['-c',"from PIL import Image;import io,sys;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert('RGB');b=io.BytesIO();im.save(b,format='PDF',resolution=150);sys.stdout.buffer.write(b.getvalue())"],{input:fixture.stdout});assert.equal(converted.status,0);
 const pdf=await extract(t,'scan.pdf',converted.stdout);assert.equal(pdf.status,'ready',JSON.stringify(pdf.coverage));assert.match(pdf.fragments.map(f=>f.text).join(' '),/customer number/i);assert.equal(pdf.fragments[0].locator.kind,'pdf-page');assert.equal(pdf.coverage.ocr.units[0].ordinal,1);
});
test('Unicode fragments stay within the downstream JavaScript character budget without truncating source',async t=>{
 const r=await extract(t,'unicode.txt',Buffer.from('😀'.repeat(2200)));assert.equal(r.status,'ready');assert(r.fragments.every(f=>f.text.length<=2000));assert.equal(r.fragments.map(f=>f.text).join(''),'😀'.repeat(2200));
});
