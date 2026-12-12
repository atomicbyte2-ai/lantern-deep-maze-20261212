// dev/shoot.mjs — drive headless Chromium over CDP: load each ?shot= state of
// the real game at 1280x800, wait for __shotReady, save a JPEG, report console.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const workdir = join(repo, '..');
const CHROME = '/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome';
const PORT = 9333;
const SHOTS = [
  ['1-dive-cover.jpg', 'cover'],
  ['2-route-decision.jpg', 'route'],
  ['3-vault-board.jpg', 'board'],
  ['4-results.jpg', 'results'],
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitForJson() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      if (list.length) return list[0];
    } catch { /* not up yet */ }
    await sleep(250);
  }
  throw new Error('chromium devtools did not come up');
}
const chrome = spawn(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, '--window-size=1280,800',
  `--user-data-dir=${join(workdir, 'chrome-profile')}`, 'about:blank',
], { stdio: 'ignore' });
try {
  const target = await waitForJson();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let nextId = 1;
  const pending = new Map();
  const consoleLines = [];
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    } else if (msg.method === 'Runtime.consoleAPICalled') {
      consoleLines.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    } else if (msg.method === 'Runtime.exceptionThrown') {
      consoleLines.push(`EXCEPTION ${msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text}`);
    } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
      consoleLines.push(`LOG ${msg.params.entry.text}`);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  mkdirSync(join(repo, 'screenshots'), { recursive: true });
  const only = process.argv[2];
  for (const [file, shot] of SHOTS) {
    if (only && only !== shot && only !== file) continue;
    await send('Page.navigate', { url: `http://127.0.0.1:8917/?shot=${shot}&seed=20261212` });
    let ready = false;
    for (let i = 0; i < 80 && !ready; i++) {
      await sleep(150);
      const res = await send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
      ready = res.result.value === true;
    }
    if (!ready) throw new Error(`shot ${shot} never became ready`);
    await sleep(350);
    const stateRes = await send('Runtime.evaluate', {
      expression: `(() => { const s = window.__lantern?.state; return s ? JSON.stringify({screen: window.__lantern.screen, time: Math.round(s.time), oil: Math.round(s.oil), steps: s.steps, chart: s.chartPercent}) : window.__lantern?.screen; })()`,
      returnByValue: true,
    });
    const shotRes = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82, captureBeyondViewport: false });
    const bytes = Buffer.from(shotRes.data, 'base64');
    writeFileSync(join(repo, 'screenshots', file), bytes);
    console.log(`${file}: ${bytes.length} bytes · state ${stateRes.result.value}`);
  }
  console.log(consoleLines.length ? `CONSOLE:\n${consoleLines.join('\n')}` : 'CONSOLE: clean');
  ws.close();
} finally {
  chrome.kill('SIGTERM');
}
