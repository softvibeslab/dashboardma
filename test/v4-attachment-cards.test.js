import test from 'node:test';
import assert from 'node:assert/strict';
import {renderSourceContext,canonicalSourceUrl} from '../public/onboarding-v4/context.js';

const org='https://dev.azure.com/MobileappsAmerica',project='agileNestCorp';
const url=id=>`${org}/_apis/wit/attachments/00000000-0000-4000-8000-${String(id).padStart(12,'0')}`;
const item=(id,names)=>({id,rev:3,webUrl:`${org}/${project}/_workitems/edit/${id}`,fields:{'System.Title':`Item sintético ${id}`,'System.TeamProject':project},comments:{status:'read',items:[{id:1,text:'Se mencionó absent.xlsx, pero no es un adjunto vigente.'}]},attachments:names.map((name,i)=>({name,url:url(id*10+i),status:name.endsWith('.md')?'extracted':'metadata-only',text:name.endsWith('.md')?'# Prueba\nSELECT 1 WHERE 2 < 3;\n<script>not executed</script>':undefined})),relations:names.map((name,i)=>({rel:'AttachedFile',url:url(id*10+i),attributes:{name}}))});
const fixture=()=>({id:'00000000-0000-4000-8000-000000000001',sourceSnapshots:[{id:'source/one',kind:'azure',version:3,snapshot:{organization:org,project,root:item(8101,['guide.md','plan.pdf','rules.sql']),children:[item(8102,['tests.xlsx','photo.png','code.svg'])]}}]});

test('attachment cards offer scoped preview and download actions with the precise parent or child origin',()=>{
 const c=fixture(),before=JSON.stringify(c),html=renderSourceContext(c);
 assert.equal((html.match(/data-attachment-action="preview"/g)||[]).length,4,'MD, PDF, SQL and PNG offer a preview');
 assert.equal((html.match(/data-attachment-action="download"/g)||[]).length,6,'all referenced files offer their original');
 assert.match(html,/data-source-id="source\/one"/);
 assert.match(html,/data-item-id="8102" data-attachment-index="0"/);
 assert.match(html,/href="https:\/\/dev.azure.com\/MobileappsAmerica\/agileNestCorp\/_workitems\/edit\/8102"[^>]*>Abrir origen en Azure/);
 assert.match(html,/Excel/);assert.match(html,/Sin vista previa en V4/);
 assert.equal(JSON.stringify(c),before,'presentation leaves the source snapshot unchanged');
});

test('extracted attachment text remains literal and is clearly separate from original preview',()=>{
 const html=renderSourceContext(fixture());
 assert.match(html,/SELECT 1 WHERE 2 &lt; 3;/);
 assert.match(html,/&lt;script&gt;not executed&lt;\/script&gt;/);
 assert.doesNotMatch(html,/<script>not executed/);
 assert.match(html,/data-attachment-action="extracted"/);
 assert.match(html,/Ver un archivo no cambia su estado de lectura/);
});

test('untrusted URLs and text mentions never become attachment actions or external links',()=>{
 const c=fixture(),root=c.sourceSnapshots[0].snapshot.root;
 root.attachments[0].url='https://evil.invalid/guide.md';
 root.attachments[1].url='javascript:alert(1)';
 const html=renderSourceContext(c);
 assert.equal((html.match(/data-attachment-action="preview"/g)||[]).length,2);
 assert.equal((html.match(/data-attachment-action="download"/g)||[]).length,4);
 assert.doesNotMatch(html,/href="(?:javascript:|https:\/\/evil\.invalid)/);
 assert.match(html,/Original no disponible en este snapshot/);
 assert.doesNotMatch(html,/data-attachment-action[^>]*absent\.xlsx/);
});

test('child Azure origin requires the same bound project and exact work item URL',()=>{
 const s=fixture().sourceSnapshots[0].snapshot,child=s.children[0];
 assert.equal(canonicalSourceUrl(s,child),child.webUrl);
 child.webUrl='https://evil.invalid';assert.equal(canonicalSourceUrl(s,child),'');
 child.webUrl=s.root.webUrl;assert.equal(canonicalSourceUrl(s,child),'');
});

test('download filename uses the server UTF-8 name and sanitizes malformed fallback names',async()=>{
 const viewer=await import('../public/onboarding-v4/attachment-viewer.js');
 assert.equal(viewer.downloadFileName?.("attachment; filename=\"safe.xlsx\"; filename*=UTF-8''pruebas%20%C3%B1.xlsx",'evil\u202e.exe'),'pruebas ñ.xlsx');
 assert.equal(viewer.downloadFileName?.('attachment; filename*=UTF-8\'\'%ZZ','../bad\u202e.docx'),'bad_.docx');
 assert.equal([...viewer.downloadFileName?.('', '😀'.repeat(181)+'.txt')||''].length,180);
});
