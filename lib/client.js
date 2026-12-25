// Generated from src/client.js by scripts/build.mjs; do not edit.
;(function () {
  const registry = window.__ModuleLoader__
  if (registry === undefined || typeof registry.load !== 'function') {
    console.error('dsh-code-runner: window.__ModuleLoader__ is unavailable')
    return
  }
  registry.load({
    id: 'dsh-code-runner',
    factory: function (require) {
      var module = { exports: {} }
      var exports = module.exports
/**
 * Browser half: a "Run JS" action on assistant messages. It finds the first code
 * block in that message, asks once for confirmation, runs it in the page with a
 * captured console, and shows the output inline. Nothing runs without a click.
 */
const React = require('react')

const h = React.createElement
const TIMEOUT_MS = 4000

const actionStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '3px',
  height: '22px',
  padding: '0 6px',
  borderRadius: '6px',
  border: 'none',
  background: 'transparent',
  color: 'var(--dsw-alias-text-secondary, inherit)',
  fontSize: '11px',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
}

/** Nearest message container around an action bar, so we read the right block. */
function messageContainer(node) {
  let current = node
  let depth = 0
  while (current && depth < 12) {
    if (current.matches?.('[data-message-role], [data-role], article, [data-slot*="chat.message"]')) return current
    current = current.parentElement
    depth += 1
  }
  return node.closest?.('div') ?? null
}

/** First fenced code block of a message, preferring javascript-tagged blocks. */
function firstCode(container) {
  if (!container) return ''
  const blocks = [...container.querySelectorAll('pre code, pre')]
  if (blocks.length === 0) return ''
  const tagged = blocks.find((block) => /lang(uage)?-(js|javascript|ts|typescript|mjs)/i.test(block.className ?? '')
    || /^(js|javascript|ts|typescript)$/i.test(block.getAttribute?.('data-lang') ?? ''))
  return ((tagged ?? blocks[0]).textContent ?? '').trim()
}

/** Run source with a captured console; resolves to `{ logs, value, error }`. */
async function runSource(source) {
  const logs = []
  const capture = (...args) => {
    logs.push(args.map((arg) => {
      if (typeof arg === 'string') return arg
      try {
        return JSON.stringify(arg)
      } catch {
        return String(arg)
      }
    }).join(' '))
  }
  const sandboxConsole = { log: capture, info: capture, warn: capture, error: capture, debug: capture, table: capture }
  try {
    const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor
    const fn = new AsyncFunction('console', `"use strict";\n${source}`)
    const value = await Promise.race([
      fn(sandboxConsole),
      new Promise((_, reject) => setTimeout(() => reject(new Error(`timed out after ${TIMEOUT_MS / 1000}s`)), TIMEOUT_MS)),
    ])
    return { logs, value, error: '' }
  } catch (error) {
    return { logs, value: undefined, error: error instanceof Error ? `${error.name}: ${error.message}` : String(error) }
  }
}

function RunButton() {
  const [result, setResult] = React.useState(null)
  const [busy, setBusy] = React.useState(false)

  const run = async (event) => {
    event.stopPropagation()
    const container = messageContainer(event.currentTarget)
    const code = firstCode(container)
    if (!code) {
      setResult({ logs: [], error: '这条消息里没有代码块' })
      return
    }
    if (!window.confirm(`在这台机器上运行 ${code.split('\n').length} 行 JavaScript？\n\n只运行你自己信任的代码。`)) return
    setBusy(true)
    const outcome = await runSource(code)
    setBusy(false)
    setResult(outcome)
  }

  return h('span', { style: { display: 'inline-block' } },
    h('button', { type: 'button', title: 'Run the first code block of this message in the page', style: actionStyle, onClick: run, disabled: busy }, busy ? '⏳ 运行中' : '▶ 运行 JS'),
    result
      ? h('span', {
        style: {
          display: 'block',
          marginTop: '4px',
          padding: '6px 8px',
          borderRadius: '6px',
          background: 'rgba(127,127,127,0.12)',
          fontFamily: 'ui-monospace, Consolas, monospace',
          fontSize: '11px',
          whiteSpace: 'pre-wrap',
          maxHeight: '160px',
          overflowY: 'auto',
        },
      },
      result.error
        ? `✗ ${result.error}`
        : [...result.logs, result.value === undefined ? '' : `→ ${String(result.value)}`].filter(Boolean).join('\n') || '(无输出)')
      : null)
}

module.exports = {
  name: 'code-runner',
  inject: ['slots'],
  internals: { firstCode, messageContainer, runSource },
  apply(ctx) {
    ctx.slots.inject('conversation.chat.assistant-actions', () => ctx.slots.register({
      name: 'conversation.chat.assistant-actions',
      id: 'code-runner',
      order: 30,
      inject: () => ({}),
    }, RunButton))
  },
}

      return module.exports
    },
  })
})()
