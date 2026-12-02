#!/usr/bin/env python3
"""Operator-only, one-stage diagnostic using the deployed native runner.

Only actorId=synthetic-ecosystem-smoke is accepted. No Broker instance, socket,
daemon, job database, service restart or case write is used. The native runner
retains its existing isolation, three-request budget and deadline. This command
does perform real inference when invoked; local tests use a fake broker instead.
"""
import argparse
import contextlib
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import sys
import tempfile
import time
import traceback

SAFE_CODES = frozenset({
    'invalid-synthetic-actor', 'diagnostic-input-limit', 'diagnostic-input-schema',
    'input-schema', 'context-limit', 'inference-budget', 'provider-schema-denied',
    'credential-expired', 'provider-unavailable', 'provider-incomplete',
    'provider-output-limit', 'timeout', 'native-worker-failed', 'invalid-output',
    'profile-mismatch', 'profile-unavailable', 'profile-config-invalid',
    'profile-resource-invalid', 'profile-context-limit', 'profile-changed',
    'source-unbound', 'scope-required', 'capability-denied', 'tool-budget',
    'tool-arguments-denied', 'tool-result-missing', 'isolation-failed',
    'worker-input-limit', 'inference-limit',
})
STAGES = frozenset({'functional-overview', 'scope', 'rules', 'acceptance',
                    'business-context', 'quality-security',
                    'implementation-handoff', 'questions'})


def wire_size(value):
    return len(json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode())


def safe_error(error):
    # Never emit exception text unless it exactly matches a fixed operational code.
    code = str(error)
    return {'class': type(error).__name__,
            'code': code if code in SAFE_CODES else 'unclassified',
            'frames': [{'file': Path(frame.filename).name, 'line': frame.lineno,
                        'name': frame.name}
                       for frame in traceback.extract_tb(error.__traceback__)[-12:]]}


def output_shape(raw):
    result = {'answerType': type(raw).__name__,
              'answerBytes': len(raw.encode()) if isinstance(raw, str) else None}
    try:
        value = json.loads(raw)
    except (TypeError, ValueError):
        return {**result, 'json': False}
    result.update({'json': True, 'rootType': type(value).__name__})
    if not isinstance(value, dict):
        return result
    operations = value.get('operations')
    citations = value.get('citations')
    references = [item for operation in operations if isinstance(operation, dict)
                  and isinstance(operation.get('evidenceRefs'), list)
                  for item in operation['evidenceRefs']] if isinstance(operations, list) else []
    result.update({
        'operationsType': type(operations).__name__,
        'operations': len(operations) if isinstance(operations, list) else None,
        'operationTypes': sorted({type(item).__name__ for item in operations}) if isinstance(operations, list) else [],
        'evidenceRefTypes': sorted({type(item).__name__ for item in references}),
        'evidenceRefsContainerTypes': sorted({type(item.get('evidenceRefs')).__name__ for item in operations if isinstance(item, dict)}) if isinstance(operations, list) else [],
        'citationsType': type(citations).__name__,
        'citations': len(citations) if isinstance(citations, list) else None,
        'citationTypes': sorted({type(item).__name__ for item in citations}) if isinstance(citations, list) else [],
        'sections': len(value['sections']) if isinstance(value.get('sections'), list) else None,
        'questions': len(value['questions']) if isinstance(value.get('questions'), list) else None,
    })
    return result


def stage_name(request):
    prompt = request.get('documentary', {}).get('prompt') or request.get('diagnosis', {}).get('prompt') or request.get('text')
    try:
        value = json.loads(prompt)
    except (TypeError, ValueError):
        return 'unknown'
    stage = value.get('stage') if isinstance(value, dict) else None
    return stage if isinstance(stage, str) and stage in STAGES else 'unknown'


