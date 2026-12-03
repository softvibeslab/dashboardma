import test from 'node:test';
import assert from 'node:assert/strict';
import {renderContextFiles} from '../public/onboarding-v4/context-files-ui.js';
import {retiredSources,refLabel} from '../public/onboarding-v4/context-ui-utils.js';
import {renderQueue} from '../public/onboarding-v4/app.js';

// Historia: work/stories/2026-12-02-onboarding-v4-editar-eliminar.md (AC-01, AC-05, AC-07..AC-09).
const data={caseRevision:4,selection:{revision:1,selectedSourceIds:['FILE-a-v1']},
 files:[{id:'a',name:'requisitos.txt',displayName:'requisitos-v2.txt',activeVersion:1,versions:[{version:1,sourceId:'FILE-a-v1',status:'ready',originalHash:'h'}]},
        {id:'b',name:'anexo.txt',deletedAt:'2026-12-02T00:00:00Z',activeVersion:1,versions:[{version:1,sourceId:'FILE-b-v1',status:'cancelled'}]}],
 urls:[{id:'u',name:'Referencia',originalUrl:'https://example.org/doc',activeVersion:1,captures:[{version:1,sourceId:'URL-u-v1',status:'ready',originalHash:'h2'}]}],
 sources:[{id:'FILE-a-v1',kind:'file',name:'requisitos.txt',version:1,status:'ready',selected:true,selectable:true},
          {id:'FILE-b-v1',kind:'file',name:'anexo.txt',version:1,status:'failed',selected:false,selectable:false,retired:true},
          {id:'URL-u-v1',kind:'url',name:'Referencia',version:1,status:'ready',selected:false,selectable:true}]};

test('renderContextFiles shows display name, hides retired sources and offers the ⋯ menu to editors (AC-01, AC-02)',()=>{
 const html=renderContextFiles(data,{canEdit:true});
 assert.ok(html.includes('requisitos-v2.txt'),'display name');assert.ok(!html.includes('anexo.txt'),'retired hidden');
 assert.equal((html.match(/data-context-menu=/g)||[]).length,2,'menu per active row');
 const menu=renderContextFiles(data,{canEdit:true,menuFor:'URL-u-v1'});
 for(const action of ['data-context-rename','data-context-change-url','data-context-delete'])assert.ok(menu.includes(action),action);
 const fileMenu=renderContextFiles(data,{canEdit:true,menuFor:'FILE-a-v1'});
 assert.ok(fileMenu.includes('data-context-replace')&&!fileMenu.includes('data-context-change-url'),'file replaces by version');
 assert.ok(!renderContextFiles(data,{canEdit:false}).includes('data-context-menu'),'no menu without edit permission');
 const confirm=renderContextFiles(data,{canEdit:true,editing:{sourceId:'FILE-a-v1',mode:'delete'}});
 assert.ok(confirm.includes('data-context-confirm-delete')&&confirm.includes('No se borra el archivo original'),'delete confirmation');
 const rename=renderContextFiles(data,{canEdit:true,editing:{sourceId:'FILE-a-v1',mode:'rename'}});
 assert.ok(rename.includes('data-context-edit-form')&&rename.includes('value="requisitos-v2.txt"'),'rename form prefilled');
});

test('refLabel marks citations of retired sources as «fuente eliminada» (AC-05)',()=>{
 retiredSources.clear();retiredSources.add('FILE-b-v1');
 assert.equal(refLabel('FILE-b-v1'),'FILE-b-v1 · fuente eliminada');
 assert.equal(refLabel('FILE-b-v1-f3'),'FILE-b-v1-f3 · fuente eliminada','fragment refs too');
 assert.equal(refLabel('FILE-b-v1:Líneas 1–2'),'FILE-b-v1:Líneas 1–2 · fuente eliminada');
 assert.equal(refLabel('FILE-a-v1'),'FILE-a-v1');
 retiredSources.clear();
});

test('renderQueue offers a ⋯ actions button per row (AC-07..AC-09)',()=>{
 const html=renderQueue([{id:'00000000-0000-4000-8000-000000000001',title:'Buscador',workflowState:'draft',canDelete:true,revision:3}],{canCreate:true});
 assert.ok(html.includes('data-action="case-menu"')&&html.includes('data-id="00000000-0000-4000-8000-000000000001"'));
});
