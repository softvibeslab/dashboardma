import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {DiscoveryReportService} from '../src/onboarding-v4/discovery-report.js';
import {DiscoveryShares} from '../src/onboarding-v4/discovery-shares.js';
import {composeDiscoveryData,renderDiscoveryPage,readPublishedData} from '../src/onboarding-v4/discovery-data.js';
import {users,actor} from '../test-support/v4-fixture.js';
import {caseWithAzure} from '../test-support/v4-discovery-fixture.js';

// Integración producción + reuniones · TRUST 5 FND-I2 y FND-I3. Datos sintéticos.
async function setup(t){
 const dataDir=await mkdtemp(path.join(tmpdir(),'v4-int-share-board-'));t.after(()=>rm(dataDir,{recursive:true,force:true}));
 const store=new CaseStore({dataDir}),publishRoot=path.join(dataDir,'published-reports');
 const service=new DiscoveryReportService({store,users,publishRoot});
 return {dataDir,store,publishRoot,service};
}
const ba={...actor('ba'),authenticated:true,roles:['editor','coordinator']};

test('legacy published report (before versions) can still be shared',async t=>{
 const {dataDir,store,publishRoot,service}=await setup(t);
 const state=caseWithAzure(),reportId=randomUUID();
 state.discoveryReports=[{id:reportId,azureId:3675,status:'published',url:'/dashboard/enrich/3675/',stages:[]}];
 await store.write(state);
 await mkdir(path.join(publishRoot,'3675'),{recursive:true});
 await writeFile(path.join(publishRoot,'3675','index.html'),renderDiscoveryPage(composeDiscoveryData(state)));
 const {html}=await service.readPublished({caseId:state.id,reportId},ba);
 assert.ok(readPublishedData(html),'lee la versión legacy por su número de Azure');
 await mkdir(path.join(dataDir,'discovery-shares'),{recursive:true});
 await writeFile(path.join(dataDir,'discovery-shares','access.json'),JSON.stringify({schema:'onboarding.v4.discovery-share-access.v1',sharers:['ba']}));
 const shares=new DiscoveryShares({dataDir,store,users,readReport:(caseId,id,who)=>service.readPublished({caseId,reportId:id},who)});
 const created=await shares.create(state.id,ba,{clientRequestId:randomUUID(),days:7});
 assert.match(created.url,/\/compartido\/[A-Za-z0-9_-]{43}$/);
});

test('same work item in two Azure organizations never shares an assignment board',async t=>{
 const {store,publishRoot,service}=await setup(t);
 const a=caseWithAzure(),b=caseWithAzure();
 for(const [s,org,title] of [[a,'https://dev.azure.com/OrgUno','Caso de la organización uno'],[b,'https://dev.azure.com/OrgDos','Caso de la organización dos']]){
  const snap=s.sourceSnapshots[0].snapshot;snap.organization=org;snap.root.id=42;s.functional.title=title;await store.write(s);
 }
 const publish=async s=>{await service.generate(s.id,ba,{clientRequestId:randomUUID()});await service.drain();return (await store.read(s.id)).discoveryReports.at(-1);};
 const ra=await publish(a),rb=await publish(b);
 assert.equal(ra.status,'published');assert.equal(rb.status,'published');
 const boardOf=async(s,r)=>readPublishedData((await service.readPublished({caseId:s.id,reportId:r.id},ba)).html).board;
 const ba1=await boardOf(a,ra),bb1=await boardOf(b,rb);
 assert.ok(ba1?.id&&bb1?.id,'ambos reportes tienen tablero');
 assert.notEqual(ba1.id,bb1.id,'tableros distintos por caso/organización');
 const manifest=async id=>JSON.parse(await readFile(path.join(path.dirname(publishRoot),'assignment-boards','manifests',id+'.json'),'utf8'));
 assert.match((await manifest(ba1.id)).title,/organización uno/);
 assert.match((await manifest(bb1.id)).title,/organización dos/);
 assert.equal((await manifest(ba1.id)).boardId,ba1.id);
});
