import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {contextMediaType} from '../src/onboarding-v4/context-extractor.js';
import {ANALYSIS_SKILLS,analysisSkillFor,loadAnalysisSkill} from '../src/onboarding-v4/analysis-skills.js';

// Feature 2026-12-03-v4-azure-import-enriquecimiento-inicial · E4 (REQ-015, 016; BR-12) · T12/T13 · ADR-011.
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const SAMPLES={
 txt:Buffer.from('contenido sintético'),md:Buffer.from('# título sintético'),sql:Buffer.from('select 1;'),
 csv:Buffer.from('a,b\n1,2'),json:Buffer.from('{"k":1}'),
 pdf:Buffer.from('%PDF-1.4 sintético'),
 png:Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),Buffer.from('x')]),
 jpg:Buffer.from([255,216,255,224,0]),jpeg:Buffer.from([255,216,255,224,0]),
 webp:Buffer.concat([Buffer.from('RIFF'),Buffer.from([0,0,0,0]),Buffer.from('WEBPx')]),
 docx:Buffer.concat([Buffer.from([80,75,3,4]),Buffer.from('x')]),
 xlsx:Buffer.concat([Buffer.from([80,75,3,4]),Buffer.from('x')])
};

test('signature_to_skill_parity',async()=>{
 // Cada formato soportado por la bóveda (validado por firma, nunca por extensión)
 // mapea a UNA skill de análisis versionada en skills-analysis/.
 for(const [extension,bytes] of Object.entries(SAMPLES)){
  const mediaType=contextMediaType(bytes,'muestra.'+extension);
  const skillId=analysisSkillFor(mediaType);
  assert.ok(skillId,`${extension} (${mediaType}) sin skill de análisis`);
  const skill=await loadAnalysisSkill(skillId);
  assert.equal(skill.id,skillId);
  assert.ok(skill.content.includes('name: '+skillId),'frontmatter con el nombre exacto');
  assert.ok(Buffer.byteLength(skill.content)<=12000,`${skillId} supera 12 KB`);
 }
 // El mapeo es configuración de código: cubre exactamente los formatos esperados.
 assert.equal(analysisSkillFor('application/pdf'),'doc-pdf-funcional');
 assert.equal(analysisSkillFor('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),'doc-hoja-calculo');
 assert.equal(analysisSkillFor('image/png'),'doc-imagen');
 assert.equal(analysisSkillFor('text/plain'),'doc-texto');
 assert.equal(analysisSkillFor('video/mp4'),null,'formato desconocido no carga skill');
 // Las cuatro skills iniciales del ADR-011 existen en disco.
 for(const id of ['doc-texto','doc-pdf-funcional','doc-hoja-calculo','doc-imagen']){
  const file=path.join(root,'integrations/hermes/onboarding-v4/skills-analysis',id,'SKILL.md');
  assert.ok((await stat(file)).isFile(),id+' faltante');
 }
 assert.ok(Object.values(ANALYSIS_SKILLS).every(id=>typeof id==='string'));
});

test('chat_profile_skills_stay_within_budget_after_gap_analysis_update',async()=>{
 // T13: el ajuste de v4-gap-analysis (brief + fuentes not-read) no rompe el perfil del chat
 // (12 KB por recurso, 16 KB el system prompt completo), espejo de load_profile del worker.
 const profileRoot=path.join(root,'integrations/hermes/onboarding-v4');
 const SKILLS=['v4-case-context','v4-document-analysis','v4-functional-summary','v4-functional-enrichment','v4-gap-analysis','v4-project-connections','v4-proposal-apply','v4-job-status'];
 const resources=[];
 for(const relative of ['SOUL.md','AGENTS.md',...SKILLS.map(name=>`skills/${name}/SKILL.md`)]){
  const content=await readFile(path.join(profileRoot,relative),'utf8');
  assert.ok(content.trim().length,relative+' vacío');
  assert.ok(Buffer.byteLength(content)<=12000,relative+' supera 12 KB');
  resources.push(content);
 }
 assert.ok(Buffer.byteLength(resources.join('\n\n'))<=16000,'el system prompt del chat supera 16 KB');
 // El ajuste de T13 quedó aplicado: la skill de brechas conoce el brief y las fuentes no leídas.
 const gap=await readFile(path.join(profileRoot,'skills/v4-gap-analysis/SKILL.md'),'utf8');
 assert.ok(gap.includes('brief'),'v4-gap-analysis debe usar el brief del caso');
 assert.ok(gap.includes('not-read'),'v4-gap-analysis debe tratar las fuentes no leídas como faltante accionable');
});
