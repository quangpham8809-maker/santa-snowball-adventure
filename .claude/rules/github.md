# GitHub, Actions and CodeQL

- `main` is protected. Work on a branch and open a pull request. Never bypass the protection.
- Tests run on pull requests and on `main`. Publishing happens only from `main`, after every test has passed.
- Start workflows with `permissions: {}`, give each job only what it needs, and pin actions to a full commit SHA.
- Never use a cache as proof that tests passed. Caches from a pull request cannot be read on `main`, and never use
  `pull_request_target` to get around that. Cache only npm downloads.
- `CI summary` is the check that `main` must demand. GitHub counts a skipped check as passed, so the summary always runs
  and looks at every result itself. Name the needed results in `if` when a job before may be skipped.
- Before moving a test away from `main`, read the rules for `main` and confirm that they demand the check.
- CodeQL's default setup does not run `npm ci`, so Gradle cannot find Capacitor and the Java analysis is poor.
  Java needs the manual build in `.github/workflows/codeql.yml`.
- GitHub refuses results from an advanced CodeQL workflow while the default setup is on. Change the setting, not the limits.
- Check the whole diff for secrets and personal details before every push.
