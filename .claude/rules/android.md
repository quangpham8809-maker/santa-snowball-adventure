# Android

- Run `npm ci` before Gradle. `android/capacitor.settings.gradle` points into `node_modules/@capacitor`.
- `android/gradlew` must stay executable in Git, or it cannot start on Linux.
- After a change to the game, run `npm run android` before building, or the APK contains the old game.
- Versions of Java, the SDK and Gradle that work are listed in `ANDROID-BUILD.md`. Compare with it before an upgrade.
