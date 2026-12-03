"""Operator-only Linux proof: isolated pinned Hermes, synthetic data only."""
import importlib.util
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('budget_native_broker', ROOT / 'scripts/onboarding-v4-hermes-broker.py')
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
profile = ROOT / 'integrations/hermes/onboarding-v4'
sources = [{'id': 'synthetic-source-' + str(n), 'kind': 'case-field', 'scope': 'case', 'version': 1,
            'contentHash': str(n) * 64, 'locator': 'functional.need', 'coverage': 'complete',
            'text': ('Evidence requires human review before release. ' * 140)} for n in range(4)]
context = {'manifest': {'hash': 'a' * 64, 'sources': [{k: v for k, v in s.items() if k != 'text'} for s in sources]},
           'sources': sources, 'primarySearchCompleted': True, 'coverage': {'partial': False}, 'section': 'context', 'revision': 1}
request = {'runId': 'synthetic-budget', 'actorId': 'synthetic-editor', 'caseId': 'synthetic-case',
           'scope': {'clientId': None, 'projectId': None}, 'context': context, 'text': '¿Qué falta para publicar?', 'intent': 'ask',
           'history': [{'role': role, 'content': 'Conversación sintética. ' * 120} for _ in range(3) for role in ('user', 'assistant')]}
reply = {'text': 'Falta la revisión humana antes de publicar.', 'operations': [], 'citations': ['synthetic-source-0'], 'coverage': 'captured excerpts'}
original_builder, original_completion = m.build_provider_request, m.native.completion
results = []
for batches in (() if '--real-only' in sys.argv else (1, 2)):
    sizes = []
    completion_count = [0]

    def measured(body):
        wire = original_builder(body)
        sizes.append({'bodyBytes': len(m.encode(body)), 'providerBytes': len(m.encode(wire))})
        return wire

    def calls(start, count):
        return [{'id': f'budget-call-{index}', 'type': 'function', 'function': {
            'name': 'authorized_context' if index == 0 else 'read_authorized_source',
            'arguments': '{}' if index == 0 else json.dumps({'sourceId': f'synthetic-source-{index}', 'version': 1})}}
                for index in range(start, start + count)]

    def completion(*args, **kwargs):
        completion_count[0] += 1
        if completion_count[0] == 1:
            return original_completion(calls=calls(0, 4 if batches == 1 else 2))
        if completion_count[0] == 2 and batches == 2:
            return original_completion(calls=calls(2, 2))
        return original_completion(*args, **kwargs)

    m.build_provider_request, m.native.completion = measured, completion
    result = m.run_native(profile, request={**request, 'runId': 'synthetic-budget-' + str(batches)}, real=False, fixture_reply=reply)
    assert result['text'] == reply['text'] and result['providerRequests'] == 0
    assert all(result['isolation'].values()) and len(result['toolTrace']) == 4
    assert all(row['bodyBytes'] <= 40000 and row['providerBytes'] <= 40000 for row in sizes)
    assert any('synthetic-source-0' in row['sourceIds'] for row in result['toolTrace'])
    results.append({'batches': batches, 'toolCalls': len(result['toolTrace']), 'inferences': result['inferenceRequests'], 'sizes': sizes,
                    'partialReadCount': sum(len(row['partialSourceIds']) for row in result['toolTrace'])})
m.build_provider_request, m.native.completion = original_builder, original_completion
if '--real-only' in sys.argv:
    sizes = []
    def measured_real(body):
        wire = original_builder(body)
        sizes.append({'bodyBytes': len(m.encode(body)), 'providerBytes': len(m.encode(wire))})
        return wire
    m.build_provider_request = measured_real
    result = m.run_native(profile, request={**request, 'runId': 'synthetic-budget-real',
        'text': 'Lee authorized_context y responde en español qué debe ocurrir antes de publicar. Cita la fuente leída y señala si la lectura es parcial. No propongas cambios.'}, real=True)
    assert result['text'] and result['operations'] == []
    assert result['providerRequests'] in (2, 3) and all(result['isolation'].values())
    read = {source for item in result['toolTrace'] for source in item['sourceIds']}
    assert result['citations'] and set(result['citations']) <= read
    results.append({'mode': 'real-provider', 'providerRequests': result['providerRequests'], 'sizes': sizes,
                    'readSourceCount': len(read), 'citationsVerified': True, 'profileRevision': result['profile']['profileRevision']})
print(json.dumps({'result': 'PASS', 'nativeRuntime': m.HERMES_COMMIT, 'productionWrites': 0,
                  'providerRequests': sum(item.get('providerRequests', 0) for item in results), 'results': results}))
