---
name: lean-security
description: >-
  Token-efficient coding and AppSec guardrails for projeto_azevedo (Vanilla JS/Web).
  Use when editing src/, index.html, reviewing git diffs, handling JSON/CSV/DOM/storage,
  or when asked for security review or low-token mode.
---

# Lean Security & Token Efficiency

Compact rules synthesized from `semgrep/skills` (`code-security`), `OWASP/secure-agent-playbook` (`code-review-security`), `trailofbits/skills` (`differential-review`), and `JuliusBrussee/caveman` (`caveman`).

## 1. Token & Context Discipline

- **Scope lock:** Inspect only `src/`, `styles/`, `index.html`, `test/`, `tests/`. Never read `onp-spec-driven-main/`, `node_modules/`, `.git/`, `*.xlsx`, or `*.pdf` unless explicitly requested.
- **Locate before reading:** Search with `rg`/`Select-String` first; read only needed line ranges, never full files unnecessarily.
- **Diff-first reviews:** Audit `git diff` or changed functions only—do not re-read unchanged modules.
- **Bounded command output:** Run `npm test` / `node --test` and inspect failures/totals only; avoid dumping verbose logs into context.
- **Terse output:** Lead with the answer/action. Drop greetings, filler, and recaps. Keep file paths, symbols, commands, and errors exact. Switch to full clear prose for security warnings or irreversible actions.

## 2. AppSec Rules for `projeto_azevedo` (OWASP / Semgrep)

Check these on every change touching input, DOM, storage, or export:

1. **XSS & DOM (`src/app.js`, `src/ui/*`):** Never interpolate raw user, JSON, or state strings (`cliente`, `produto`, `assessor`, `periodo`, notes) into `innerHTML`/`outerHTML`/`insertAdjacentHTML`. Use `textContent` or an HTML-escape helper.
2. **CSP (`index.html`):** Preserve `default-src 'self'`, `script-src 'self'`, `connect-src 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`. Never add `'unsafe-eval'` or `'unsafe-inline'` to `script-src`.
3. **JSON & Storage (`src/core/storage.js`):** Every new persisted/imported field must pass `assertNoPrototypePollution`, strict `ALLOWED_*_KEYS` allowlists, type/range checks, and `MAX_OPERATIONS` limits.
4. **CSV / Formula Injection (`src/core/exporter.js`):** All exported text cells must pass through `neutralizeCsvFormula` (prefixing `'`, `=`, `+`, `-`, `@`, `\t`, `\r`).
5. **Code Injection & Secrets:** Never use `eval()`, `new Function()`, or dynamic `import()` from user data. Never hardcode tokens/keys or commit client data (`*.xlsx`, `*.pdf`).

## 3. Security Review Output Format

Report concrete findings only (no generic lectures):
- `[SEVERITY] file:line` — issue + 1-line exploit/impact + minimal fix.
- List positive controls preserved when relevant.
