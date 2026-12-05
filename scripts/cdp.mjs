// Drive the built Tauri exe (WebView2) over the Chrome DevTools Protocol, with plain Node (no dependencies, Node 22+).
// Recipe and the native-dialog driver: docs/agents/e2e-tauri.md. Run `node scripts/cdp.mjs help`.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.CDP_PORT ?? 9222);
const BASE = 'http://127.0.0.1:' + PORT;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const HELP = 'Usage: node scripts/cdp.mjs <command> [args]\n' +
  '  launch [--exe=path] [--profile=dir]   start the exe with remote debugging on CDP_PORT (default 9222), scratch profile\n' +
  '  stop                                  kill the exe started by launch\n' +
  '  js <code>                             evaluate JS in the page (awaits promises), prints the JSON result\n' +
  '  seed <localStorageKey> <file.json>    write a file into localStorage, then reload (e.g. elementium.character.v2)\n' +
  '  reload                                reload the page\n' +
  '  click <selector|text=Label|x,y>       real mouse click on the element centre\n' +
  '  type <selector> <text>                focus the field and insert text (select-all first); "key <name>" presses a key\n' +
  '  key <Enter|Escape|Tab|...>            press a key\n' +
  '  scroll <dy> [selector|x,y]            mouse-wheel scroll (default at the window centre); negative scrolls up\n' +
  '  shot [out.png]                        screenshot the page, prints the path\n' +
  '  text                                  print document.body.innerText\n' +
  '  dialog <Title> <Button> [--file=path] drive a native Windows dialog (Yes/No, Save) with UI Automation\n' +
  'Env: CDP_PORT, ELEMENTIUM_EXE.';

/** Find the built exe: ELEMENTIUM_EXE, this checkout, or the main checkout when run from a git worktree. */
export function findExe() {
  const rel = ['src-tauri', 'target', 'release', 'elementium.exe'];
  const roots = [process.env.ELEMENTIUM_EXE, join(HERE, '..', ...rel)];
  const common = spawnSync('git', ['rev-parse', '--git-common-dir'], { cwd: HERE, encoding: 'utf8' }).stdout?.trim();
  if (common) roots.push(join(resolve(HERE, common), '..', ...rel));
  const exe = roots.filter(Boolean).find((p) => existsSync(p));
  if (!exe) throw new Error('elementium.exe not found: run pnpm tauri build --no-bundle or set ELEMENTIUM_EXE');
  return exe;
}

const STATE = join(tmpdir(), 'elementium-cdp-state.json');

export async function launch({ exe = findExe(), profile } = {}) {
  stop(); // one instance at a time: a leftover one would hold the debugging port
  profile ??= mkdtempSync(join(tmpdir(), 'elementium-wv2-'));
  mkdirSync(profile, { recursive: true });
  const child = spawn(exe, [], {
    detached: true,
    stdio: 'ignore',
    env: {
      ...process.env,
      WEBVIEW2_USER_DATA_FOLDER: profile,
      WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=' + PORT,
    },
  });
  child.unref();
  writeFileSync(STATE, JSON.stringify({ pid: child.pid, profile }));
  for (let i = 0; i < 60; i++) {
    try {
      const t = (await (await fetch(BASE + '/json')).json()).find((x) => x.type === 'page' && x.url.startsWith('http'));
      if (t) {
        await sleep(1500); // let the page finish loading: early localStorage access is denied
        return { pid: child.pid, profile, port: PORT };
      }
    } catch {}
    await sleep(500);
  }
  throw new Error('no CDP endpoint on ' + BASE + ' after 30 s (is another instance holding the port?)');
}

export function stop() {
  if (!existsSync(STATE)) return false;
  const { pid } = JSON.parse(readFileSync(STATE, 'utf8'));
  spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
  return true;
}

/** Connect to the first page target; returns { send, close }. */
export async function connect() {
  const targets = await (await fetch(BASE + '/json')).json();
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('no page target on ' + BASE);
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = () => rej(new Error('websocket failed'));
  });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    const p = d.id && pending.get(d.id);
    if (p) {
      pending.delete(d.id);
      d.error ? p.rej(new Error(d.error.message)) : p.res(d.result);
    }
  };
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      pending.set(++id, { res, rej });
      ws.send(JSON.stringify({ id, method, params }));
    });
  return { send, close: () => ws.close() };
}

async function evaluate(c, expression) {
  const r = await c.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
}

