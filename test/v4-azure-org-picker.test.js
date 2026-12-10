import assert from 'node:assert/strict';
import test from 'node:test';
import {organizationOptions} from '../public/onboarding-v4/azure-target-ui.js';
import {AzureConnections} from '../src/onboarding-v4/azure-connections.js';
import {ScopedAzureIntake} from '../src/onboarding-v4/azure-intake.js';

const actor={id:'reader',authenticated:true,roles:['editor']};

test('import selector lists the two organizations and hides their projects',()=>{
 const connections=[
  {id:'mobileappsamerica',label:'MobileappsAmerica',organization:'https://dev.azure.com/MobileappsAmerica',projects:[{project:'agileNestCorp',canRead:true},{project:'Otro',canRead:true}]},
  {id:'mobilityappsinc',label:'MobilityAppsInc',organization:'https://dev.azure.com/MobilityAppsInc/',projects:[{project:'INCIDENCIAS_CIA_SALESAPP',canRead:true}]},
  {id:'other',label:'Otra',organization:'https://dev.azure.com/Contoso',projects:[{project:'Demo',canRead:true}]}
 ];
 const options=organizationOptions(connections);
 assert.deepEqual(options.map(o=>o.connectionId),['mobileappsamerica','mobilityappsinc']);
 assert.equal(options.some(o=>o.label.includes('INCIDENCIAS')||o.label.includes('agileNest')),false);
});

test('organization search queries the allowed projects in one pass and drops foreign projects',async()=>{
 const calls=[];
 const intake=new ScopedAzureIntake({organization:'https://dev.azure.com/MobilityAppsInc',project:'Alpha',token:'synthetic',importPolicy:'project',allowedProject:'Alpha',fetcher:async(url,options)=>{
  calls.push(String(url));
  const body=options.body?JSON.parse(options.body):null;
  if(String(url).includes('/wiql')){
   assert.match(body.query,/\[System.TeamProject\] IN \('Alpha','Beta'\)/);
   return Response.json({workItems:[{id:7},{id:8}]});
  }
  return Response.json({value:[
   {id:7,fields:{'System.Title':'Uno','System.WorkItemType':'User Story','System.State':'New','System.TeamProject':'Alpha'}},
   {id:8,fields:{'System.Title':'Dos','System.WorkItemType':'User Story','System.State':'New','System.TeamProject':'Ajena'}}
  ]});
 }});
 const found=await intake.searchAcross('buscador',['Alpha','Beta']);
 assert.deepEqual(found.items.map(i=>i.id),[7]);
 assert.equal(found.items[0].project,'Alpha');
 assert.equal(calls.length,2);

 const projects=names=>names.map(project=>({project,readerActorIds:['reader'],writerActorIds:[]}));
 const registry={schema:'onboarding.v4.azure-connections.v1',revision:1,legacyDefault:null,connections:[
  {id:'mobilityappsinc',label:'MobilityAppsInc',organization:'https://dev.azure.com/MobilityAppsInc',enabled:true,readerActorIds:['reader'],writerActorIds:[],projects:projects(['Alpha','Beta'])},
  {id:'contoso',label:'Contoso',organization:'https://dev.azure.com/Contoso',enabled:true,readerActorIds:['reader'],writerActorIds:[],projects:projects(['Demo'])}
 ]};
 const service=new AzureConnections({registry,connectorFactory:()=>intake});
 const result=await service.searchOrganization(actor,'mobilityappsinc','buscador',['Alpha','Beta']);
 assert.equal(result.items[0].target.project,'Alpha');
 await assert.rejects(()=>service.searchOrganization(actor,'contoso','buscador',['Demo']),e=>e.status===403);
});
