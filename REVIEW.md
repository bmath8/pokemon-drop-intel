# Code Review Guidelines (`REVIEW.md`)

Shared review contract for Claude Code (`/code-review`), Codex, Antigravity, and human reviewers. Flag any violation in sections 1–2 as blocking.

## 1. Security, Secrets & Privacy (Block on Any Failure)

- **No secrets anywhere:** Never commit `.env*` files (only `.env.example`), hardcoded passwords, API keys, tokens, or env-var fallback literals (`process.env.X || "literal"`).
- **Safe boundaries:** Validate untrusted inputs, guard external fetches against SSRF, and ensure auth/authorization checks cannot be bypassed.
- **Database & RLS (if applicable):** Every new table has Row Level Security enabled and explicit policies in the same migration (`USING` + `WITH CHECK` on `UPDATE`). Never trust `user_metadata` in RLS.
- **Privacy by default:** Family photos, documents, and details of living relatives remain private unless explicitly authorized.
- **Harness & CI files are code:** Audit changes to `.agents/`, `.claude/`, `.codex/`, `.github/workflows/`, and `package.json` scripts with the same rigor as production code.

## 2. `$0` Free-Tier & Operational Guardrails (Block on Uncapped Spend)

- **No unapproved paid APIs or plans:** Keep app runtimes within `$0` free-tier ceilings unless Brian explicitly approved spend. Never wire paid-only models (`gemini-4-neon`, `gemini-4-carbon`, `gemini-4-argon`, `lyria-*`, `veo-*`, `imagen-*`) into unbilled runtimes.
- **Bounded quotas & sandboxes:** Enforce daily caps fail-closed where external APIs are called (note Groq `<= 85–90` RPD ceiling). Offloaded Vercel Sandboxes must pass `--non-persistent` and clean up afterward.
- **No model IDs in git history:** Do not put LLM model IDs in code comments, commit messages, or PR descriptions.

## 3. Correctness, Verification & Tests

- **Evidence over claims:** Every non-trivial change is backed by real test, typecheck, or build output reported raw (what passed, what was skipped, what could not be verified).
- **No weakened gates:** Never skip, delete, or weaken existing tests or coverage floors to turn a check green.
- **Deterministic & maintainable:** Mock clocks instead of pinning tests to real calendar dates; prefer explicit state machines over tangled parallel boolean flags for complex lifecycles.

## 4. UI & Visual Craft (UI Changes Only)

- **Surface matches purpose:** Work tools prioritize clarity and restraint; consumer apps and showcases earn expressive craft anchored by refined typography and a written `DESIGN.md` (if present).
- **Visually verified:** UI changes are checked in a rendered browser across mobile and desktop viewports — not code-only.
- **Accessibility & motion floor:** Visible keyboard focus, WCAG AA contrast, zero horizontal overflow, purposeful motion only (no gratuitous `animate-pulse` / purple-card AI slop), and strict `prefers-reduced-motion` support.

## 5. Scope & Hygiene

- **Smallest clean diff:** Preserve unrelated edits and avoid drive-by rewrites.
- **Externalized state:** Material changes or decisions update `STATE.md` (when present) and any companion setup/architecture docs.
