import { createLogger, registerCommand, registerTool } from './kit/host.js'
import { DEFAULT_TIMEOUT_MS, checkSyntax, formatRunResult, runCode } from './core/runner.js'

export const name = 'dsh-code-runner'
export const inject = ['commands', 'tools']

export function apply(ctx) {
  const log = createLogger(ctx, name)
  const disposers = []

  disposers.push(
    registerTool(ctx, {
      name: 'code_run_js',
      description:
        'Run a JavaScript snippet right now and get its console output and return value. The snippet runs in a node:vm sandbox inside a short-lived child process: no require, no process, no file system, no network globals; default timeout 3s (max 5s). Great for checking a regex, a date calculation, a JSON transform.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['code'],
        properties: {
          code: { type: 'string', description: 'JavaScript source (statements and/or an expression; top-level await is not supported unless you return a promise from an async IIFE)' },
          timeout_ms: { type: 'number', description: 'Optional timeout in ms (default 3000, max 5000)' },
        },
      },
      async execute(args) {
        const outcome = runCode(args.code, { timeoutMs: args.timeout_ms ?? DEFAULT_TIMEOUT_MS })
        log.info(`code_run_js → ${outcome.ok ? 'ok' : outcome.timedOut ? 'timeout' : 'error'}`)
        return formatRunResult(String(args.code), outcome)
      },
    }),
  )

  disposers.push(
    registerTool(ctx, {
      name: 'code_check_syntax',
      description: 'Syntax-check a JavaScript snippet without running it (reports SyntaxError messages).',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['code'],
        properties: { code: { type: 'string', description: 'JavaScript source to check' } },
      },
      async execute(args) {
        const res = checkSyntax(args.code)
        return res.ok ? '✅ Syntax OK.' : `❌ ${res.error}`
      },
    }),
  )

  disposers.push(
    registerCommand(ctx, {
      name: 'run',
      description: 'Code Runner: /run <javascript code>   (runs in a sandboxed child process, 3s timeout)',
      input: '<javascript code>',
      handler: async (raw) => {
        const input = String(typeof raw === 'string' ? raw : raw?.rawInput ?? '').trim()
        if (!input) throw new Error('Usage: /run [...Array(5).keys()].map(i => i * i)')
        const outcome = runCode(input, { timeoutMs: DEFAULT_TIMEOUT_MS })
        if (!outcome.ok) throw new Error(formatRunResult(input, outcome))
        return formatRunResult(input, outcome)
      },
    }),
  )

  return () => {
    for (const dispose of disposers) {
      try {
        dispose?.()
      } catch {
        // best effort
      }
    }
  }
}