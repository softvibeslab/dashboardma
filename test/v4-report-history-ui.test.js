import test from 'node:test';import assert from 'node:assert/strict';import * as report from '../public/onboarding-v4/report.js';
test('report history distinguishes failed attempts, immutable versions and unsafe URLs',()=>{
 assert.equal(typeof report.renderReportVersionHistory,'function');
 const html=report.renderReportVersionHistory({reports:[{id:'fail',version:3,status:'failed',errorCode:'profile-unavailable'},{id:'two',version:2,status:'published',current:true,versionUrl:'/dashboard/enrich/cases/00000000-0000-4000-8000-000000000001/versions/00000000-0000-4000-8000-000000000002/'},{id:'bad',version:1,status:'published',versionUrl:'javascript:alert(1)',actorId:'<script>evil</script>'}],latestPublishedId:'two'},{canEdit:true});
 assert.match(html,/Versión 2/);assert.match(html,/Falló/);assert.doesNotMatch(html,/href="javascript/);assert.doesNotMatch(html,/<script>/);assert.match(html,/data-report-version/);
});
