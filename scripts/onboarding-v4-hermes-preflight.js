import {readFile} from 'node:fs/promises';
import {HermesProfileClient} from '../src/onboarding-v4/hermes-profile-client.js';

const key=process.env.V4_HERMES_PROFILE_KEY_FILE?String(await readFile(process.env.V4_HERMES_PROFILE_KEY_FILE,'utf8')).trim():process.env.V4_HERMES_PROFILE_KEY||'';
const client=new HermesProfileClient({socketPath:process.env.V4_HERMES_PROFILE_SOCKET||'',key});
const result=await client.available();
// No credentials, prompts, histories or source contents in preflight output.
console.log(JSON.stringify({available:result.available,profileId:result.profileId,profileRevision:result.profileRevision,hermesCommit:result.hermesCommit,modelMode:result.modelMode,capabilities:result.capabilities,isolation:result.isolation,activeRuns:result.activeRuns,code:result.code},null,2));
process.exitCode=result.available?0:3;
