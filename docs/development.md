# Development

Use Node.js 20+ and npm. There are no third-party dependencies or compilation steps. The checked-in JavaScript and CSS are the editable source.

- `npm ci` checks the lockfile.
- `npm test` runs simulated editor and settings interactions and checks release metadata.
- `npm run package` tests and stages the four distribution files in `selection-mark-menu/`. On Windows it also creates `selection-mark-menu.zip` with PowerShell. On other systems run `zip -r selection-mark-menu.zip selection-mark-menu` from a clean checkout.

Before release, update the version in package.json and manifest.json, append the minimum supported Obsidian version to versions.json, update CHANGELOG.md and run `npm install --package-lock-only`. Test the minimum version in a disposable vault. Check both editing modes, Escape, Undo and persistence after reloading.

Use the exact version as the release tag without a leading v. Attach main.js, manifest.json and styles.css individually, plus LICENSE and the optional ZIP. Make the matching complete source available with the release. Never distribute data.json.
