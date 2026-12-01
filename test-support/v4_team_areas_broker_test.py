"""Broker boundary for Mis áreas (historia 2026-12-01-onboarding-v4-mis-areas).

The optional request field `team` (active catalog + own membership) is validated; the model
output `teamAreas` passes only for intent `propose`, is dropped for `ask`, and any shape with
a person target is rejected. Run: python3 -I test-support/v4_team_areas_broker_test.py
"""
import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('v4_broker', ROOT / 'scripts/onboarding-v4-hermes-broker.py')
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

context = {'manifest': {'hash': 'a' * 64, 'sources': []}, 'sources': [], 'primarySearchCompleted': True, 'coverage': 'case-only'}
base = {'runId': 'run-a', 'actorId': 'actor-a', 'caseId': 'case-a', 'scope': {'clientId': None, 'projectId': None},
        'context': context, 'history': [], 'text': 'cámbiame a QA', 'intent': 'propose'}
team = {'areas': [{'id': 'product', 'name': 'Producto'}, {'id': 'qa', 'name': 'QA'}],
        'membership': {'actorId': 'actor-a', 'primaryAreaId': 'product', 'areaIds': ['product']}}


def rejects(fn, *args):
    try:
        fn(*args)
    except ValueError:
        return True
    return False


# Request: `team` is optional and strictly shaped.
m.validate_request(dict(base))
m.validate_request({**base, 'team': team})
m.validate_request({**base, 'team': {**team, 'membership': None}})
assert rejects(m.validate_request, {**base, 'team': {**team, 'personId': 'other'}}), 'extra team key accepted'
assert rejects(m.validate_request, {**base, 'team': {'areas': [{'id': 'qa'}], 'membership': None}}), 'area without name accepted'
assert rejects(m.validate_request, {**base, 'team': {**team, 'membership': {'actorId': 'x', 'roles': ['editor']}}}), 'membership with roles accepted'


def output(payload, intent):
    return m.parse_output({'answer': json.dumps(payload), 'toolTrace': []}, {**base, 'intent': intent})


proposal = {'text': 'Propuesta de áreas.', 'operations': [], 'citations': [], 'teamAreas': {'areas': ['product', 'qa'], 'primaryAreaId': 'qa'}}
assert output(proposal, 'propose')['teamAreas'] == {'areas': ['product', 'qa'], 'primaryAreaId': 'qa'}
assert 'teamAreas' not in output(proposal, 'ask'), 'ask must drop teamAreas'
for bad in ({'areas': ['qa'], 'primaryAreaId': 'qa', 'personId': 'other'},
            {'areas': 'qa', 'primaryAreaId': 'qa'},
            {'areas': [1], 'primaryAreaId': 'qa'},
            {'areas': ['qa'], 'primaryAreaId': 7}):
    assert rejects(output, {**proposal, 'teamAreas': bad}, 'propose'), f'invalid teamAreas accepted: {bad}'
print('team-areas-broker: PASS')
