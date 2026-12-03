import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {storySectionDefinitions} from '../src/onboarding-v4/ecosystem-methodology.js';

// Feature 2026-12-03-v4-azure-import-enriquecimiento-inicial · T15 (Q-09, BR de paridad).
// Caracterización: las 24 secciones del expediente que proyecta V4 deben corresponder
// una a una, en el mismo orden, con la plantilla del harness (story-enrichment-template).
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const normalize=value=>String(value).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();

test('story_section_definitions_match_harness_template_sections',async()=>{
 const template=await readFile(path.join(root,'integrations/hermes/onboarding-v4/ecosystem/source/templates/story-enrichment-template.md'),'utf8');
 const sections=[...template.matchAll(/^## (\d+)\. (.+)$/gm)].map(([,number,title])=>({number:Number(number),title:title.trim()}));
 const definitions=storySectionDefinitions();
 assert.equal(definitions.length,24,'el expediente tiene 24 secciones');
 assert.equal(sections.length,24,'la plantilla del harness tiene 24 secciones');
 for(const definition of definitions){
  const section=sections.find(s=>s.number===definition.number);
  assert.ok(section,`la plantilla no tiene la sección ${definition.number}`);
  assert.ok(normalize(section.title).startsWith(normalize(definition.title)),
   `sección ${definition.number}: «${definition.title}» no corresponde con «${section.title}» de la plantilla`);
 }
});
