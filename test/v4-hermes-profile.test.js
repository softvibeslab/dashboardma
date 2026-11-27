import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
const root=new URL('../integrations/hermes/onboarding-v4/',import.meta.url);
test('dedicated profile loads its own SOUL and eight versioned skills without private memory',async()=>{
 const soul=await readFile(new URL('SOUL.md',root),'utf8').catch(()=>'');
 assert.match(soul,/Onboarding V4/,'V4 must have a real dedicated SOUL resource');
 assert.match(soul,/propuesta/);assert.match(soul,/proyecto/);
 const names=(await readdir(new URL('skills/',root)).catch(()=>[])).sort();
 assert.equal(names.length,8,'Eight explicit workflow skills must be versioned');
 for(const name of names){const skill=await readFile(new URL('skills/'+name+'/SKILL.md',root),'utf8');assert.match(skill,new RegExp('name: '+name));assert.match(skill,/description:/);}
 const rules=await readFile(new URL('AGENTS.md',root),'utf8');
 assert.match(rules,/RK-001/);assert.match(rules,/MEMORY/);
});
