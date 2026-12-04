import path from 'node:path';
import {readFile,lstat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

/**
 * Mapeo firma→skill del análisis documental por formato (ADR-011, E4 · REQ-015/016).
 *
 * El worker dedicado carga UNA skill por job según el formato VALIDADO POR FIRMA
 * (`contextMediaType`), nunca por extensión. El mapeo es configuración de código:
 * agregar un formato = agregar la skill versionada + una entrada aquí; la UI no lo edita.
 */
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
export const ANALYSIS_SKILLS_DIR=path.join(root,'integrations/hermes/onboarding-v4/skills-analysis');
export const ANALYSIS_SKILL_MAX_BYTES=12000;
export const ANALYSIS_SKILLS=Object.freeze({
 'text/plain':'doc-texto',
 'text/csv':'doc-texto',
 'application/json':'doc-texto',
 'text/html':'doc-texto',
 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'doc-texto',
 'application/pdf':'doc-pdf-funcional',
 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'doc-hoja-calculo',
 'image/png':'doc-imagen',
 'image/jpeg':'doc-imagen',
 'image/webp':'doc-imagen'
});

export function analysisSkillFor(mediaType){
 return Object.hasOwn(ANALYSIS_SKILLS,mediaType)?ANALYSIS_SKILLS[mediaType]:null;
}

/** Carga verificada: dentro del directorio versionado, sin symlinks y bajo el tope por skill. */
export async function loadAnalysisSkill(id){
 if(typeof id!=='string'||!/^[a-z0-9][a-z0-9-]{0,40}$/.test(id))throw Object.assign(Error('Skill de análisis inválida.'),{code:'skill-invalid',status:400});
 const file=path.join(ANALYSIS_SKILLS_DIR,id,'SKILL.md');
 if(!path.resolve(file).startsWith(ANALYSIS_SKILLS_DIR+path.sep))throw Object.assign(Error('Skill fuera del directorio autorizado.'),{code:'skill-invalid',status:400});
 const stat=await lstat(file);
 if(stat.isSymbolicLink()||!stat.isFile()||stat.size>ANALYSIS_SKILL_MAX_BYTES)throw Object.assign(Error('Recurso de skill inválido.'),{code:'skill-resource-invalid',status:503});
 const content=await readFile(file,'utf8');
 if(!content.trim()||Buffer.byteLength(content)>ANALYSIS_SKILL_MAX_BYTES)throw Object.assign(Error('Recurso de skill inválido.'),{code:'skill-resource-invalid',status:503});
 return {id,file,content};
}
