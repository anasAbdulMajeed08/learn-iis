# Version control and releases

The Git repository starts at the imported `v1.0.0` snapshot. The history before that import is unavailable. The `main` branch holds the integrated source, including the dependency lockfile, browser checks and original artwork. Build outputs, local settings, dependencies and QA screenshots are excluded.

## Changes

Use a short-lived branch for each change. Keep related code and tests together or in adjacent commits. Use a concise summary such as `fix(build): keep notices out of starter files`. Include the reason in the commit body when the scope needs clarification.

Review the staged paths with `git diff --cached --stat` and run `git diff --cached --check`. For a UI change, inspect both desktop and phone sizes. Record the checks and any compatibility changes in the release notes.

## Preparing a release

1. Choose a semantic version. Use a patch for compatible fixes, a minor version for compatible features, and a major version for incompatible changes.
2. Update the npm manifests together with `npm version X.Y.Z --no-git-tag-version --ignore-scripts`. Update [the changelog](../CHANGELOG.md). The loading screen reads the package version at build time.
3. Install from the lockfile with `npm ci` and run `QA_CAPSTONE_URL=offline npm run verify`. The browser checks require Google Chrome. For desktop or course changes, also run the relevant [browser suites](../README.md#development). Use `npm run resources` to check browser cleanup across repeated visits.
4. Commit the release metadata on the tested source. Confirm `git status --short` is empty and check the final commit with `git show --stat HEAD`.
5. Create an annotated tag on the verified commit with `git tag -a vX.Y.Z -m "IIS Mastery X.Y.Z — release summary"`. Verify its target with `git show --no-patch vX.Y.Z`. Issue a new patch release if a published tag needs a correction.

## Distribution and rollback

The offline file is `IIS Mastery.html`. Build the web ZIP from the contents of a freshly generated `dist/` directory with `index.html` at the archive root. A fresh ZIP avoids retaining chunks from older builds. Extract into a staging directory and open the site before replacing a deployed copy.

For rollback, build the earlier tag in a separate directory with `git worktree add --detach ../iis-rollback vX.Y.Z`, followed by `npm ci` and `npm run build` there. Keep the main working directory intact.
