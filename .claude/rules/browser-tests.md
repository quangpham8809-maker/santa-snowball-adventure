# Browser tests

- Wait for a state, never for a fixed time. Use `tap`, `ready`, `until`, `on` and `saved` in `tests/e2e/helper.mjs`.
  `wait` is only for checking that nothing happens during a time.
- GitHub's computers have no graphics card and may draw about one picture per second. A new Phaser button can be
  pressed only after the next picture. Below 5 pictures per second Phaser moves the game only about 17 ms per picture,
  so 1.5 game seconds take about 90 pictures. Count limits in pictures, not in seconds.
- Before pressing, check that the button is drawn, visible, still, uncovered and that the screen has finished fading.
- Test slow drawing locally with `GAME_FRAME_MS=400`, and software graphics with `GAME_SOFTWARE=1`.
- Run one `tools/e2e.mjs` at a time. Two runs share a build folder and break each other.
- Use `withGame`, so that a failure leaves a picture and a log in `test-results/`.
- If a run was stopped from outside, for example by a time limit, "Target crashed" is not a game fault. Run it again.
- The game's content security policy blocks code made from strings. Pass functions to Playwright, not strings.
- A test that opens a built file must build it first. Files ignored by Git exist on your computer but not on GitHub.
  Try CI changes in a clean `git clone` with `npm ci` before pushing.
- Close the browser when a test cannot start. An open browser keeps the whole run waiting.
