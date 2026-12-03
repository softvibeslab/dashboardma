import test from 'node:test';
import {execFileSync} from 'node:child_process';

test('Hermes budgets the actual serialized context across history and tool rounds',()=>{
 execFileSync('python3',['test-support/v4_context_budget_runtime_test.py'],{stdio:'pipe'});
});
