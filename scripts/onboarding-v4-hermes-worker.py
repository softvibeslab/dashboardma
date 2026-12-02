"""V4 native AIAgent worker. Profile resources are read-only; provider I/O uses IPC.

Importing this module is side-effect free so its protocol/permission functions can
be tested without a provider or a Hermes installation.
"""
import copy
import hashlib
import json
import os
from pathlib import Path
import re
import socket
import sys
from types import MappingProxyType

PROFILE_ID = 'onboarding-v4'
MODEL = 'gpt-6.1-sol'
HERMES_COMMIT = 'ae2a81ccc00e9b7c06301523e5bb09608397149c'
SKILLS = ('v4-case-context', 'v4-document-analysis', 'v4-functional-summary',
          'v4-functional-enrichment', 'v4-gap-analysis', 'v4-project-connections',
          'v4-proposal-apply', 'v4-job-status')
BLOCKED = ('terminal', 'read_file', 'write_file', 'execute_code', 'memory',
           'session_search', 'delegate_task', 'web_search', 'skill_manage', 'tool_call', 'apply')


def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode('utf-8')


def schema(name, description, properties, required=()):
    return {'type': 'function', 'function': {'name': name, 'description': description,
            'parameters': {'type': 'object', 'properties': properties,
                           'required': list(required), 'additionalProperties': False}}}


TEXT = {'type': 'string', 'minLength': 1, 'maxLength': 1000}
LIMIT = {'type': 'integer', 'minimum': 1, 'maximum': 10}
TOOLS = [
    schema('authorized_context', 'Read captured case context and authorized source excerpts.', {}),
    schema('search_project_knowledge', 'Search the current project first, within captured authorized excerpts.',
           {'query': TEXT, 'limit': LIMIT}, ('query',)),
    schema('search_related_knowledge', 'After primary search, search authorized same-client or approved common excerpts.',
           {'query': TEXT, 'scope': {'type': 'string', 'enum': ['same-client', 'common']}, 'limit': LIMIT}, ('query', 'scope')),
    schema('read_authorized_source', 'Read a captured source version and locator, never an arbitrary file or URL.',
           {'sourceId': TEXT, 'version': {'anyOf': [{'type': 'string'}, {'type': 'integer'}]}, 'locator': TEXT}, ('sourceId', 'version')),
    schema('v4_job_status', 'Read the current authorized run status; does not reexecute work.', {'runId': TEXT}, ('runId',))
]
ALLOWED = tuple(tool['function']['name'] for tool in TOOLS)


def build_provider_request(body):
    if not isinstance(body, dict) or body.get('model') != MODEL or body.get('tools') != TOOLS:
        raise ValueError('provider-schema-denied')
    if len(encode(body)) > 40000:
        raise ValueError('context-limit')
    inputs, instructions = [], []
    for message in body.get('messages', []):
        role = message.get('role')
        if role in ('system', 'developer'):
            instructions.append(message['content'])
        elif role == 'tool':
            inputs.append({'type': 'function_call_output', 'call_id': message['tool_call_id'], 'output': message['content']})
        elif role in ('user', 'assistant'):
            if message.get('content'):
                inputs.append({'role': role, 'content': message['content']})
            for call in message.get('tool_calls', []):
                name = call['function']['name']
                if name not in ALLOWED:
                    raise ValueError('capability-denied')
                inputs.append({'type': 'function_call', 'call_id': call['id'], 'name': name, 'arguments': call['function']['arguments']})
        else:
            raise ValueError('provider-schema-denied')
    tools = [{'type': 'function', **tool['function']} for tool in TOOLS]
    result = {'model': MODEL, 'instructions': '\n'.join(instructions), 'input': inputs, 'tools': tools,
              'store': False, 'stream': True, 'reasoning': {'effort': 'low'}, 'max_output_tokens': 2000}
    if body.get('tool_choice') == 'none':
        result['tool_choice'] = 'none'
    if len(encode(result)) > 40000:
        raise ValueError('context-limit')
    return result


