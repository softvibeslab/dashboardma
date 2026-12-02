#!/usr/bin/env python3
"""Read-only public release verification against the exact committed assets."""
import argparse, datetime, hashlib, json, subprocess, urllib.request, urllib.error
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('revision');p.add_argument('--root',required=True);p.add_argument('--output',required=True);args=p.parse_args()
root=Path(args.root);checks=[]
assets=['/app.js','/chat.js','/ecosystem-ui.js','/ecosystem-ui.css','/context.js','/context-files-ui.js','/question-workspace.js']
for endpoint,expected in [('/',200),('/api/config',200),('/api/access',401)]+[(name,200) for name in assets]:
 request=urllib.request.Request('https://iamobilityappsinc.com/dashboard/onboarding-v4'+endpoint,headers={'User-Agent':'V4-ecosystem-release-check','Cache-Control':'no-cache'})
 try: response=urllib.request.urlopen(request,timeout=30)
 except urllib.error.HTTPError as error: response=error
 with response:
  content=response.read();check={'path':endpoint,'status':response.status,'expected':expected,'cacheControl':response.headers.get('Cache-Control')}
 assert check['status']==expected,check
 assert check['cacheControl']=='no-store',check
 if endpoint in assets:
  source=subprocess.check_output(['git','show',args.revision+':public/onboarding-v4'+endpoint],cwd=root)
  check.update(sha256=hashlib.sha256(content).hexdigest(),matchesRelease=source==content)
  assert check['matchesRelease'],check
 checks.append(check)
result={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'revision':args.revision,'checks':checks,'passed':True,'writes':0}
Path(args.output).write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
