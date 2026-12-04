import {AzureIntake} from '../onboarding-v2/azure-intake.js';
import {hash as documentaryHash} from '../onboarding-v2/model.js';
import {validateDocumentaryOutput, sensitive} from '../onboarding-v2/documentary-contract.js';
import {DocumentaryAI, sourceRefs, derivatives} from '../onboarding-v3/documentary-ai.js';
import {v3AzureLinks, snapshotUrl} from '../onboarding-v3/azure-links.js';
import {hash} from './model.js';
import {azureSnapshotUrl,sameAzureResource} from './azure-connections.js';
import {boundedContext} from './bounded-context.js';

const fail = (status, code, message) => {
  throw Object.assign(new Error(message), {status, code});
};
const requireEditor = actor => {
  if (!actor?.authenticated || !actor.roles?.includes('editor')) {
    fail(403, 'forbidden', 'Se requiere una identidad autorizada con rol editor.');
  }
};
const copy = value => structuredClone(value);
const sourceOf = state => {
  const source = state.sourceSnapshots?.findLast(item => item.kind === 'azure');
  if (!source) fail(409, 'source-required', 'La asistencia requiere una fuente Azure compatible. La ficha puede editarse manualmente.');
  if (!source.snapshot || hash(source.snapshot) !== source.sourceHash || !(source.azureConnectionId?azureSnapshotUrl(source.snapshot):snapshotUrl(source.snapshot))) {
    fail(409, 'source-integrity', 'La fuente cambió o no corresponde al proyecto autorizado.');
  }
  return source;
};

function options(input = {}) {
  const purpose = input.purpose ?? 'summary';
  if (!['summary', 'enrich'].includes(purpose)) fail(400, 'purpose', 'Propósito de asistencia no permitido.');
  if (input.includeSummary !== undefined && typeof input.includeSummary !== 'boolean') {
    fail(400, 'input-fields', 'La selección de resumen debe ser booleana.');
  }
  return {purpose, includeSummary: purpose === 'enrich' && input.includeSummary === true};
}

// The documentary adapter uses JSON.stringify hashes. V4 sources use canonical
// hashes. Conversion is confined to this projection, never persisted over V4 data.
function documentaryState(state) {
  const source = sourceOf(state);
  const legacySourceHash = documentaryHash(source.snapshot);
  const refs = sourceRefs(source.snapshot);
  const seeds = (state.seedVersions || []).filter(seed => seed.sourceHash === source.sourceHash).map(seed => {
    if (typeof seed.text !== 'string' || seed.text.length > 4000 || sensitive(seed.text)) {
      fail(400, 'seed-input', 'La orientación de asistencia debe ser texto acotado sin credenciales.');
    }
    return {...copy(seed), sourceHash: legacySourceHash, hash: documentaryHash(seed.text)};
  });
  const summaries = (state.proposals || []).filter(proposal => proposal.purpose === 'summary' && proposal.sourceHash === source.sourceHash).map(proposal => {
    if (proposal.caseId !== state.id || documentaryHash(proposal.output) !== proposal.outputHash) {
      fail(409, 'proposal-integrity', 'El resumen guardado no corresponde a su evidencia.');
    }
    validateDocumentaryOutput(proposal.output, 'summary', refs);
    return {...copy(proposal), version: proposal.version ?? proposal.revision, sourceHash: legacySourceHash};
  });
  const summaryReviews = (state.summaryReviews || []).flatMap(review => {
    const summary = summaries.find(proposal =>
      (review.proposalId ? review.proposalId === proposal.id : review.version === proposal.version)
      && review.outputHash === proposal.outputHash && review.sourceHash === source.sourceHash);
    return summary ? [{...copy(review), version: summary.version, sourceHash: legacySourceHash}] : [];
  });
  return {
    revision: state.revision,
    azureIntakes: [{snapshot: copy(source.snapshot), sourceHash: legacySourceHash}],
    seedVersions: seeds,
    aiSummaries: summaries,
    summaryReviews
  };
}

function fieldsFor(output, purpose) {
  const fields = [];
  const add = (id, target, label, item) => fields.push({id, target, label, text: item.text, sourceRefs: [...item.sourceRefs]});
  if (purpose === 'summary') {
    add('need', 'need', 'Necesidad propuesta · sustituir el texto actual', output.businessNeed);
    output.scope.forEach((item, index) => add(`scope:${index}`, 'inScope', `Añadir alcance ${index + 1}`, item));
  } else {
    fields.push({id:'need',target:'need',label:'Contexto propuesto · sustituir la necesidad actual',text:output.context,sourceRefs:[]});
  }
  output.criteria.forEach((item, index) => add(`criterion:${index}`, 'criteria', `Añadir criterio ${index + 1}`, item));
  output.questions.forEach((item, index) => add(`question:${index}`, 'questions', `Añadir pregunta ${index + 1}`, item));
  return fields;
}

