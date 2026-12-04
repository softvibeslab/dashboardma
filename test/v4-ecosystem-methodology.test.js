import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,cp,readFile,writeFile,rm,symlink} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {tmpdir} from 'node:os';

const root=path.resolve('integrations/hermes/onboarding-v4/ecosystem');
const revision='a0d4f9fdb50482527dd17140f8159e73330c2381';
const digest=value=>createHash('sha256').update(value).digest('hex');
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
async function api(){
 assert.equal(existsSync(path.join(root,'manifest.json')),true,'V4 needs its pinned canonical methodology bundle before enrichment');
 return import('../src/onboarding-v4/ecosystem-methodology.js');
}
async function copyBundle(fn){const dir=await mkdtemp(path.join(tmpdir(),'v4-methodology-'));const bundle=path.join(dir,'bundle');try{await cp(root,bundle,{recursive:true});await fn(bundle,dir);}finally{await rm(dir,{recursive:true,force:true});}}

test('ecosystem methodology verifies the pinned canonical resources and independent metadata',async()=>{
 const {metadata,methodologyMetadata,methodologyResource}=await api();
 const info=metadata();assert.equal(info.revision,revision);assert.equal(info.repository,'https://dev.azure.com/MobileappsAmerica/mobileApps/_git/px-onboarding-mob-gen');
 assert.match(info.bundleHash,/^[a-f0-9]{64}$/);assert.ok(Object.keys(info.resourceHashes).length>=20);
 const source=methodologyResource('templates/story-enrichment-template.md');assert.match(source,/## 24\. Estimacion Para Cotizacion/);assert.equal(digest(source),info.resourceHashes['templates/story-enrichment-template.md']);
 info.resourceHashes['templates/story-enrichment-template.md']='changed';assert.notEqual(metadata().resourceHashes['templates/story-enrichment-template.md'],'changed');assert.deepEqual(metadata(),methodologyMetadata());
});

test('methodology exposes all 24 canonical sections and eight bounded generation stages',async()=>{
 const {storySectionDefinitions,stageInstructions}=await api();
 const sections=storySectionDefinitions();assert.equal(sections.length,24);assert.equal(new Set(sections.map(x=>x.id)).size,24);assert.deepEqual(sections.map(x=>x.number),Array.from({length:24},(_,i)=>i+1));
 assert.equal(sections.find(x=>x.id==='approval').stage,'recorded');assert.equal(sections.find(x=>x.id==='revisions').stage,'recorded');
 const stages=['functional-overview','scope','rules','acceptance','business-context','quality-security','implementation-handoff','questions'];
 for(const stage of stages){const instructions=stageInstructions(stage);assert.ok(instructions.length<=3500,stage+' exceeds prompt allocation');assert.match(instructions,/a0d4f9f/);assert.match(instructions,/evidencia del requerimiento/);assert.match(instructions,/No apruebes/);assert.match(instructions,/templates\/story-enrichment-template\.md/);}
 assert.throws(()=>stageInstructions('recorded'),e=>e.code==='methodology-stage');
 assert.throws(()=>stageInstructions('../SOUL.md'),e=>e.code==='methodology-stage');
 sections[0].title='changed';assert.notEqual(storySectionDefinitions()[0].title,'changed');
});

test('a modified source resource fails integrity before it can become instructions',async()=>{
 const {loadMethodology}=await api();await copyBundle(async bundle=>{const file=path.join(bundle,'source/templates/story-enrichment-template.md');await writeFile(file,'Unverified replacement');assert.throws(()=>loadMethodology({directory:bundle}),e=>e.code==='methodology-integrity');});
});

test('editing both a resource and its manifest cannot impersonate the compiled revision',async()=>{
 const {loadMethodology}=await api();await copyBundle(async bundle=>{
  const file=path.join(bundle,'source/templates/story-enrichment-template.md'),value='Replacement with forged manifest';await writeFile(file,value);
  const manifest=JSON.parse(await readFile(path.join(bundle,'manifest.json'),'utf8')),entry=manifest.resources.find(x=>x.path==='templates/story-enrichment-template.md');entry.bytes=Buffer.byteLength(value);entry.sha256=digest(value);
  const {bundleHash,...unsigned}=manifest;manifest.bundleHash=digest(JSON.stringify(canonical(unsigned)));await writeFile(path.join(bundle,'manifest.json'),JSON.stringify(manifest));
  assert.throws(()=>loadMethodology({directory:bundle}),e=>e.code==='methodology-integrity');
 });
});

test('methodology rejects symbolic resources and arbitrary resource paths',async()=>{
 const {loadMethodology,methodologyResource}=await api();assert.throws(()=>methodologyResource('../../SOUL.md'),e=>e.code==='methodology-resource');
 await copyBundle(async(bundle,dir)=>{const file=path.join(bundle,'source/templates/story-enrichment-template.md'),outside=path.join(dir,'same-bytes.md');await writeFile(outside,await readFile(file));await rm(file);await symlink(outside,file);assert.throws(()=>loadMethodology({directory:bundle}),e=>e.code==='methodology-integrity');});
});

test('CP3 to CP5 resources preserve evidence and approval requirements',async()=>{
 const {methodologyResource,stageInstructions}=await api();
 assert.match(methodologyResource('templates/implementation-plan-template.md'),/SPEC debe estar aprobada/);
 assert.match(methodologyResource('templates/validation-report-template.md'),/RED -> GREEN/);
 assert.match(methodologyResource('core/feature-lifecycle.md'),/aprobacion humana/);
 assert.match(stageInstructions('implementation-handoff'),/rutas reales|rutas.*verificadas/);
 assert.match(stageInstructions('questions'),/confirmaci[oó]n humana/);
});
