# Code Runner — run a JS snippet right in the chat

No config. No API key. Offline. Zero dependencies.

- `console.log / info / warn / error` output is captured and shown back
- Put `return <expr>` in your snippet to get the result value (snippets run as a function body, so top-level `return` works)
- Hard timeout: 3s by default, 5s max — infinite loops are killed in a child process
- Sandboxed `node:vm` context with **no** `require`, `process`, file system or network globals (only console + standard JS built-ins like `JSON`, `Date`, `Math`, `URL`, `TextEncoder`)
- `code_check_syntax` reports `SyntaxError` without executing anything

DSH ≥ 0.2.0 · any model · works offline

## Install

```bash
dsh plugin --profile web add dsh-code-runner
```

Then ask "run this JS for me" or type:

```text
/run console.log("hi"); return [1,2,3].reduce((a,b)=>a+b,0)
```

## Tools

| Tool | What it does |
| --- | --- |
| `code_run_js` | run a snippet (`code`, optional `timeout_ms`) → logs, result or error |
| `code_check_syntax` | syntax-check only |

## Commands

| Command | What it does |
| --- | --- |
| `/run <javascript>` | run a snippet from the command line |

## Compatibility

- `dsh` >= 0.2.2-rc.5 < 0.3.0, Node >= 20, MIT
- Zero dependencies, no network; code capped at 20,000 chars

## Limits

This is a convenience sandbox, not a hardened security boundary: do not run untrusted hostile code. Top-level `await` is not enabled by default — wrap in an async IIFE and `return` the promise.

---

If Code Runner saved you a terminal round trip, a ⭐ on [github.com/liuhange789/dsh-code-runner](https://github.com/liuhange789/dsh-code-runner) helps others find it.

[中文说明](./README.zh.md)