# Development rules (apply to both repos: AvaAwaAnd and ava_gem)

## Definition of Done

A task is **not complete** until evidence of testing is provided. Until then, report it as "implemented, not verified" — never "done".

1. **Tests per logical task.** Every logical change is covered by tests, and those tests pass.
2. **Tests must fail without the change.** Prove each new/changed test actually exercises the change: revert or stash the production change (keep the test), run the test, confirm it FAILS, then restore the change and confirm it PASSES. A test that passes both ways does not count.
3. **UI changes are also validated in the real UI.** Run the real app (Android build/emulator, or the web app via `npm run dev` in the browser) and exercise the changed behaviour. Unit tests alone are not sufficient for UI work.
4. **Evidence goes in the final report**, for each task:
   - test names and the command(s) run;
   - the failing result without the change and the passing result with it;
   - for UI changes: what was done in the real UI and what was observed (screenshot/snapshot/log where possible).
5. If something cannot be tested (e.g. no emulator available, missing API key), say so explicitly and ask — do not mark the task done.

## Pull request review

Every PR review covers all three points, and the review report states the result of each:

1. **Does the change work?** Verify it by the Definition of Done above: check out the PR, run the tests, confirm new tests fail without the change and pass with it, and validate UI changes in the real UI. Don't take the PR description's word for it.
2. **Defects and edge cases.** Look for bugs, unhandled inputs (null/empty/boundary values, malformed data, offline/error paths), concurrency and lifecycle issues, regressions in existing behaviour, and missing test coverage for those cases.
3. **Architecture fit.** Check that the solution sits reasonably in the existing structure (e.g. shared logic in `:shared`, UI/MVVM in `:app`, no duplicated logic between Kotlin and the web TS, wasm bridge kept in sync), follows existing conventions, and doesn't add needless complexity or coupling.

Findings are ranked by severity; anything that blocks merge is called out explicitly.

## Cross-repo reminder
Kotlin changes in `:shared` that affect web need the wasm rebuilt and copied into `ava_gem/kmplib`; verify the web side with that rebuilt copy.
