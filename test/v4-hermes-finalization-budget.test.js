import test from 'node:test';
import {execFileSync} from 'node:child_process';

test('Hermes finalization disables further tools on the measured Responses wire',()=>{
 execFileSync('python3',['test-support/v4_finalization_budget_test.py'],{stdio:'pipe'});
});
