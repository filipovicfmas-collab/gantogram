// Test od početka do kraja: uvoz gantograma, plan obavještenja, alarm i obavještenje.
import { execSync } from 'node:child_process';
import fs from 'node:fs';

const sh = c => execSync(c, { encoding: 'utf8', maxBuffer: 64 << 20 }).trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shot = name => fs.writeFileSync(`shots/${name}.png`, execSync('adb exec-out screencap -p', { maxBuffer: 64 << 20 }));
const fail = m => { console.error('NEUSPJEH:', m); process.exit(1); };

const pid = sh('adb shell pidof app.gantogram');
if (!pid) fail('aplikacija nije pokrenuta');
sh(`adb forward tcp:9222 localabstract:webview_devtools_remote_${pid}`);
let pages = [];
for (let i = 0; i < 30 && !pages.length; i++) {
  try { pages = (await (await fetch('http://127.0.0.1:9222/json')).json()).filter(p => p.type === 'page'); } catch {}
  if (!pages.length) await sleep(1000);
}
if (!pages.length) fail('WebView devtools nedostupan');

const ws = new WebSocket(pages[0].webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0;
const waiting = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const js = expr => new Promise(res => {
  const id = ++seq; waiting.set(id, res);
  ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: expr, awaitPromise: true, returnByValue: true } }));
}).then(m => {
  if (m.error || m.result?.exceptionDetails) fail('JS: ' + JSON.stringify(m.error || m.result.exceptionDetails).slice(0, 800));
  return m.result?.result?.value;
});

// 1) uvoz gantograma
const b64 = fs.readFileSync('out/sample.xlsx').toString('base64');
const ok = await js(`importBase64('${b64}', 'Primjer gantograma.xlsx')`);
console.log('uvoz:', ok, '|', await js(`document.querySelector('#msg').textContent`));
if (!ok) fail('uvoz nije uspio');
const n = await js(`document.querySelectorAll('#wkList .task').length`);
console.log('zadataka u prikazu sedmice:', n);
if (!n) fail('nema zadataka u prikazu sedmice');
await sleep(1000); shot('2-sedmica');

// 2) podaci ostaju sačuvani poslije ponovnog učitavanja
await js(`location.reload(), true`);
await sleep(3000);
const src = await js(`document.querySelector('#src').textContent`);
console.log('poslije ponovnog učitavanja:', src);
if (!src.includes('Primjer gantograma')) fail('podaci se nisu sačuvali');

// 3) ekran „Obavještenja“ i zakazani alarm
await js(`document.querySelector('[data-tab=notif]').click(), true`);
await sleep(1000); shot('3-obavjestenja');
console.log('status:', await js(`document.querySelector('#nStatus').innerText`));
if (!sh('adb shell dumpsys alarm').includes('app.gantogram')) fail('alarm nije zakazan');
console.log('alarm zakazan ✓');

// 4) probno obavještenje
await js(`document.querySelector('#nTest').click(), true`);
await sleep(2000);
if (!sh('adb shell dumpsys notification --noredact').includes('app.gantogram')) fail('probno obavještenje nije prikazano');
console.log('probno obavještenje ✓');

// 5) alarm zaista okida obavještenje (za 20 s)
await js(`Android.setPlan(JSON.stringify([{ at: Date.now() + 20000, title: 'Test alarma', body: 'Alarm radi' }])), true`);
await sleep(40000);
if (!sh('adb shell dumpsys notification --noredact').includes('Test alarma')) fail('alarm nije prikazao obavještenje');
console.log('alarm → obavještenje ✓');
sh('adb shell cmd statusbar expand-notifications');
await sleep(2000); shot('4-obavjestenja-na-telefonu');
sh('adb shell cmd statusbar collapse');

ws.close();
console.log('SVE OK');
