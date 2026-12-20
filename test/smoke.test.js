import test from 'node:test'
import assert from 'node:assert/strict'
import { apply, inject, name } from '../src/index.js'
import { checkSyntax, formatRunResult, runCode } from '../src/core/runner.js'

function mockCtx() {
  const tools = new Map()
  const commands = new Map()
  return {
    tools,
    commands,
    ctx: {
      log() {},
      tools: { register: (d) => { tools.set(d.name, d); return () => tools.delete(d.name) } },
      commands: { register: (d) => { commands.set(d.name, d); return () => commands.delete(d.name) } },
    },
  }
}

test('plugin contract: 2 tools + 1 command', () => {
  const { ctx, tools, commands } = mockCtx()
  const dispose = apply(ctx)
  assert.equal(name, 'dsh-code-runner')
  assert.deepEqual([...inject].sort(), ['commands', 'tools'])
  assert.deepEqual([...tools.keys()].sort(), ['code_check_syntax', 'code_run_js'])
  assert.deepEqual([...commands.keys()], ['run'])
  dispose()
  assert.equal(tools.size, 0)
})

test('runCode: logs, return value, errors, sandbox isolation, timeout', () => {
  const r = runCode('console.log("hi", 1+1); return 6 * 7')
  assert.equal(r.ok, true)
  assert.deepEqual(r.logs, ['hi 2'])
  assert.equal(r.result, '42')

  const noReturn = runCode('const a = [1,2,3].map(x => x * 2); console.log(a)')
  assert.equal(noReturn.ok, true)
  assert.deepEqual(noReturn.logs, ['[2,4,6]'])

  const err = runCode('throw new Error("boom")')
  assert.equal(err.ok, false)
  assert.match(err.error, /boom/)

  const sandbox = runCode('return typeof process + "," + typeof require')
  assert.equal(sandbox.ok, true)
  assert.equal(sandbox.result, 'undefined,undefined')

  const timed = runCode('while (true) {}', { timeoutMs: 200 })
  assert.equal(timed.ok, false)
  assert.equal(timed.timedOut, true)
  assert.match(timed.error, /terminated|time limit|exceeded/)

  assert.equal(runCode('   ').ok, false)
})

test('checkSyntax and formatRunResult', () => {
  assert.equal(checkSyntax('const a = 1').ok, true)
  const bad = checkSyntax('const = ;')
  assert.equal(bad.ok, false)
  const text = formatRunResult('console.log(1)', { ok: true, logs: ['1'], result: null, error: null })
  assert.match(text, /console output/)
  assert.match(text, /result/)
})

test('tools and command work end to end', async () => {
  const { ctx, tools, commands } = mockCtx()
  apply(ctx)
  const res = await tools.get('code_run_js').execute({ code: 'console.log("ok"); return 1 + 2' })
  assert.match(res, /result:\*\* `3`/)
  const chk = await tools.get('code_check_syntax').execute({ code: 'function f( {' })
  assert.match(chk, /❌/)
  const cmd = await commands.get('run').handler({ rawInput: 'return [1,2,3].reduce((a,b)=>a+b,0)' })
  assert.equal(cmd.kind, 'success')
  assert.match(cmd.text, /`6`/)
  const cmd2 = await commands.get('run').handler({ rawInput: 'throw new Error("bad")' })
  assert.equal(cmd2.kind, 'error')
})