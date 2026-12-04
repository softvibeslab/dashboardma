import {spawn, execFileSync} from 'node:child_process';
import {mkdir, mkdtemp, readFile, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const feature = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(feature, '../../..');
const wiki = path.join(root, 'docs/onboarding-v4/wiki');
const evidence = path.join(feature, 'evidence');
await mkdir(evidence, {recursive: true});
execFileSync('pandoc', [path.join(wiki, 'user-manual.md'), '--standalone', '--embed-resources', '--toc', '--toc-depth=2', `--resource-path=${wiki}`, `--template=${path.join(feature, 'manual-template.html')}`, `--output=${path.join(wiki, 'user-manual.html')}`]);
// The same index is used on screen and on the printed cover. Section IDs stay
// unique; Pandoc's optional IDs on index links are unnecessary in both copies.
const htmlPath = path.join(wiki, 'user-manual.html');
await writeFile(htmlPath, (await readFile(htmlPath, 'utf8')).replace(/ id="toc-[^"]+"/g, ''));

const profile = await mkdtemp(path.join(tmpdir(), 'v4-manual-chrome-'));
const chrome = spawn(process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--disable-component-update', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], {stdio: ['ignore','ignore','pipe']});
let browserLog = '';
chrome.stderr.on('data', chunk => {browserLog = (browserLog + chunk.toString()).slice(-4000);});
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let socket;
try {
  let port;
  for (let i = 0; i < 300; i++) {
    try {port = (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; break;} catch {await sleep(100);}
  }
  if (!port) throw new Error(`Chrome did not start (${chrome.exitCode}, ${chrome.signalCode}): ${browserLog}`);
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(tabs[0].webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {socket.addEventListener('open', resolve, {once: true}); socket.addEventListener('error', reject, {once: true});});
  let nextId = 0;
  const pending = new Map();
  socket.addEventListener('message', ({data}) => {
    const message = JSON.parse(data);
    if (!message.id) return;
    const callbacks = pending.get(message.id);
    if (!callbacks) return;
    pending.delete(message.id);
    clearTimeout(callbacks.timer);
    message.error ? callbacks.reject(new Error(JSON.stringify(message.error))) : callbacks.resolve(message.result);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId;
    const timer = setTimeout(() => {pending.delete(id); reject(new Error(`Timed out: ${method}`));}, 20000);
    pending.set(id, {resolve, reject, timer});
    socket.send(JSON.stringify({id, method, params}));
  });
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true});
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false});
  await send('Page.navigate', {url: pathToFileURL(path.join(wiki, 'user-manual.html')).href});
  for (let i = 0; i < 100; i++) {
    if (await evaluate('document.readyState === "complete"')) break;
    await sleep(100);
  }
  await evaluate('document.fonts.ready.then(()=>true)');
  const inspect = () => evaluate(`({title:document.title, headings:[...document.querySelectorAll('article h2')].map(e=>e.textContent), duplicateIds:[...document.querySelectorAll('[id]')].map(e=>e.id).filter((id,i,ids)=>ids.indexOf(id)!==i), brokenImages:[...document.images].filter(e=>!e.complete||!e.naturalWidth).map(e=>e.alt), externalImages:[...document.images].filter(e=>!e.src.startsWith('data:')).map(e=>e.src), horizontalOverflow:document.documentElement.scrollWidth>innerWidth, brokenAnchors:[...document.querySelectorAll('a[href^="#"]')].filter(e=>!document.getElementById(decodeURIComponent(e.getAttribute('href').slice(1)))).map(e=>e.getAttribute('href')), width:innerWidth})`);
  const desktop = await inspect();
  const screenshot = async name => {
    const shot = await send('Page.captureScreenshot', {format: 'png', captureBeyondViewport: false});
    await writeFile(path.join(evidence, name), Buffer.from(shot.data, 'base64'));
  };
  await screenshot('manual-desktop.png');
  await evaluate('document.getElementById("adjuntos-azure").scrollIntoView(); true');
  await sleep(250);
  await screenshot('manual-context.png');
  await send('Emulation.setEmulatedMedia', {media: 'print'});
  const pdf = await send('Page.printToPDF', {
    printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-family:Arial,sans-serif;font-size:8px;color:#52675d;width:100%;padding:0 16mm;display:flex;justify-content:space-between;"><span>Onboarding V4 · Manual de usuario y administración · 01 dic 2026</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
  });
  await writeFile(path.join(wiki, 'user-manual.pdf'), Buffer.from(pdf.data, 'base64'));
  await send('Emulation.setEmulatedMedia', {media: 'screen'});
  await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true});
  await evaluate('scrollTo(0,0); true');
  await sleep(250);
  const mobile = await inspect();
  await screenshot('manual-mobile.png');
  await evaluate('document.getElementById("admin-permisos").scrollIntoView(); true');
  await sleep(250);
  await screenshot('manual-mobile-table.png');
  const result = {generatedAt: new Date().toISOString(), desktop, mobile};
  await writeFile(path.join(evidence, 'render-checks.json'), JSON.stringify(result, null, 2) + '\n');
  if ([desktop,mobile].some(r=>r.duplicateIds.length||r.brokenImages.length||r.externalImages.length||r.horizontalOverflow||r.brokenAnchors.length||r.headings.length!==15)) throw new Error(JSON.stringify(result));
  process.stdout.write(JSON.stringify({html:'docs/onboarding-v4/wiki/user-manual.html', pdf:'docs/onboarding-v4/wiki/user-manual.pdf', sections:desktop.headings.length, desktopWidth:desktop.width, mobileWidth:mobile.width, overflow:false, brokenImages:0, brokenAnchors:0})+'\n');
} finally {
  socket?.close();
  chrome.kill('SIGTERM');
  await new Promise(resolve => {if (chrome.exitCode!==null) resolve(); else {chrome.once('exit',resolve); setTimeout(resolve,3000);}});
  await rm(profile, {recursive:true,force:true,maxRetries:3,retryDelay:200});
}
