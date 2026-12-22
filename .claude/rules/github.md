# GitHub, Actions and CodeQL

- `main` is protected. Work on a branch and open a pull request. Never bypass the protection.
- Tests run on pull requests and on `main`. Publishing happens only from `main`, after every test has passed.
- Start workflows with `permissions: {}`, give each job only what it needs, and pin actions to a full commit SHA.
- Remember a passed test part in the cache only after it has passed, with a key made from all files that affect it.
- CodeQL's default setup does not run `npm ci`, so Gradle cannot find Capacitor and the Java analysis is poor.
  Java needs the manual build in `.github/workflows/codeql.yml`.
- GitHub refuses results from an advanced CodeQL workflow while the default setup is on. Change the setting, not the limits.
- Check the whole diff for secrets and personal details before every push.
