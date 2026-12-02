"""Linux staging only: pinned AIAgent + bwrap + deterministic inference, never a provider."""
import copy
import importlib.util
import json
from pathlib import Path
import time

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('finalization_broker', ROOT / 'scripts/onboarding-v4-hermes-broker.py')
broker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(broker)
profile = ROOT / 'integrations/hermes/onboarding-v4'
source = {'id': 'synthetic-source', 'kind': 'case-field', 'scope': 'case', 'version': 1,
          'contentHash': 'b' * 64, 'locator': 'functional.need', 'coverage': 'complete',
          'text': 'Human review is required before release.'}
context = {'manifest': {'hash': 'a' * 64, 'sources': [{k: v for k, v in source.items() if k != 'text'}]},
           'sources': [source], 'primarySearchCompleted': True, 'coverage': 'case-only',
           'section': 'functional', 'revision': 1}
request = {'runId': 'synthetic-finalization', 'actorId': 'synthetic-editor', 'caseId': 'synthetic-case',
           'scope': {'clientId': None, 'projectId': None}, 'context': context, 'history': [],
           'text': 'What must happen before release?', 'intent': 'ask'}
replies = {
    'ask': {'text': 'Falta revisión humana.', 'operations': [], 'citations': [source['id']], 'coverage': 'case-only'},
    'propose': {'text': 'Propongo registrar la revisión requerida.', 'operations': [
        {'key': 'need-review', 'op': 'set', 'field': 'need', 'value': 'Human review is required before release.',
         'evidenceRefs': [source['id']], 'explanation': 'La fuente requiere revisión humana.'}],
        'citations': [source['id']], 'coverage': 'case-only'},
    'documentary': {'schema': 'synthetic.documentary.test', 'purpose': 'summary',
                    'businessNeed': {'text': 'Revisión humana requerida.', 'sourceRefs': [source['id']]}},
    'diagnose': {'status': 'needs-answers', 'summary': 'Confirmar la revisión humana.',
                 'findings': [{'kind': 'known', 'text': 'Requiere revisión humana.', 'sourceRefs': [source['id']]}],
                 'questions': []}}
original_builder, original_completion = broker.build_provider_request, broker.native.completion
results = []


def run_case(intent, violate_final=False):
    measured = []

    def builder(body):
        wire = original_builder(body)
        measured.append({'body': copy.deepcopy(body), 'wire': copy.deepcopy(wire)})
        return wire

    def completion(*args, **kwargs):
        ordinal = len(measured)
        if measured[-1]['wire'].get('tool_choice') == 'none' and not violate_final:
            return original_completion(json.dumps(replies[intent], ensure_ascii=False))
        name = 'authorized_context' if ordinal == 1 else 'read_authorized_source'
        arguments = {} if ordinal == 1 else {'sourceId': source['id'], 'version': 1}
        return original_completion(calls=[{'id': f'synthetic-read-{ordinal}', 'type': 'function',
            'function': {'name': name, 'arguments': json.dumps(arguments)}}])

    broker.build_provider_request, broker.native.completion = builder, completion
    req = {**request, 'runId': 'synthetic-finalization-' + intent, 'intent': intent}
    if intent == 'documentary':
        req['documentary'] = {'purpose': 'summary', 'prompt': 'Return the specified synthetic documentary JSON.'}
    if intent == 'diagnose':
        req['diagnosis'] = {'prompt': 'Return the specified synthetic diagnosis JSON.'}
    before = copy.deepcopy(req)
    started = time.monotonic()
    try:
        result = broker.run_native(profile, request=req, real=False, fixture_reply=replies[intent])
    except ValueError as error:
        if not violate_final:
            raise
        assert str(error) == 'invalid-output', str(error)
        result = None
    finally:
        broker.build_provider_request, broker.native.completion = original_builder, original_completion
    assert req == before
    assert len(measured) == 3, len(measured)
    assert all(row['body'].get('tool_choice') != 'none' and row['wire'].get('tool_choice') != 'none' for row in measured[:2])
    assert measured[2]['body']['tool_choice'] == measured[2]['wire']['tool_choice'] == 'none'
    assert all(row['body']['tools'] == broker.worker.TOOLS for row in measured)
    assert all(len(broker.encode(row[side])) <= 40000 for row in measured for side in ('body', 'wire'))
    if violate_final:
        assert result is None, 'A tool call from the final round must not be accepted as a final answer'
        assert time.monotonic() - started < 30, 'Reject the final tool call before the native retry loop reaches its deadline'
    else:
        assert result['inferenceRequests'] == 3 and result['providerRequests'] == 0
        assert len(result['toolTrace']) == 2 and all(row['sourceIds'] == [source['id']] for row in result['toolTrace'])
        assert all(result['isolation'].values())
        if intent == 'documentary':
            assert result['documentaryOutput'] == replies[intent]
        elif intent == 'diagnose':
            assert result['diagnosisOutput'] == replies[intent]
        else:
            assert result['text'] == replies[intent]['text'] and result['citations'] == [source['id']]
    return {'intent': intent, 'violateFinal': violate_final, 'inferences': len(measured), 'providerRequests': 0,
            'maxBodyBytes': max(len(broker.encode(row['body'])) for row in measured),
            'maxProviderBytes': max(len(broker.encode(row['wire'])) for row in measured), 'result': 'PASS'}


for intent in replies:
    results.append(run_case(intent))
results.append(run_case('ask', violate_final=True))
print(json.dumps({'result': 'PASS', 'nativeRuntime': broker.HERMES_COMMIT, 'providerRequests': 0,
                  'productionWrites': 0, 'results': results}))
