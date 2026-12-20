/**
 * Code Runner core: executes a JavaScript snippet inside a node:vm context in a
 * short-lived child process. The context exposes only console + safe built-ins
 * (no require, no process, no network globals) and the parent enforces a hard
 * timeout, so loops or hangs are killed cleanly.
 */
import { spawnSync } from 'node:child_process'

const WRAPPER = `
const vm = require('node:vm');
const code = process.argv[1];
const timeout = Number(process.argv[2]) || 3000;
const logs = [];
let printed = false;
const fmt = (v) => { if (typeof v === 'string') return v; try { return JSON.stringify(v); } catch { return String(v); } };
const emit = (obj) => { if (printed) return; printed = true; process.stdout.write(JSON.stringify(obj)); };
const safeConsole = {
  log: (...a) => logs.push(a.map(fmt).join(' ')),
  info: (...a) => logs.push(a.map(fmt).join(' ')),
  warn: (...a) => logs.push('[warn] ' + a.map(fmt).join(' ')),
  error: (...a) => logs.push('[error] ' + a.map(fmt).join(' '))
};
const sandbox = { console: safeConsole, setTimeout, clearTimeout, setInterval, clearInterval, URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, atob, btoa, queueMicrotask };
sandbox.globalThis = sandbox;
try {
  const result = vm.runInNewContext('(function(){\\n' + code + '\\n})()', sandbox, { timeout, displayErrors: true });
  if (result && typeof result.then === 'function') {
    result.then(
      (value) => emit({ ok: true, logs, result: value === undefined ? null : fmt(value) }),
      (err) => emit({ ok: false, logs, error: err && err.message ? err.message : String(err) })
    );
  } else {
    emit({ ok: true, logs, result: result === undefined ? null : fmt(result) });
  }
} catch (err) {
  emit({ ok: false, logs, error: err && err.message ? err.message : String(err) });
}
`

export const DEFAULT_TIMEOUT_MS = 3000
export const MAX_TIMEOUT_MS = 5000
export const MAX_CODE_CHARS = 20000

export function runCode(code, options = {}) {
  code = String(code ?? '')
  if (!code.trim()) return { ok: false, timedOut: false, logs: [], result: null, error: 'Code is empty.' }
  if (code.length > MAX_CODE_CHARS) return { ok: false, timedOut: false, logs: [], result: null, error: `Code exceeds ${MAX_CODE_CHARS} characters.` }
  const innerTimeout = Math.min(MAX_TIMEOUT_MS, Math.max(50, Number(options.timeoutMs) || DEFAULT_TIMEOUT_MS))
  const child = spawnSync(process.execPath, ['-e', WRAPPER, code, String(innerTimeout)], {
    encoding: 'utf8',
    timeout: innerTimeout + 1000,
    killSignal: 'SIGKILL',
    maxBuffer: 4 * 1024 * 1024,
    windowsHide: true,
  })
  if (child.error && child.error.code === 'ETIMEDOUT') {
    return { ok: false, timedOut: true, logs: [], result: null, error: `Execution exceeded ${innerTimeout}ms and was terminated (infinite loop?).` }
  }
  if (child.signal) {
    return { ok: false, timedOut: true, logs: [], result: null, error: 'Execution was terminated after the time limit.' }
  }
  let parsed
  try {
    parsed = JSON.parse(child.stdout || '{}')
  } catch {
    return { ok: false, timedOut: false, logs: [], result: null, error: `Runner failed: ${(child.stderr || child.stdout || 'no output').slice(0, 300)}` }
  }
  const timedOutByVm = parsed.ok !== true && /timed out/i.test(String(parsed.error ?? ''))
  return {
    ok: parsed.ok === true,
    timedOut: timedOutByVm,
    logs: Array.isArray(parsed.logs) ? parsed.logs : [],
    result: parsed.result ?? null,
    error: parsed.ok === true ? null : timedOutByVm ? `Execution timed out after ${innerTimeout}ms and was terminated (infinite loop?).` : parsed.error || 'unknown error',
  }
}

const CHECKER = `
const vm = require('node:vm');
const code = process.argv[1];
try {
  new vm.Script('(function(){\\n' + code + '\\n})()');
  process.stdout.write('{"ok":true}');
} catch (e) {
  process.stdout.write(JSON.stringify({ ok: false, error: (e && e.name ? e.name + ': ' : '') + (e && e.message ? e.message : String(e)) }));
}
`

/** Syntax check only: compiles the code with vm.Script, never executes it. */
export function checkSyntax(code) {
  code = String(code ?? '')
  if (!code.trim()) return { ok: false, error: 'Code is empty.' }
  const child = spawnSync(process.execPath, ['-e', CHECKER, code], { encoding: 'utf8', timeout: 3000, windowsHide: true })
  try {
    const parsed = JSON.parse(String(child.stdout ?? '{}'))
    if (parsed.ok) return { ok: true, error: null }
    return { ok: false, error: parsed.error || 'SyntaxError' }
  } catch {
    return { ok: false, error: `Checker failed: ${(child.stderr || child.stdout || 'no output').slice(0, 300)}` }
  }
}

export function formatRunResult(code, outcome) {
  const lines = ['## Code Run', '', '```js', code.length > 4000 ? `${code.slice(0, 4000)}\n… (${code.length - 4000} chars cut)` : code, '```', '']
  if (outcome.logs?.length) {
    lines.push('**console output:**', '```text', ...outcome.logs.slice(0, 200), '```', '')
  } else {
    lines.push('_console output:_ (none)', '')
  }
  if (outcome.ok) lines.push(`**result:** \`${outcome.result ?? 'undefined'}\``)
  else lines.push(`**${outcome.timedOut ? '⏱️ timed out' : '❌ error'}:** ${outcome.error}`)
  return lines.join('\n')
}