"""Deterministic provider-wire checks; no runtime installation or network needed."""
import copy
import importlib.util
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('finalization_worker', ROOT / 'scripts/onboarding-v4-hermes-worker.py')
worker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(worker)


class FinalizationBudgetTests(unittest.TestCase):
    def body(self):
        return {'model': worker.MODEL, 'tools': copy.deepcopy(worker.TOOLS),
                'messages': [{'role': 'system', 'content': 'Synthetic policy.'},
                             {'role': 'user', 'content': 'Synthetic question.'}]}

    def test_final_round_disables_tools_on_actual_responses_wire_without_removing_tools(self):
        body = self.body()
        body['tool_choice'] = 'none'
        before = copy.deepcopy(body)
        wire = worker.build_provider_request(body)
        self.assertEqual(wire.get('tool_choice'), 'none')
        self.assertEqual([tool['name'] for tool in wire['tools']], list(worker.ALLOWED))
        self.assertEqual(body, before)

    def test_earlier_rounds_keep_tools_available_and_final_round_keeps_prior_reads(self):
        body = self.body()
        self.assertNotEqual(worker.build_provider_request(body).get('tool_choice'), 'none')
        body['messages'].extend([
            {'role': 'assistant', 'content': None, 'tool_calls': [{'id': 'synthetic-call', 'type': 'function',
                'function': {'name': 'authorized_context', 'arguments': '{}'}}]},
            {'role': 'tool', 'tool_call_id': 'synthetic-call',
             'content': '{"sources":[{"id":"synthetic-source","text":"Human review is required."}]}'}])
        body['tool_choice'] = 'none'
        prepared = worker.ProviderContextBudget('Synthetic question.').prepare(body)
        wire = worker.build_provider_request(prepared)
        self.assertEqual(wire.get('tool_choice'), 'none')
        self.assertEqual(wire['input'][-1]['call_id'], 'synthetic-call')
        self.assertIn('Human review is required.', wire['input'][-1]['output'])
        self.assertLessEqual(len(worker.encode(prepared)), 40000)
        self.assertLessEqual(len(worker.encode(wire)), 40000)

    def test_final_choice_is_included_in_the_serialized_budget(self):
        body = self.body()
        body['tool_choice'] = 'none'
        body['messages'][-1]['content'] = 'x' * 40001
        with self.assertRaisesRegex(ValueError, '^context-limit$'):
            worker.build_provider_request(body)


if __name__ == '__main__':
    unittest.main()
