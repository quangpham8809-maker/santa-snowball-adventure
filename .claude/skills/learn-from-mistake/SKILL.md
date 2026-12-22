---
name: learn-from-mistake
description: Turn a confirmed mistake into a short prevention rule. Use after a bug fix, a failed CI run, a recurring error or a correction from the owner in this project.
---
# Learn from a mistake

1. **Confirm the cause.** Reproduce the fault or read the log. If it cannot be confirmed, say so and write no rule.
2. **Fix and verify.** Run the test that failed, then every test the change can affect. For timing faults, also run with `GAME_FRAME_MS=400`.
3. **Look for an existing rule** in `CLAUDE.md` and `.claude/rules/`. Update it if it covers the same thing, and remove what is no longer true.
4. **Write the rule** in the file for its subject: 1 to 3 lines that say what to do and why. No story, dates, secrets or personal details.
5. **Check** that `CLAUDE.md` is under 150 lines and that no two rules disagree.
6. **Report in Swedish:** what went wrong, the cause, how the fix was verified, and the new rule.

Never solve a failure by skipping tests, weakening assertions, raising every time limit or lowering a security setting.