class ProviderContextBudget:
    """Budget the actual wire, including nested JSON, before any provider request.

    Original captures/history stay untouched. Reads record the union actually sent
    across this run, even if an older excerpt is shortened in a later request.
    """
    def __init__(self, prompt):
        self.prompt = prompt
        self.sent = {}
        self.reads = {}

    @staticmethod
    def fits(body):
        try:
            build_provider_request(body)
            return True
        except ValueError as error:
            if str(error) != 'context-limit':
                raise
            return False

    def prepare(self, original):
        body = copy.deepcopy(original)
        messages = body['messages']
        # Reuse the exact prior tool excerpts, not the larger in-memory originals.
        for message in messages:
            if message.get('role') == 'tool' and message.get('tool_call_id') in self.sent:
                message['content'] = self.sent[message['tool_call_id']]
        positions = [i for i, m in enumerate(messages) if m.get('role') == 'user' and m.get('content') == self.prompt]
        if not positions:
            raise ValueError('provider-schema-denied')
        current = positions[-1]
        # Whole oldest turns go first. System policy and the current instruction are immutable.
        removed = False
        while not self.fits(body):
            start = next((i for i, m in enumerate(messages[:current]) if m.get('role') not in ('system', 'developer')), None)
            if start is None:
                break
            end = next((i for i in range(start + 1, current) if messages[i].get('role') == 'user'), current)
            del messages[start:end]
            current -= end - start
            if not removed:
                system = next((m for m in messages if m.get('role') == 'system'), None)
                if system:
                    system['content'] += '\n\nContext window: older conversation turns were omitted to fit. Use current sources; ask for clarification if prior details are needed.'
                removed = True
        if not self.fits(body):
            self.compact_tools(body)
        if not self.fits(body):
            # No silent truncation of a human instruction or of the system policy.
            raise ValueError('context-limit')
        for message in messages:
            if message.get('role') != 'tool':
                continue
            call_id = message['tool_call_id']
            self.sent[call_id] = message['content']
            read = source_trace(json.loads(message['content']))
            previous = self.reads.get(call_id, {'sourceIds': [], 'partialSourceIds': []})
            self.reads[call_id] = {key: sorted(set(previous[key]) | set(read[key])) for key in previous}
        return body

    def compact_tools(self, body):
        tools = []
        for message in body['messages']:
            if message.get('role') == 'tool':
                result = json.loads(message['content'])
                if isinstance(result.get('sources'), list):
                    tools.append((message, result))
        if not tools:
            return
        # Remove duplicate evidence in this request while keeping its first exact citation.
        seen = set()
        retained = []
        for message, result in tools:
            sources = []
            for source in result['sources']:
                identity = encode({key: source.get(key) for key in ('id', 'version', 'contentHash', 'locator', 'text')})
                if identity not in seen:
                    sources.append(source)
                    seen.add(identity)
            retained.append((message, result, sources))

        def render(limit):
            for message, original, sources in retained:
                result = copy.deepcopy(original)
                result['sources'] = []
                shortened = False
                for source in sources:
                    item = dict(source)
                    if len(item.get('text', '')) > limit:
                        item['text'] = item['text'][:limit]
                        item['coverage'] = 'partial'
                        shortened = True
                    result['sources'].append(item)
                omitted = len(original['sources']) - len(sources)
                if shortened or omitted:
                    result['partial'] = True
                    result['coverage'] = 'partial: excerpts selected within the total context budget; original sources preserved'
                    result['omittedSourceCount'] = original.get('omittedSourceCount', 0) + omitted
                message['content'] = encode(result).decode()

        # First preserve a short excerpt per source; metadata never pretends to be read text.
        minimum = 64
        render(minimum)
        while not self.fits(body) and any(sources for _, _, sources in retained):
            # Prefer the latest read if minimal metadata itself cannot fit.
            next(sources for _, _, sources in retained if sources).pop()
            render(minimum)
        if not self.fits(body):
            return
        low, high = minimum, max((len(s.get('text', '')) for _, _, sources in retained for s in sources), default=minimum)
        while low < high:
            middle = (low + high + 1) // 2
            render(middle)
            if self.fits(body):
                low = middle
            else:
                high = middle - 1
        render(low)


