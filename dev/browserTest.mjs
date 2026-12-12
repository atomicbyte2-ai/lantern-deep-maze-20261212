// dev/browserTest.mjs — real-browser input test over CDP: title -> dive with
// Enter, move with keys, use tools, open chart/board, check console is clean.
import { spawn } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const workdir = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHROME = '/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome';
const PORT = 9334;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, '--window-size=1280,800',
  `--user-data-dir=${join(workdir, 'chrome-profile')}`, 'about:blank',
], { stdio: 'ignore' });
let failures = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); if (!ok) failures++; };
try {
  let target = null;
  for (let i = 0; i < 60 && !target; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      target = list[0];
    } catch { await sleep(250); }
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let nextId = 1;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id); pending.delete(msg.id);
      if (msg.error) p.reject(new Error(JSON.stringify(msg.error))); else p.resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(msg.params.exceptionDetails?.exception?.description || 'exception');
    } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
      errors.push(msg.params.entry.text);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++; pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const res = await send('Runtime.evaluate', { expression, returnByValue: true });
    return res.result.value;
  };
  const key = async (code, keyName) => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: keyName, windowsVirtualKeyCode: 0 });
    await sleep(60);
    await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: keyName, windowsVirtualKeyCode: 0 });
  };
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://127.0.0.1:8917/?seed=20261212' });
  await sleep(900);
  check('title screen', await evaluate('window.__lantern.screen') === 'title');
  await key('Enter', 'Enter');
  await sleep(300);
  check('Enter starts the dive', await evaluate('window.__lantern.screen') === 'play');
  // Hold D then S: the keeper must actually step through the maze.
  await send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyD', key: 'd' });
  await sleep(900);
  await send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyD', key: 'd' });
  await send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyS', key: 's' });
  await sleep(900);
  await send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyS', key: 's' });
  const steps = await evaluate('window.__lantern.state.steps');
  check('keyboard movement steps', steps > 2, `steps=${steps}`);
  await key('Digit1', '1');
  await sleep(200);
  check('flare tool fires', await evaluate('window.__lantern.state.flares') === 1);
  await key('Digit2', '2');
  await sleep(200);
  check('chalk tool fires', await evaluate('window.__lantern.state.chalkMarks.size') === 1);
  await key('KeyM', 'm');
  await sleep(200);
  check('big chart toggles', await evaluate('window.__lantern.state.bigMap') === true);
  await key('Escape', 'Escape');
  await sleep(200);
  check('pause toggles', await evaluate('window.__lantern.state.paused') === true);
  await key('Escape', 'Escape');
  await key('KeyB', 'b');
  await sleep(300);
  check('vault board opens', await evaluate('window.__lantern.screen') === 'board');
  check('console clean', errors.length === 0, errors.join(' | '));
  ws.close();
} finally {
  chrome.kill('SIGTERM');
}
console.log(failures ? `\n${failures} BROWSER FAILURES` : '\nALL BROWSER CHECKS PASSED');
process.exit(failures ? 1 : 0);
