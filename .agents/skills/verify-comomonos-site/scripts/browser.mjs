// A private Chrome session and Python preview for tests and recordings.
// The DevTools pipe stays local and requires no npm packages or debugging port.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {existsSync, mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {delimiter, join} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../../../', import.meta.url));

function executable() {
  if (process.env.CHROME) {
    if (!existsSync(process.env.CHROME)) throw Error('Set CHROME to the full path of a browser executable');
    return process.env.CHROME;
  }
  for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    const file = process.env.PATH.split(delimiter).map(dir => join(dir, name)).find(existsSync);
    if (file) return file;
  }
  throw Error('Set CHROME to your Chrome or Chromium executable');
}

async function connect(chrome, errors) {
  let seq = 0, buffer = '', sessionId;
  const pending = new Map();
  function fail(error) {
    for (const request of pending.values()) request.reject(error);
    pending.clear();
  }
  chrome.on('error', fail);
  chrome.on('exit', code => fail(Error('Chrome exited unexpectedly with status ' + code)));
  chrome.stdio[3].on('error', fail);
  chrome.stdio[4].setEncoding('utf8').on('data', chunk => {
    const messages = (buffer + chunk).split('\0');
    buffer = messages.pop();
    for (const message of messages) {
      const {id, error, result, method, params} = JSON.parse(message);
      const request = pending.get(id);
      if (request) {
        pending.delete(id);
        if (error) request.reject(Error(error.message));
        else request.resolve(result);
      }
      if (method === 'Runtime.exceptionThrown') {
        const d = params.exceptionDetails;
        errors.push(d.exception?.description || d.text);
      }
      if (method === 'Runtime.consoleAPICalled' && params.type === 'error') {
        errors.push(params.args.map(a => a.description || a.value).join(' '));
      }
      if (method === 'Network.responseReceived' && params.response.status >= 400) {
        errors.push(params.response.status + ' ' + params.response.url);
      }
    }
  });
  async function send(method, params = {}) {
    const id = ++seq;
    let timer;
    try {
      return await new Promise((resolve, reject) => {
        timer = setTimeout(() => reject(Error('Chrome timed out on ' + method)), 30000);
        pending.set(id, {resolve, reject});
        chrome.stdio[3].write(JSON.stringify({id, method, params, sessionId}) + '\0');
      });
    } finally {
      clearTimeout(timer);
      pending.delete(id);
    }
  }
  const {targetId} = await send('Target.createTarget', {url:'about:blank'});
  ({sessionId} = await send('Target.attachToTarget', {targetId, flatten:true}));
  for (const domain of ['Page', 'Runtime', 'Network']) await send(domain + '.enable');
  // Keep host controllers from supplying input to a throwaway game or recording.
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: "Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[]})"
  });
  return send;
}

function controls(send, origin, errors) {
  async function evaluate(code) {
    const expression = '(async () => { const q = s => document.querySelector(s); return ' + code + ' })()';
    const {result, exceptionDetails} = await send('Runtime.evaluate', {
      expression, returnByValue:true, awaitPromise:true, userGesture:true
    });
    if (exceptionDetails) throw Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  }
  const settle = () => evaluate('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))');
  async function until(code) {
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
      if (errors.length) throw Error(errors.join('\n'));
      if (await evaluate('!!(' + code + ')')) return;
      await wait(60);
    }
    throw Error('Timed out waiting for ' + code);
  }
  async function resize(width, height, deviceScaleFactor = 1, mobile = false) {
    await send('Emulation.setTouchEmulationEnabled', {enabled:mobile});
    await send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor, mobile});
    await settle();
  }
  async function go(path) {
    const url = new URL(path, origin);
    if (url.origin !== origin) throw Error('Use a path on the local site');
    const {errorText} = await send('Page.navigate', {url:url.href});
    if (errorText) throw Error(errorText);
    await until('location.href === ' + JSON.stringify(url.href) + ' && document.readyState === "complete"');
    await evaluate('document.fonts.ready.then(() => true)');
    await settle();
  }
  const box = selector => evaluate('q(' + JSON.stringify(selector) + ').getBoundingClientRect().toJSON()');
  async function pointer(x, y, touch = false) {
    if (touch) {
      await send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x,y}]});
      await send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
    } else {
      for (const type of ['mousePressed','mouseReleased']) {
        await send('Input.dispatchMouseEvent', {type, x, y, button:'left', clickCount:1});
      }
    }
    // A link opens another page, and then there is no frame of this one to wait for.
    await settle().catch(error => { if (!/navigated|context was destroyed/i.test(error.message)) throw error; });
  }
  async function click(selector, touch = false) {
    const el = 'q(' + JSON.stringify(selector) + ')';
    await until(el + '?.offsetWidth');
    await evaluate(el + '.scrollIntoView({block:"nearest",behavior:"instant"})');
    await settle();
    const r = await box(selector);
    await pointer(r.x + r.width / 2, r.y + r.height / 2, touch);
  }
  async function key(code, down) {
    const key = code.startsWith('Key') ? code.slice(3).toLowerCase() : code === 'Space' ? ' ' : code;
    for (const pressed of down === undefined ? [true, false] : [down]) {
      await send('Input.dispatchKeyEvent', {
        type:pressed ? 'keyDown' : 'keyUp', code, key,
        // Chrome needs the carriage return to activate a focused button.
        text:pressed && code === 'Enter' ? '\r' : undefined,
        windowsVirtualKeyCode:({Escape:27, Enter:13, Space:32})[code] || 0
      });
    }
    await settle();
  }
  async function screenshot() {
    const {data} = await send('Page.captureScreenshot', {format:'png'});
    return Buffer.from(data, 'base64');
  }
  return {send, evaluate, until, settle, resize, go, box, pointer, click, key, screenshot};
}

export async function withBrowser(run, directory = root) {
  const binary = executable();
  const profile = mkdtempSync(join(tmpdir(), 'comomonos-chrome-'));
  const server = spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1', '--directory', directory],
    {stdio:['ignore','pipe','ignore']});
  let chrome;
  try {
    await once(server, 'spawn').catch(error => {
      if (error.code === 'ENOENT') throw Error('Install Python 3 to serve the local preview');
      throw error;
    });
    const [line] = await once(server.stdout, 'data', {signal:AbortSignal.timeout(10000)});
    const port = /port (\d+)/.exec(line)?.[1];
    if (!port) throw Error('Python preview failed to start');
    chrome = spawn(binary, ['--headless', '--no-first-run', '--disable-background-networking',
      '--disable-dev-shm-usage', '--remote-debugging-pipe', '--user-data-dir=' + profile,
      '--use-angle=swiftshader', '--enable-unsafe-swiftshader', 'about:blank'],
      {stdio:['ignore','ignore','ignore','pipe','pipe']});
    const errors = [];
    const send = await connect(chrome, errors);
    await run(controls(send, 'http://127.0.0.1:' + port, errors));
    if (errors.length) throw Error(errors.join('\n'));
  } finally {
    server.kill();
    if (chrome?.pid && chrome.exitCode === null && chrome.signalCode === null) {
      const exited = once(chrome, 'exit');
      chrome.kill();
      await exited;
    }
    rmSync(profile, {recursive:true, force:true, maxRetries:3});
  }
}
