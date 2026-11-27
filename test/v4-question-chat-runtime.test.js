import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
test('question context is exposed by the authorized read tool with bounded provenance',()=>{
 const result=execFileSync('python3',['test-support/v4_question_chat_runtime_test.py'],{encoding:'utf8'});assert.match(result,/question-chat-runtime: PASS/);
});
