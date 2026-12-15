---
name: bug-first
description: Use when fixing a bug, regression, flaky behaviour or "it doesn't work" report. The fix ships with a regression test that fails without it and passes with it.
---

# Bug first: a regression test that fails without the fix

Goal: the bug is fixed at its cause, and a test would catch it if it came back.

Why the test has to be seen failing: a test that passes on the broken code is not exercising the bug, so it says nothing about the fix and will not catch a regression. Watching it fail for the reported reason is the evidence that it reproduces the bug that was reported and not a neighbour of it.

## Done when

- The bug is stated in one line: input, expected, actual. If it can't be, the report needs another read or a question to Brian before any code changes.
- A test fails on the code without the fix, for that reason, and passes with the fix.
- The repo's completion check from AGENTS.md passes.
- The report gives the cause in one sentence, with the failing output before and the passing output after.

## Your call

- Where the test lives. A unit test next to the code is usually the cheapest; an end-to-end test fits when the bug is in the wiring.
- The order of work. Test-first is the usual route, but when the cause is already clear you can write the fix and then show the test failing with the fix taken out. What counts is that the failure was observed.
- How deep to dig before fixing. Keep unrelated refactors out of the change, so the diff shows the cause.

## Limits

- Don't delete, skip or loosen an existing test to make the fix pass: that hides a second bug instead of fixing the first.
- When no test can reproduce the bug (timing, hardware, a third-party outage), say so and explain how you checked the fix instead.
