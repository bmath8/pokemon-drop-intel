<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

<!-- brian-os-standards v2: shared block. Edit it in bmath8/brian-os-standards, not here. -->
## Shared standard (all of Brian's repos)

- **One file for every agent.** Codex and Antigravity read this file; Claude Code reads it through `CLAUDE.md` (`@AGENTS.md`). Shared rules go here, never in a tool-specific file.
- **Checks:** `npm run lint && npx tsc --noEmit && npm test` passes on the final state of your change before you push or hand off (CI is limited, so nothing else catches a failure first); how often you run it while working is your call. No Stop hook runs the checks, so run them yourself before you stop. Never skip, delete or weaken a test to get green.
- **Bugs:** a fix ships with a regression test that fails without it (skill `bug-first`). **Review:** non-trivial work gets one review of the finished change from a fresh context that did not build it, because the session that wrote a change tends to confirm it; skill `model-split` covers when to spread a feature across models.
- **Secrets:** never read, print or commit real `.env*` files; names go in `.env.example`. Run `pre-commit install` once; gitleaks runs on every commit and in CI (`.github/workflows/gitleaks.yml`).
- **Brian does these himself** (write the steps instead): production deploys, migrations against real databases, Vercel/Supabase/GitHub setting changes, deleting anything outside this repo, anything that costs money.
- **Switching tools:** one agent per working tree. Treat uncommitted changes you didn't make as the previous agent's work and never discard them. Before stopping, update `## Where I stopped` in `.scratch/<feature>/plan.md`, and add a dated `STATE.md` entry for a material change.
- **AI calls:** model IDs come from config; defaults as of Nov 2026, picked for cost: Haiku 5.5 (classify/extract), Sonnet 5.5 (reasoning); local `gemma4:12b` for private data. No `temperature`/`top_p`/`top_k`/`budget_tokens`/prefill on Claude calls. LLM features keep 10–30 labeled examples in `evals/`. Every key has a spend cap.
- **Hooks** (run by `.claude/settings.json`, `.codex/config.toml` and Antigravity's `.agents/hooks.json`): Repo hooks are omitted in public mode (`--public`) so machine-specific paths are never published; run checks locally before pushing. Off for one session: `AGENT_GUARD=off`, `AGENT_VERIFY_ON_STOP=off`, `AGENT_HANDOFF_CHECK=off`.
- **Skills:** repo skills live in `.agents/skills/` and are copied to `.claude/skills/`. Shared ones come from `bmath8/brian-os-standards`; change them there and re-apply.
- **CI minutes are limited:** CI skips draft PRs, so run the checks locally before pushing and mark a PR ready only when done.