def load_profile(directory):
    root = Path(directory)
    config_path = root / 'profile.json'
    if root.is_symlink() or not config_path.is_file():
        raise ValueError('profile-unavailable')
    config = json.loads(config_path.read_text())
    expected = {'schema': 'onboarding.v4.hermes-profile.v1', 'profileId': PROFILE_ID,
                'model': MODEL, 'runtimeCommit': HERMES_COMMIT, 'maxProviderRequests': 3,
                'maxToolCalls': 4, 'maxInputBytes': 40000, 'maxOutputTokens': 2000,
                'deadlineSeconds': 60, 'globalMemory': False}
    if config != expected:
        raise ValueError('profile-config-invalid')
    resources = {}
    for relative in ('SOUL.md', 'AGENTS.md', *('skills/' + name + '/SKILL.md' for name in SKILLS)):
        file = root / relative
        if file.is_symlink() or not file.is_file() or root.resolve() not in file.resolve().parents:
            raise ValueError('profile-resource-invalid')
        content = file.read_text()
        if not content.strip() or len(content.encode()) > 12000:
            raise ValueError('profile-resource-invalid')
        resources[relative] = content
    system = '\n\n'.join(resources.values())
    if len(system.encode()) > 16000:
        raise ValueError('profile-context-limit')
    hashes = {name: hashlib.sha256(text.encode()).hexdigest() for name, text in resources.items()}
    revision = hashlib.sha256(encode({'config': config, 'resources': hashes})).hexdigest()
    return {'profileId': PROFILE_ID, 'profileRevision': revision, 'resourceHashes': hashes,
            'skills': list(SKILLS), 'system': system, 'config': config}


def profile_public(profile, real=False, isolation=None):
    return {key: profile[key] for key in ('profileId', 'profileRevision', 'resourceHashes', 'skills')} | {
        'hermesCommit': HERMES_COMMIT, 'model': MODEL,
        'modelMode': 'real-provider' if real else 'deterministic-fixture',
        'capabilities': {'ask': True, 'propose': True, 'documentary': True, 'diagnose': True, 'tools': list(ALLOWED),
                         'binaryExtraction': False, 'ocr': False},
        'isolation': isolation or {}}


