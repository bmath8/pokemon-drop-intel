---
name: model-split
description: Use for a feature that takes more than one sitting, or when asked to plan, build and review across models. Explains when spreading work across models (Claude, Codex, Gemini) saves usage, and how to get an independent review of the result.
---

# Model split: when to spread work across models

Two aims, and the split is only worth making when it serves one of them.

1. An independent review. The session that built a change shares its own assumptions, so it tends to confirm its work. Non-trivial work is reviewed once, when it is finished, by a fresh context that did not build it. A different vendor is the best reviewer because it makes different mistakes (Codex `/review` or Gemini in Antigravity when Claude built it; Claude when Codex built it); a fresh session of the same tool is the fallback. Give the reviewer the diff and the plan, not your conclusions.
2. Usage spent where it matters. Brian pays for Claude, ChatGPT and Gemini, each with its own limits. The strongest model earns its cost where judgement matters (the design, a hard bug, the plan); a cheaper, faster one is enough to build from a plan that is already specific.

## When it pays off

- Worth it: a feature that spans sessions, or one large enough that a written plan lets a cheaper model do the building.
- Not worth it: a small fix, or anything one session can hold. Every handoff makes the next session rebuild context, which costs more than it saves. One model, skill `bug-first` if it is a bug, done.

How you divide the work is your call. Split it by the context each part needs, not by a fixed set of roles.

## What makes a split work

Sessions share no memory, so everything the next one needs is in the repo:

- A plan in `.scratch/<feature>/plan.md` that a reader with no chat history can follow: goal, non-goals, acceptance checks written as commands, risks. Brian's OK on it if he did not ask for this exact feature.
- One agent per working tree, because two tools writing the same checkout overwrite each other. Use a `git worktree` if two must run at once.
- A builder that finds the plan wrong stops and updates "Where I stopped" instead of quietly building something else.
- Review findings (bugs, missing tests, scope creep) go into the plan, and the PR links the plan and says which tool built and which reviewed.