/** Centre of the target: "x,y", "text=Label" (smallest visible clickable element containing it) or a CSS selector. */
async function locate(c, target) {
  const xy = /^(\d+),(\d+)$/.exec(target);
  if (xy) return { x: +xy[1], y: +xy[2] };
  const js = '(' + String((t) => {
    let el;
    if (t.startsWith('text=')) {
      const want = t.slice(5).trim().toLowerCase();
      const all = [...document.querySelectorAll('button,a,[role=button],[role=tab],label,summary,input,li,div,span')];
      el = all
        .filter((e) => (e.innerText || e.value || '').trim().toLowerCase().includes(want))
        .sort((a, b) => (a.innerText || '').length - (b.innerText || '').length)[0];
    } else el = document.querySelector(t);
    if (!el) return null;
    el.scrollIntoView({ block: 'center', inline: 'center' });
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
  }) + ')(' + JSON.stringify(target) + ')';
  const p = await evaluate(c, js);
  if (!p) throw new Error('nothing matches ' + target);
  return p;
}

export async function click(c, target) {
  const { x, y } = await locate(c, target);
  const base = { x, y, button: 'left', clickCount: 1 };
  await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await c.send('Input.dispatchMouseEvent', { ...base, type: 'mousePressed' });
  await c.send('Input.dispatchMouseEvent', { ...base, type: 'mouseReleased' });
}

const KEYS = { Enter: 13, Escape: 27, Tab: 9, Backspace: 8, ArrowDown: 40, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39 };
export async function key(c, name) {
  const code = KEYS[name] ?? name.toUpperCase().charCodeAt(0);
  const p = { key: name, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code };
  await c.send('Input.dispatchKeyEvent', { ...p, type: 'rawKeyDown', ...(name === 'Enter' ? { text: '\r' } : {}) });
  await c.send('Input.dispatchKeyEvent', { ...p, type: 'keyUp' });
}

export async function typeInto(c, selector, text) {
  await click(c, selector);
  await evaluate(c, 'document.activeElement && document.activeElement.select && document.activeElement.select()');
  await c.send('Input.insertText', { text });
}

export async function scroll(c, dy, target) {
  const pos = target
    ? await locate(c, target)
    : await evaluate(c, '({x: Math.round(innerWidth/2), y: Math.round(innerHeight/2)})');
  await c.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: pos.x, y: pos.y, deltaX: 0, deltaY: dy });
}

export async function shot(c, out) {
  const { data } = await c.send('Page.captureScreenshot', { format: 'png' });
  out ??= join(tmpdir(), 'elementium-shots', 'e2e-' + Date.now() + '.png');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(data, 'base64'));
  return out;
}

export function dialog(title, button, file) {
  const args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(HERE, 'dialog.ps1'), '-Title', title, '-Button', button];
  if (file) args.push('-FileName', resolve(file)); // backslashes: a File name box rejects forward slashes
  const r = spawnSync('powershell', args, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error((r.stdout + r.stderr).trim() || 'dialog driver failed');
  return r.stdout.trim();
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const flags = Object.fromEntries(rest.filter((a) => a.startsWith('--')).map((a) => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=') || true]; }));
  const args = rest.filter((a) => !a.startsWith('--'));
  if (!cmd || cmd === 'help') return console.log(HELP);
  if (cmd === 'launch') return console.log(JSON.stringify(await launch({ exe: flags.exe, profile: flags.profile })));
  if (cmd === 'stop') return console.log(stop() ? 'stopped' : 'nothing to stop');
  if (cmd === 'dialog') return console.log(dialog(args[0], args[1], flags.file));
  const c = await connect();
  try {
    if (cmd === 'js') console.log(JSON.stringify(await evaluate(c, args.join(' '))));
    else if (cmd === 'text') console.log(await evaluate(c, 'document.body.innerText'));
    else if (cmd === 'reload') await c.send('Page.reload');
    else if (cmd === 'seed') {
      const json = readFileSync(args[1], 'utf8');
      await evaluate(c, 'localStorage.setItem(' + JSON.stringify(args[0]) + ',' + JSON.stringify(json) + ')');
      await c.send('Page.reload');
      console.log('seeded ' + args[0]);
    } else if (cmd === 'click') await click(c, args.join(' '));
    else if (cmd === 'type') await typeInto(c, args[0], args.slice(1).join(' '));
    else if (cmd === 'key') await key(c, args[0]);
    else if (cmd === 'scroll') await scroll(c, Number(args[0]), args[1]);
    else if (cmd === 'shot') console.log(await shot(c, args[0]));
    else throw new Error('unknown command ' + cmd + '\n' + HELP);
  } finally {
    c.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
