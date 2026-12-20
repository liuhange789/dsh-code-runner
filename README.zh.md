# 代码即时运行 — 在对话里直接跑 JS 片段

零配置 · 零密钥 · 离线可用 · 零依赖

- 捕获 `console.log / info / warn / error` 输出并回显
- 在片段里写 `return <表达式>` 即可拿到返回值（片段按函数体执行，顶层 `return` 可用）
- 硬超时：默认 3 秒、最长 5 秒，死循环会在子进程中被终止
- `node:vm` 沙箱：**不提供** `require`、`process`、文件系统与网络全局对象（仅有 console 与 `JSON`、`Date`、`Math`、`URL`、`TextEncoder` 等标准内建）
- `code_check_syntax` 只报语法错误，不执行代码

DSH ≥ 0.2.0 · 任意模型 · 离线可用 · MIT

## 安装

```bash
dsh plugin --profile web add dsh-code-runner
```

然后说“帮我跑一下这段 JS”，或输入：

```text
/run console.log("hi"); return [1,2,3].reduce((a,b)=>a+b,0)
```

## 工具与命令

| 工具 | 作用 |
| --- | --- |
| `code_run_js` | 运行片段（`code`，可选 `timeout_ms`）→ 输出、结果或错误 |
| `code_check_syntax` | 仅做语法校验 |
| `/run <javascript>` | 命令行入口 |

## 说明

- `dsh` >= 0.2.2-rc.5 < 0.3.0，Node >= 20，MIT；零依赖、不联网；代码上限 2 万字符
- 这是便利性沙箱，不是安全边界，请勿运行不可信的恶意代码；默认不开启顶层 `await`（可包在 async IIFE 里 `return` 对应的 Promise）

---

如果它帮你省了一次切终端的来回，欢迎在 [github.com/liuhange789/dsh-code-runner](https://github.com/liuhange789/dsh-code-runner) 点一个 ⭐。

[English](./README.md)