def run(broker_path, payload_path, profile_dir=None, output=None):
    output = output or sys.stdout
    def emit(event, **values):
        output.write(json.dumps({'event': event, **values}, ensure_ascii=False) + '\n')
        output.flush()
    started = time.monotonic()
    counters = {'providerRequests': 0}
    try:
        payload_file = Path(payload_path)
        if not payload_file.is_file() or payload_file.stat().st_size > 120000:
            raise ValueError('diagnostic-input-limit')
        raw = payload_file.read_bytes()
        request = json.loads(raw)
        if not isinstance(request, dict):
            raise ValueError('diagnostic-input-schema')
        if request.get('actorId') != 'synthetic-ecosystem-smoke':
            raise ValueError('invalid-synthetic-actor')
        broker_file = Path(broker_path).resolve(strict=True)
        # Broker imports are passive. Suppress incidental prints from imports or
        # runtime helpers; only emit() writes to the original output stream.
        sys.dont_write_bytecode = True
        with open(os.devnull, 'w') as quiet, contextlib.redirect_stdout(quiet), contextlib.redirect_stderr(quiet):
            spec = importlib.util.spec_from_file_location('v4_isolated_stage_diagnostic_broker', broker_file)
            broker = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(broker)
            broker.validate_request(request)
            resolved_profile = Path(profile_dir).resolve(strict=True) if profile_dir else broker_file.parent.parent / 'integrations/hermes/onboarding-v4'
            provider, parse_output = broker.provider, broker.parse_output

            def measured_provider(body, timeout):
                counters['providerRequests'] += 1
                number = counters['providerRequests']
                if number > 3:
                    raise ValueError('inference-budget')
                before = time.monotonic()
                emit('provider-start', request=number, inputBytes=wire_size(body), timeoutSeconds=round(timeout, 3))
                try:
                    completion, usage = provider(body, timeout)
                    safe_usage = {key: usage[key] for key in ('input_tokens', 'output_tokens', 'total_tokens')
                                  if isinstance(usage, dict) and type(usage.get(key)) is int}
                    choices = completion.get('choices', []) if isinstance(completion, dict) else []
                    tool_calls = sum(len(choice.get('message', {}).get('tool_calls', [])) for choice in choices if isinstance(choice, dict))
                    emit('provider-returned', request=number, milliseconds=round(1000*(time.monotonic()-before)), outputBytes=wire_size(completion), toolCalls=tool_calls, usage=safe_usage)
                    return completion, usage
                except Exception as error:
                    emit('provider-failed', request=number, milliseconds=round(1000*(time.monotonic()-before)), error=safe_error(error))
                    raise

            def measured_parse(result, active_request):
                emit('parse-start', shape=output_shape(result.get('answer')))
                before = time.monotonic()
                try:
                    parsed = parse_output(result, active_request)
                    emit('parse-returned', milliseconds=round(1000*(time.monotonic()-before)))
                    return parsed
                except Exception as error:
                    emit('parse-failed', milliseconds=round(1000*(time.monotonic()-before)), error=safe_error(error))
                    raise

            broker.provider, broker.parse_output = measured_provider, measured_parse
            hashes = {'broker': hashlib.sha256(broker_file.read_bytes()).hexdigest()}
            for key, name in [('worker', 'onboarding-v4-hermes-worker.py'), ('runtimeUtilities', 'v3-hermes-agent-probe.py')]:
                file = broker_file.with_name(name)
                if file.is_file():
                    hashes[key] = hashlib.sha256(file.read_bytes()).hexdigest()
            emit('diagnostic-start', stage=stage_name(request), inputBytes=len(raw), requestHash=hashlib.sha256(raw).hexdigest(), codeHashes=hashes)
            previous_scratch = os.environ.get('V4_HERMES_SCRATCH')
            try:
                with tempfile.TemporaryDirectory(prefix='v4-isolated-diagnostic-') as scratch:
                    os.chmod(scratch, 0o700)
                    os.environ['V4_HERMES_SCRATCH'] = scratch
                    # Deliberately no Broker(), serve(), socket access or jobs.sqlite.
                    broker.run_native(profile_dir=resolved_profile, request=request, real=True)
            finally:
                broker.provider, broker.parse_output = provider, parse_output
                if previous_scratch is None:
                    os.environ.pop('V4_HERMES_SCRATCH', None)
                else:
                    os.environ['V4_HERMES_SCRATCH'] = previous_scratch
        emit('diagnostic-completed', **counters, milliseconds=round(1000*(time.monotonic()-started)))
        return 0
    except Exception as error:
        emit('diagnostic-failed', **counters, milliseconds=round(1000*(time.monotonic()-started)), error=safe_error(error))
        return 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('broker', help='Path to the deployed onboarding-v4-hermes-broker.py')
    parser.add_argument('payload', help='Path to the preserved synthetic stage request (no credentials)')
    parser.add_argument('--profile-dir', help='Existing profile directory; defaults to the broker repository integration')
    args = parser.parse_args()
    return run(args.broker, args.payload, args.profile_dir)


if __name__ == '__main__':
    raise SystemExit(main())
