# Santa's Snowball Adventure

An offline snowball game for a young child. Phaser 4, TypeScript, Vite, and Capacitor for Android.
Reply to the owner in Swedish, simply and step by step. Text inside the game is English.

## Commands
- `npm test` runs the logic tests. `npm run test:browser` runs the browser tests; add file names to run only some.
- `npm run build` checks types and builds. `npm run android` also updates the Android project.
- `npm run art` redraws the pictures. Run it after any change to the drawings.

## Continuous learning
After a confirmed mistake, a recurring error, a correction from the owner or a CI failure:
1. Find and confirm the root cause. A guess is not a cause: reproduce it or read the log.
2. Fix it, and verify the fix with tests.
3. Use the skill `learn-from-mistake` to add or update one rule of 1 to 3 lines.
4. Tell the owner in Swedish what was learned.

Read these rules before starting. Update an existing rule instead of adding a similar one.
Keep this file under 150 lines and put details in `.claude/rules/`.

## Always
- Never skip a test, weaken an assertion or lower a security limit to get a green result.
- Say that something is tested only if it was. Name what was not tested, such as a real phone.
- Never commit secrets, signing keys, keystores, APK files or personal details. This repository is public.
- The game has no ads, tracking, accounts, purchases or network requests while playing.
- Ask the owner before creating signing keys, publishing an APK or making a security setting weaker.

## Rules by subject
- Browser tests: @.claude/rules/browser-tests.md
- GitHub, Actions and CodeQL: @.claude/rules/github.md
- Android: @.claude/rules/android.md
- Phones and browsers: @.claude/rules/phones.md