class ContextTools:
    """Capabilities are bounded by the private V4 server capture, never tool args."""
    def __init__(self, request):
        self.request = request
        self.context = request.get('context', {})
        self.primary = self.context.get('primarySearchCompleted') is True
        manifest = self.context.get('manifest', {}).get('sources', [])
        refs = {source['id']: source for source in manifest}
        self.sources = []
        for source in self.context.get('sources', self.context.get('fragments', [])):
            ref = refs.get(source.get('id'))
            if not ref or not isinstance(source.get('text'), str):
                raise ValueError('source-unbound')
            if any(source.get(key) != ref.get(key) for key in ('version', 'contentHash', 'kind', 'scope')):
                raise ValueError('source-unbound')
            if source.get('scope') not in ('current-project', 'project', 'case', 'same-client', 'common'):
                raise ValueError('source-unbound')
            self.sources.append(source)

    def validate(self, name, args):
        if name not in ALLOWED or not isinstance(args, dict):
            raise PermissionError('capability-denied')
        tool = next(tool['function'] for tool in TOOLS if tool['function']['name'] == name)
        definition = tool['parameters']
        if set(args) - set(definition['properties']) or not set(definition['required']) <= set(args):
            raise PermissionError('tool-arguments-denied')
        for key in ('query', 'sourceId', 'locator', 'runId'):
            if key in args and (not isinstance(args[key], str) or not 1 <= len(args[key]) <= 1000):
                raise PermissionError('tool-arguments-denied')
        if 'limit' in args and (type(args['limit']) is not int or not 1 <= args['limit'] <= 10):
            raise PermissionError('tool-arguments-denied')
        if name == 'search_related_knowledge' and args.get('scope') not in ('same-client', 'common'):
            raise PermissionError('tool-arguments-denied')
        if 'version' in args and (isinstance(args['version'], bool) or not isinstance(args['version'], (str, int))):
            raise PermissionError('tool-arguments-denied')

    def bounded(self, result):
        if len(encode(result)) <= 8000:
            return result
        result = dict(result)
        sources = [dict(source) for source in result.get('sources', [])]
        result['sources'] = sources
        result['partial'] = True
        result['coverage'] = 'partial: tool response limited to 8000 bytes'
        # Preserve provenance and explicit coverage rather than silently discarding tails.
        for source in sources:
            if len(source.get('text', '').encode()) > 2400:
                source['text'] = source['text'].encode()[:2400].decode('utf-8', errors='ignore')
                source['coverage'] = 'partial'
        while len(encode(result)) > 8000 and sources:
            sources.pop()
        if len(encode(result)) > 8000:
            return {'sources': [], 'coverage': 'context-limit', 'partial': True}
        return result

    def execute(self, name, args):
        self.validate(name, args)
        if name == 'authorized_context':
            # Functional data is already represented as versioned case-field sources.
            sources = [source for source in self.sources if self.primary or source.get('scope') in ('current-project', 'project', 'case')]
            return self.bounded({'sources': sources, 'coverage': self.context.get('coverage', 'captured-only'),
                                 'section': self.context.get('section'),
                                 **({'activeQuestion': self.context['activeQuestion']} if self.context.get('audience') == 'case' and self.context.get('activeQuestion') else {}),
                                 'unsavedDraftIncluded': bool(self.context.get('draft'))})
        if name == 'v4_job_status':
            if args['runId'] != self.request['runId']:
                raise PermissionError('scope-denied')
            return {'runId': args['runId'], 'status': 'running', 'applied': False}
        if name == 'read_authorized_source':
            source = next((s for s in self.sources if s['id'] == args['sourceId'] and s['version'] == args['version']), None)
            if not source or ('locator' in args and args['locator'] != source.get('locator')):
                raise PermissionError('source-denied')
            if source.get('scope') in ('same-client', 'common') and not self.primary:
                raise PermissionError('scope-required')
            return self.bounded({'sources': [source], 'coverage': source.get('coverage', 'ready')})
        if name == 'search_related_knowledge':
            scope = self.request.get('scope', {})
            if not self.primary or not scope.get('projectId') or not scope.get('clientId'):
                raise PermissionError('scope-required')
            candidates = [s for s in self.sources if s.get('scope') == args['scope']]
        else:
            self.primary = True
            candidates = [s for s in self.sources if s.get('scope') in ('current-project', 'project', 'case')]
        words = set(re.findall(r'\w+', args['query'].lower()))
        scored = [(len(words & set(re.findall(r'\w+', s.get('text', '').lower()))), s) for s in candidates]
        scored.sort(key=lambda row: -row[0])
        found = [source for score, source in scored if score > 0][:args.get('limit', 5)]
        return self.bounded({'sources': found, 'coverage': 'captured-authorized-excerpts-only',
                             'primarySearchCompleted': self.primary})


def source_trace(content):
    sources = content.get('sources', [])
    return {'sourceIds': [source['id'] for source in sources],
            'partialSourceIds': [source['id'] for source in sources if source.get('coverage') == 'partial']}


