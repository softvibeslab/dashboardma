import {hash} from '../onboarding-v2/model.js';
import {instructions} from '../onboarding-v2/documentary-contract.js';
import {projectSnapshot, sourceRefs, derivatives} from '../onboarding-v3/documentary-ai.js';

const MAX_INPUT_BYTES = 40000;
const bytes = value => Buffer.byteLength(JSON.stringify(value));
const fail = () => { throw Object.assign(new Error('El contexto revisado no cabe en la solicitud acotada. Reduce la orientación o desmarca el resumen revisado.'), {status:413,code:'context-limit'}); };
const dataFor = (state, selected) => ({snapshot:projectSnapshot(state.azureIntakes[0].snapshot),
  sourceRefs:sourceRefs(state.azureIntakes[0].snapshot), derivatives:derivatives(state,selected.includeSummary)});

// The Python worker encodes this data as a JSON string inside another JSON body.
// Budget both encodings, instructions, JSON whitespace and fixed output schema.
// This leaves headroom below its 48 KB limit without changing the shared worker.
function fits(data, selected, {model=''}={}) {
  const policy={tools:'none',maxInputBytes:48000,maxInputTokens:48000,maxOutputTokens:2000,maxOutputBytes:32000,timeoutMs:45000,retry:false,instructions:instructions(selected.purpose)};
  const request={schema:'onboarding.documentary.bounded.v2',purpose:selected.purpose,sourceHash:'0'.repeat(64),...data,
    executionId:'x'.repeat(80),model,policy,inputHash:'0'.repeat(64)};
  const json=JSON.stringify(data);
  // Counting all punctuation is deliberately conservative, including in strings.
  const whitespaceAllowance=(json.match(/[:,]/g)||[]).length*2;
  return bytes(request)<=MAX_INPUT_BYTES && bytes(json)+bytes(policy.instructions)+whitespaceAllowance+6000<=MAX_INPUT_BYTES;
}

function citedRefs(value, found=new Set()) {
  if (!value || typeof value!=='object') return found;
  if(Array.isArray(value.sourceRefs)) for(const ref of value.sourceRefs) found.add(ref);
  if(typeof value.sourceRef==='string') found.add(value.sourceRef);
  for(const child of Object.values(value)) if(child && typeof child==='object') citedRefs(child,found);
  return found;
}

/** Deterministic copy for inference only. Stored source evidence is never edited. */
export function boundedContext(original, selected, runtime={}) {
  const originalData=dataFor(original,selected), originalBytes=bytes(originalData);
  const coverage=(data,entries=[])=>({partial:entries.length>0,originalBytes,sentBytes:bytes(data),maxInputBytes:MAX_INPUT_BYTES,
    omittedRefs:Object.keys(originalData.sourceRefs).filter(ref=>!Object.hasOwn(data.sourceRefs,ref)),
    truncatedRefs:entries.filter(entry=>Object.hasOwn(data.sourceRefs,entry.ref)&&entry.current!==entry.text).map(entry=>entry.ref)});
  if(fits(originalData,selected,runtime)) return {state:original,contextCoverage:coverage(originalData)};

  const state=structuredClone(original), snapshot=state.azureIntakes[0].snapshot, entries=[];
  const required=citedRefs(originalData.derivatives.reviewedSummary?.output);
  const items=[snapshot.root,...(snapshot.children||[]).filter(item=>item.fields)];
  for(const [itemIndex,item] of items.entries()) {
    const prefix=`AZ-${item.id}-r${item.rev}`;
    for(const [field,key,limit] of [['System.Title','title',1000],['System.Description','description',itemIndex?3000:8000],['Microsoft.VSTS.Common.AcceptanceCriteria','acceptanceCriteria',itemIndex?2000:6000]]) {
      const text=String(item.fields?.[field]||'');item.fields[field]='';
      if(text.trim()) entries.push({ref:`${prefix}:${key}`,text,current:'',limit,priority:itemIndex?1:0,set(value){item.fields[field]=value;this.current=value;}});
    }
    const comments=item.comments?.items||[];
    item.comments={...(item.comments||{}),items:[]};
    for(const comment of comments) {
      const text=String(comment.text||''), copied={...comment,text:''};
      entries.push({ref:`${prefix}:comment-${comment.id}-v${comment.version}`,text,current:'',limit:1500,priority:2,set(value){
        const index=item.comments.items.indexOf(copied);
        if(value && index<0)item.comments.items.push(copied);
        if(!value && index>=0)item.comments.items.splice(index,1);
        copied.text=value;this.current=value;
      }});
    }
    for(const [index,attachment] of (item.attachments||[]).entries()) {
      if(attachment.status!=='extracted')continue;
      const text=String(attachment.text||'');attachment.status='metadata-only';delete attachment.text;
      if(text.trim())entries.push({ref:`${prefix}:attachment-${index}`,text,current:'',limit:5000,priority:3,set(value){
        attachment.status=value?'extracted':'metadata-only';
        if(value)attachment.text=value;else delete attachment.text;
        this.current=value;
      }});
    }
  }
  if(!fits(dataFor(state,selected),selected,runtime))fail();
  entries.sort((a,b)=>Number(required.has(b.ref))-Number(required.has(a.ref)) || a.priority-b.priority);
  // Preserve a minimum excerpt for every citation in the reviewed summary before
  // expanding any of them. Earlier long fields must not crowd out later citations.
  for(const entry of entries) if(required.has(entry.ref))entry.set(Array.from(entry.text).slice(0,128).join(''));
  if(!fits(dataFor(state,selected),selected,runtime))fail();
  for(const entry of entries) {
    const chars=Array.from(entry.text);let low=0,high=Math.min(chars.length,entry.limit);
    while(low<high) {
      const middle=Math.ceil((low+high)/2);entry.set(chars.slice(0,middle).join(''));
      if(fits(dataFor(state,selected),selected,runtime))low=middle;else high=middle-1;
    }
    entry.set(chars.slice(0,low).join(''));
    if(required.has(entry.ref)&&!entry.current.trim())fail();
  }
  // Hash conversion stays congruent with the exact projected snapshot. Reviewed
  // summaries retain their output, version and original V4 binding outside here.
  const sourceHash=hash(snapshot);state.azureIntakes[0].sourceHash=sourceHash;
  for(const key of ['seedVersions','aiSummaries','summaryReviews']) for(const entry of state[key]||[])entry.sourceHash=sourceHash;
  const data=dataFor(state,selected);
  for(const ref of required) if(!Object.hasOwn(data.sourceRefs,ref))fail();
  if(!fits(data,selected,runtime))fail();
  return {state,contextCoverage:coverage(data,entries)};
}
