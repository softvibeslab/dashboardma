import copy
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('budget_broker', ROOT / 'scripts/onboarding-v4-hermes-broker.py')
broker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(broker)
worker = broker.worker
profile = broker.load_profile(ROOT / 'integrations/hermes/onboarding-v4')
PROMPT = json.dumps({'intent': 'ask', 'text': '¿Qué falta en este requerimiento? 🚀', 'caseId': 'synthetic'}, ensure_ascii=False)


def budget():
    cls = getattr(worker, 'ProviderContextBudget', None)
    return cls(PROMPT) if cls else None


def prepare(policy, body):
    return policy.prepare(body) if policy else copy.deepcopy(body)


def body(history=None):
    return {'model': broker.MODEL, 'tools': worker.TOOLS, 'messages': [
        {'role': 'system', 'content': profile['system'] + '\n\n' + broker.OUTPUT_INSTRUCTIONS},
        *(history or []), {'role': 'user', 'content': PROMPT}], 'max_tokens': 2000, 'stream': True}


def add_tools(value, count=4, start=0, text=None):
    calls = []
    results = []
    for index in range(start, start + count):
        call_id = 'call-' + str(index)
        calls.append({'id': call_id, 'type': 'function', 'function': {'name': 'authorized_context', 'arguments': '{}'}})
        sources = [{'id': f'source-{index}-{n}', 'kind': 'case-field', 'scope': 'case', 'version': 1,
                    'contentHash': str(n) * 64, 'locator': 'functional.need', 'coverage': 'complete',
                    'text': text or ('Evidence ' + str(n) + ' ') * 180} for n in range(3)]
        results.append({'role': 'tool', 'tool_call_id': call_id, 'content': json.dumps({'sources': sources, 'coverage': 'captured'}, ensure_ascii=False)})
    value['messages'].append({'role': 'assistant', 'content': None, 'tool_calls': calls})
    value['messages'].extend(results)


class ContextBudgetTests(unittest.TestCase):
    def assert_fits(self, value):
        wire = broker.build_provider_request(value)
        self.assertLessEqual(len(worker.encode(value)), 40000)
        self.assertLessEqual(len(worker.encode(wire)), 40000)
        self.assertIn(PROMPT, [m.get('content') for m in value['messages'] if m['role'] == 'user'])

    def test_large_history_and_four_reads_fit_without_changing_originals(self):
        value = body([{'role': role, 'content': str(n) + ('Long prior conversation. ' * 700)}
                      for n in range(6) for role in ('user', 'assistant')])
        add_tools(value)
        original = copy.deepcopy(value)
        policy = budget()
        bounded = prepare(policy, value)
        self.assert_fits(bounded)
        self.assertEqual(value, original)
        self.assertEqual(len([m for m in bounded['messages'] if m['role'] == 'tool']), 4)
        self.assertEqual(bounded['messages'][0]['content'].split('\n\nContext window:')[0], original['messages'][0]['content'])

    def test_four_reads_without_history_use_one_total_budget(self):
        value = body()
        add_tools(value)
        policy = budget()
        bounded = prepare(policy, value)
        self.assert_fits(bounded)
        tool_messages = [m for m in bounded['messages'] if m['role'] == 'tool']
        self.assertTrue(any(json.loads(m['content']).get('partial') for m in tool_messages))
        for message in tool_messages:
            result = json.loads(message['content'])
            original = json.loads(next(m['content'] for m in value['messages'] if m.get('tool_call_id') == message['tool_call_id']))
            originals = {s['id']: s for s in original['sources']}
            for source in result['sources']:
                for key in ('id', 'version', 'contentHash', 'locator'):
                    self.assertEqual(source[key], originals[source['id']][key])
                self.assertTrue(originals[source['id']]['text'].startswith(source['text']))
            self.assertEqual(set(policy.reads[message['tool_call_id']]['sourceIds']), {s['id'] for s in result['sources']})

    def test_two_rounds_and_escaped_unicode_preserve_call_pairs_and_sent_reads(self):
        policy = budget()
        value = body([{'role': 'user', 'content': 'Previously asked'}, {'role': 'assistant', 'content': 'x' * 9000}])
        add_tools(value, count=2, text='"\\😀\n' * 800)
        first = prepare(policy, value)
        self.assert_fits(first)
        already_read = {key: set(item['sourceIds']) for key, item in policy.reads.items()}
        add_tools(value, count=2, start=2, text='"\\😀\n' * 800)
        second = prepare(policy, value)
        self.assert_fits(second)
        calls = {c['id'] for m in second['messages'] for c in m.get('tool_calls', [])}
        self.assertEqual(calls, {m['tool_call_id'] for m in second['messages'] if m['role'] == 'tool'})
        for key, sources in already_read.items():
            self.assertTrue(sources <= set(policy.reads[key]['sourceIds']))

    def test_small_request_remains_identical(self):
        value = body()
        self.assertEqual(prepare(budget(), value), value)

    def test_omitted_source_is_not_reported_read_or_accepted_as_a_citation(self):
        value = body()
        add_tools(value, text='Short original evidence.')
        originals = []
        for message in value['messages']:
            if message['role'] != 'tool':
                continue
            result = json.loads(message['content'])
            template = result['sources'][0]
            result['sources'] = [{**template, 'id': message['tool_call_id'] + '-source-' + str(n), 'locator': 'location-' + 'x' * 900}
                                 for n in range(8)]
            originals.extend(result['sources'])
            message['content'] = json.dumps(result)
        policy = budget()
        bounded = prepare(policy, value)
        self.assert_fits(bounded)
        read = {source for item in policy.reads.values() for source in item['sourceIds']}
        omitted = {s['id'] for s in originals} - read
        self.assertTrue(omitted, 'metadata pressure must disclose omissions instead of claiming full reads')
        context = {'manifest': {'sources': [{k: v for k, v in s.items() if k != 'text'} for s in originals]}}
        answer = {'text': 'Answer', 'operations': [], 'citations': [next(iter(omitted))], 'coverage': 'partial'}
        with self.assertRaises(ValueError):
            broker.parse_output({'answer': json.dumps(answer), 'toolTrace': [{'status': 'executed', 'sourceIds': list(read)}]},
                                {'intent': 'ask', 'context': context})

    def test_oversized_current_instruction_is_never_silently_cut(self):
        value = body()
        value['messages'][-1]['content'] = PROMPT + 'x' * 40000
        cls = getattr(worker, 'ProviderContextBudget', None)
        policy = cls(value['messages'][-1]['content']) if cls else None
        with self.assertRaisesRegex(ValueError, 'context-limit'):
            broker.build_provider_request(prepare(policy, value))


if __name__ == '__main__':
    unittest.main()
