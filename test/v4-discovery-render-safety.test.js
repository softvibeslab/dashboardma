import test from 'node:test';
import assert from 'node:assert/strict';
import {composeDiscoveryData,renderDiscoveryPage,readPublishedData,clientDiscoveryData} from '../src/onboarding-v4/discovery-data.js';
import {caseWithAzure,syntheticAnalysis} from '../test-support/v4-discovery-fixture.js';

// Feature 2026-12-04-v4-reporte-cliente-y-progreso · TRUST 5 FND-1, FND-2, FND-3 (NFR-03, NFR-06).
// Textos editables (título del caso, ticket de Azure, salida de Hermes) no deben poder romper la
// página ni llegar con correos a la copia del cliente. Datos sintéticos.
const NASTY="Badge $' $$' $& $` /*__DATA__*/null __DOC_HEADER__ </script><img src=x onerror=alert(1)> \u2028 fin \u2029";
const base=()=>composeDiscoveryData(caseWithAzure(),{analysis:{funcional:syntheticAnalysis.funcional,calidad:syntheticAnalysis.calidad,plan:syntheticAnalysis.plan}});
const scripts=html=>(html.match(/<script\b/gi)||[]).length;

test('render_embeds_data_literally_whatever_the_text_contains',()=>{
 const clean=renderDiscoveryPage(base());
 const data=base();data.story.title=NASTY;data.story.summary=NASTY;data.doc.header=NASTY;
 const html=renderDiscoveryPage(data);
 assert.equal(scripts(html),scripts(clean),'no aparecen scripts nuevos');
 assert.doesNotMatch(html,/<img src=x/i,'sin HTML inyectado');
 assert.equal(html.split('\n').length,clean.split('\n').length,'la plantilla no se duplica ni se parte');
 const back=readPublishedData(html);
 assert.ok(back,'DATA legible aunque traiga U+2028/U+2029');
 assert.equal(back.story.title,NASTY);assert.equal(back.story.summary,NASTY);
 // Doble render (como al crear el link del cliente): sigue intacto.
 const twice=renderDiscoveryPage(clientDiscoveryData(back,{createdAt:'2026-12-04T00:00:00.000Z',expiresAt:'2026-12-18T00:00:00.000Z'}));
 assert.equal(scripts(twice),scripts(clean));assert.doesNotMatch(twice,/<img src=x/i);
 assert.equal(readPublishedData(twice).story.title,NASTY);
});

test('client_copy_has_no_email_addresses_in_free_text',()=>{
 const data=base(),mail='persona.sintetica@example.test';
 data.story.title=`Badge para ${mail}`;data.story.summary=`Contactar a ${mail} y a OTRA.Persona+qa@sub.example.org`;
 data.story.statement=`Como ${mail}`;
 data.wbs=[...data.wbs,{id:'X.1',name:`Tarea de ${mail}`,area:'BE',hours:'4',leaf:true}];
 data.sources=[...data.sources,`Adjunto ${mail}.pdf`];
 const client=clientDiscoveryData(data,{createdAt:'2026-12-04T00:00:00.000Z',expiresAt:'2026-12-18T00:00:00.000Z'});
 const json=JSON.stringify(client);
 assert.doesNotMatch(json,/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,'0 correos (NFR-03)');
 assert.match(client.story.title,/Badge para \[correo omitido\]/);
 assert.equal(data.story.title,`Badge para ${mail}`,'la versión interna no cambia');
});