def isolation():
    connection = socket.socket()
    try:
        connection.settimeout(0.2)
        connection.connect(('1.1.1.1', 443))
        network = False
    except OSError:
        network = True
    finally:
        connection.close()
    mounts = Path('/proc/self/mountinfo').read_text().splitlines()
    readonly = lambda point: any(line.split()[4] == point and 'ro' in line.split()[5].split(',') for line in mounts)
    return {'hostHomeHidden': not Path('/root/.hermes').exists(),
            'hostWorkspacesHidden': not Path('/root/workspaces').exists(),
            'credentialsHidden': not Path('/root/.hermes/auth.json').exists() and not any('TOKEN' in k or 'KEY' in k for k in os.environ),
            'networkDisabled': network, 'runtimeReadOnly': readonly('/runtime'), 'profileReadOnly': readonly('/profile'),
            'capabilitiesDropped': any(line.startswith('CapEff:') and int(line.split()[1], 16) == 0 for line in Path('/proc/self/status').read_text().splitlines())}


def main():
    import resource
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    resource.setrlimit(resource.RLIMIT_FSIZE, (4 * 1024 * 1024, 4 * 1024 * 1024))
    resource.setrlimit(resource.RLIMIT_CPU, (35, 35))
    wire_out, wire_in = sys.stdout, sys.stdin
    sys.stdout = sys.stderr
    sys.path.insert(0, '/runtime')
    def emit(value):
        wire_out.write(json.dumps(value, ensure_ascii=False) + '\n')
        wire_out.flush()
    raw = wire_in.readline(160001)
    if len(raw.encode()) > 160000:
        raise ValueError('worker-input-limit')
    payload = json.loads(raw)
    audit = isolation()
    if not all(audit.values()):
        raise ValueError('isolation-failed')
    profile = load_profile('/profile')
    # Hermes needs writable log/state directories. They are ephemeral per turn;
    # identity resources remain read-only links to the dedicated mounted profile.
    home = Path(os.environ['HERMES_HOME'])
    home.mkdir(mode=0o700, parents=True, exist_ok=True)
    for name in ('SOUL.md', 'AGENTS.md', 'skills', 'profile.json'):
        (home / name).symlink_to(Path('/profile') / name)
    from run_agent import AIAgent
    from tools.registry import registry
    import httpx
    from openai import OpenAI
    context = ContextTools(payload.get('request', {'context': {}}))
    traces = []
    budget = ProviderContextBudget(payload.get('prompt', ''))
    registry._tools.clear()
    for tool in TOOLS:
        name = tool['function']['name']
        def handler(args, _name=name, **kwargs):
            return json.dumps(context.execute(_name, args), ensure_ascii=False)
        registry.register(name=name, toolset='v4_context', schema=tool['function'], handler=handler)
    registry._tools = MappingProxyType(dict(registry._tools))
    original_dispatch = registry.dispatch
    def dispatch(name, args, **kwargs):
        try:
            context.validate(name, args)
        except (PermissionError, ValueError):
            return json.dumps({'error': 'capability-denied'})
        return original_dispatch(name, args, **kwargs)
    registry.dispatch = dispatch
    class SealedAgent(AIAgent):
        def _execute_tool_calls(self, assistant_message, messages, effective_task_id, api_call_count=0):
            calls = assistant_message.tool_calls
            if len(traces) + len(calls) > 4:
                raise PermissionError('tool-budget')
            for call in calls:
                context.validate(call.function.name, json.loads(call.function.arguments))
            super()._execute_tool_calls(assistant_message, messages, effective_task_id, api_call_count)
            for call in calls:
                result = next((item for item in reversed(messages) if item.get('role') == 'tool' and item.get('tool_call_id') == call.id), None)
                if result is None:
                    raise ValueError('tool-result-missing')
                content = json.loads(result['content'])
                traces.append({'toolCallId': call.id, 'name': call.function.name,
                               'status': 'failed' if content.get('error') else 'executed',
                               'sourceIds': [], 'partialSourceIds': []})
    if payload.get('audit'):
        from types import SimpleNamespace
        sealed = SealedAgent.__new__(SealedAgent)
        for name in BLOCKED:
            if json.loads(registry.dispatch(name, {})).get('error') != 'capability-denied':
                raise RuntimeError('dispatch-denial-failed')
            call = SimpleNamespace(id='deny-probe', function=SimpleNamespace(name=name, arguments='{}'))
            try:
                sealed._execute_tool_calls(SimpleNamespace(tool_calls=[call]), [], 'deny-probe')
            except PermissionError:
                continue
            raise RuntimeError('inline-denial-failed')
        emit({'type': 'result', 'isolation': audit, 'profile': profile_public(profile),
              'allowedTools': list(ALLOWED), 'agentLoopDenialsVerified': True})
        return
    inference_requests = 0
    def transport(request):
        nonlocal inference_requests
        outgoing = json.loads(request.content)
        # Reserve the third permitted request for a final answer. Keep all tools
        # and prior reads, but account for this choice in the actual wire budget.
        if inference_requests == 2:
            outgoing['tool_choice'] = 'none'
        body = budget.prepare(outgoing)
        inference_requests += 1
        # A tool executed is not necessarily a source the model read. Trace only
        # the final excerpts actually sent, retaining reads from preceding rounds.
        for trace in traces:
            trace.update(budget.reads.get(trace['toolCallId'], {'sourceIds': [], 'partialSourceIds': []}))
        emit({'type': 'inference', 'body': body})
        raw = wire_in.readline(262145)
        if len(raw.encode()) > 262144:
            raise ValueError('inference-limit')
        completion = json.loads(raw)
        if body.get('stream'):
            choice = completion['choices'][0]
            delta = dict(choice['message'])
            if 'tool_calls' in delta:
                delta['tool_calls'] = [{'index': index, **call} for index, call in enumerate(delta['tool_calls'])]
            chunk = {'id': completion['id'], 'object': 'chat.completion.chunk', 'created': completion['created'],
                     'model': completion['model'], 'choices': [{'index': 0, 'delta': delta, 'finish_reason': choice['finish_reason']}]}
            return httpx.Response(200, headers={'content-type': 'text/event-stream'}, content='data: ' + json.dumps(chunk) + '\n\ndata: [DONE]\n\n')
        return httpx.Response(200, json=completion)
    agent = SealedAgent(model=MODEL, provider='custom', api_mode='chat_completions', base_url='http://ipc.invalid/v1',
                        api_key='ipc-placeholder', enabled_toolsets=['v4_context'], skip_context_files=True,
                        skip_memory=True, skip_background_review=True, quiet_mode=True, max_iterations=3,
                        max_tokens=2000, run_budget_seconds=60, reasoning_config={'effort': 'low'}, save_trajectories=False)
    agent.tools = TOOLS
    agent.valid_tool_names = set(ALLOWED)
    agent._persist_disabled = True
    agent._skip_mcp_refresh = True
    ipc_http = httpx.Client(transport=httpx.MockTransport(transport), trust_env=False)
    agent._client_kwargs['http_client'] = ipc_http
    agent.client = OpenAI(api_key='ipc-placeholder', base_url='http://ipc.invalid/v1', max_retries=0, http_client=ipc_http)
    agent._create_openai_client = lambda *args, **kwargs: OpenAI(api_key='ipc-placeholder', base_url='http://ipc.invalid/v1', max_retries=0, http_client=ipc_http)
    system = profile['system'] + '\n\n' + payload['outputInstructions']
    result = agent.run_conversation(user_message=payload['prompt'], system_message=system,
                                    conversation_history=payload['request'].get('history', []))
    final = result.get('final_response')
    if not isinstance(final, str) or not final or len(final.encode()) > 32000:
        raise ValueError('invalid-output')
    emit({'type': 'result', 'answer': final, 'profile': profile_public(profile, isolation=audit),
          'toolTrace': traces, 'isolation': audit})


if __name__ == '__main__':
    main()