const readable = value => String(value || '').replace(/<br\s*\/?\s*>/gi, '\n')
  .replace(/<\/(?:p|div|li)>/gi, '\n').replace(/<[^>]*>/g, '')
  .replace(/&nbsp;/gi, ' ').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
  .replace(/&quot;/gi, '"').replace(/&#39;/g, "'").replace(/&amp;/gi, '&').trim();

// AzureIntake stamps these capture wrappers on every read. Compare without those
// timestamps only; keep business metadata and preserve the original raw evidence.
function capturedContentHash(snapshot) {
  const content = copy(snapshot);
  delete content.fetchedAt;
  for (const item of [content.root, ...(content.children || [])]) {
    delete item.fetchedAt;
    if (item.comments) delete item.comments.fetchedAt;
    for (const attachment of item.attachments || []) delete attachment.fetchedAt;
  }
  return hash(content);
}

/** Prepare source and editable draft DTOs. The caller persists through the model. */
export function importSnapshot(state, snapshot, actor, target) {
  requireEditor(actor);
  if (!(target?(target.connectionId&&sameAzureResource(snapshot,target)&&azureSnapshotUrl(snapshot)):snapshotUrl(snapshot)) || !Array.isArray(snapshot.children || []) || !Number.isSafeInteger(snapshot.root?.rev)) {
    fail(502, 'source-scope', 'La fuente Azure no corresponde al ámbito autorizado.');
  }
  let refs;
  try { refs = sourceRefs(snapshot); }
  catch { fail(502, 'source-shape', 'La fuente Azure no tiene una estructura documental válida.'); }
  if (state.sourceSnapshots?.some(source => source.kind === 'azure')) {
    const current = sourceOf(state);
    if (capturedContentHash(current.snapshot) === capturedContentHash(snapshot)) {
      // ADR-010: the discovery-link marker belongs to the stored source, not to a re-import.
      const {origin: _origin, ...unchanged} = copy(current);
      return {sourceSnapshot: unchanged, functional: copy(state.functional)};
    }
  }
  const sourceHash = hash(snapshot);
  const sourceSnapshot = {
    id: `AZ-${snapshot.root.id}-r${snapshot.root.rev}-${sourceHash.slice(0, 12)}`,
    kind: 'azure', version: snapshot.root.rev, sourceHash, ...(target?{azureConnectionId:target.connectionId}:{}),
    retrievedAt: snapshot.fetchedAt || snapshot.root.fetchedAt || new Date().toISOString(),
    snapshot: copy(snapshot), sourceRefs: Object.keys(refs)
  };
  const functional = copy(state.functional);
  if (!functional.title?.trim()) functional.title = readable(snapshot.root.fields['System.Title']);
  if (!functional.need?.trim()) functional.need = readable(snapshot.root.fields['System.Description']);
  return {sourceSnapshot, functional};
}

/** Pure adapter: persistence, jobs and revision reservation belong to the server. */
export function createIntegrations({azureIntake = new AzureIntake(), documentaryAI = new DocumentaryAI()} = {}) {
  const azure = v3AzureLinks(azureIntake);
  return {
    async available() {
      let ai = false;
      try { ai = Boolean(await documentaryAI.available()); } catch { /* Unavailable is a truthful state. */ }
      return {azure: Boolean(azure.configured()), ai};
    },
    async search(query) {
      if (!azure.configured()) fail(503, 'azure-unavailable', 'La lectura Azure no está configurada.');
      if (typeof query !== 'string' || query.length > 120
          || !(query.trim().length >= 2 || /^[0-9]+$/.test(query.trim()))) {
        fail(400, 'invalid-query', 'Escribe un ID o un título de 2 a 120 caracteres.');
      }
      return azure.search(query.trim());
    },
    async read(id) {
      if (!Number.isSafeInteger(id) || id <= 0) fail(400, 'invalid-id', 'El ID Azure debe ser un entero positivo.');
      if (!azure.configured()) fail(503, 'azure-unavailable', 'La lectura Azure no está configurada.');
      return azure.read(id);
    },
    preview(state, input = {}) {
      const selected = options(input), source = sourceOf(state);
      const bounded = boundedContext(documentaryState(state), selected, documentaryAI);
      const preview = documentaryAI.preview(bounded.state, selected);
      return {...preview, caseId: state.id, functionalVersion: state.functionalVersion,
        documentarySourceHash: preview.sourceHash, sourceHash: source.sourceHash,contextCoverage:bounded.contextCoverage};
    },
    async generate(state, actor, input) {
      requireEditor(actor);
      if (!input || Object.keys(input).some(key => !['expectedRevision', 'executionId', 'purpose', 'includeSummary'].includes(key))) {
        fail(400, 'input-fields', 'La solicitud de asistencia contiene campos no permitidos.');
      }
      if (input.expectedRevision !== state.revision) fail(409, 'stale-revision', 'La versión del expediente cambió.');
      if (typeof input.executionId !== 'string' || !/^[-a-zA-Z0-9_]{16,80}$/.test(input.executionId)) {
        fail(400, 'execution-id', 'Identificador de ejecución inválido.');
      }
      const selected = options(input), source = sourceOf(state);
      // Keep V4 provenance separate from V3 journal entries before payload hashing.
      const brokerExecutionId = 'v4-' + hash({caseId:state.id,actorId:actor.id,executionId:input.executionId});
      const bounded = boundedContext(documentaryState(state), selected, documentaryAI);
      const result = await documentaryAI.generate(bounded.state, actor, {
        revision: state.revision, executionId: brokerExecutionId, ...selected
      });
      return {...result, id: input.executionId, executionId: input.executionId, brokerExecutionId, caseId: state.id,
        functionalVersion: state.functionalVersion, functionalBinding: hash(state.functional),
        documentarySourceHash: result.sourceHash, sourceHash: source.sourceHash,
        contextCoverage:bounded.contextCoverage,
        includeSummary: selected.includeSummary, status:'generated-pending-review',
        fields: fieldsFor(result.output, selected.purpose)};
    }
  };
}

/** Comments/job ledger revisions do not obsolete a proposal; functional edits do. */
export function assertProposalCurrent(state, proposal) {
  if (!proposal || proposal.caseId !== state.id) fail(409, 'proposal-binding', 'La propuesta pertenece a otro expediente.');
  if (proposal.status !== 'generated-pending-review' || documentaryHash(proposal.output) !== proposal.outputHash) {
    fail(409, 'proposal-integrity', 'La propuesta no coincide con su salida verificada.');
  }
  const source = sourceOf(state);
  if (proposal.sourceHash !== source.sourceHash || proposal.functionalVersion !== state.functionalVersion
      || proposal.functionalBinding !== hash(state.functional)) {
    fail(409, 'proposal-stale', 'La propuesta está obsoleta respecto al alcance o las fuentes actuales.');
  }
  const selected = options({purpose:proposal.purpose,includeSummary:Boolean(proposal.includeSummary)});
  // Existing proposals without coverage used the complete historical projection.
  const legacy = proposal.contextCoverage
    ? boundedContext(documentaryState(state),selected,{model:proposal.model}).state : documentaryState(state);
  if(proposal.contextCoverage && documentaryHash(legacy.azureIntakes[0].snapshot)!==proposal.documentarySourceHash) {
    fail(409,'proposal-stale','El contexto enviado de la propuesta ya no coincide.');
  }
  validateDocumentaryOutput(proposal.output, proposal.purpose, sourceRefs(legacy.azureIntakes[0].snapshot));
  if (documentaryHash(derivatives(legacy, Boolean(proposal.includeSummary))) !== proposal.derivativesHash) {
    fail(409, 'proposal-stale', 'La orientación o el resumen seleccionado cambiaron.');
  }
  return true;
}

/** Map selected, validated suggestions to a draft; never approve or persist it. */
export function adoption(state, proposal, selection, actor) {
  requireEditor(actor);
  assertProposalCurrent(state, proposal);
  const fields = fieldsFor(proposal.output, proposal.purpose);
  if (!Array.isArray(selection) || !selection.length || selection.length > fields.length
      || new Set(selection).size !== selection.length || selection.some(id => typeof id !== 'string' || !fields.some(field => field.id === id))) {
    fail(400, 'invalid-selection', 'Selecciona únicamente campos de la propuesta vigente.');
  }
  const functional = copy(state.functional);
  for (const id of selection) {
    const field = fields.find(item => item.id === id);
    if (field.target === 'need') functional.need = field.text;
    else if (field.target === 'inScope') {
      if (!functional.inScope.includes(field.text)) functional.inScope.push(field.text);
    } else {
      const rowId = `AI-${field.target === 'criteria' ? 'CR' : 'Q'}-${hash([proposal.id, id]).slice(0, 16)}`;
      if (functional[field.target].some(item => item.id === rowId)) fail(409, 'already-adopted', 'Este campo ya fue incorporado.');
      if (field.target === 'criteria') functional.criteria.push({id:rowId,text:field.text,expectedOutcome:field.text,sourceRefs:[...field.sourceRefs],reviewerId:''});
      else functional.questions.push({id:rowId,text:field.text,ownerId:state.assignments.functionalOwnerId,
        blocking:true,answer:'',rationale:''});
    }
  }
  if (functional.criteria.length > 200 || functional.questions.length > 200) {
    fail(413, 'draft-limit', 'La selección supera el límite de criterios o preguntas del expediente.');
  }
  return functional;
}
