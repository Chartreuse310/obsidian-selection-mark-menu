# Development

Use Node.js 20+ and npm. There are no third-party runtime or build dependencies. Edit `src/main.js` and `src/styles.css`. The root copies are generated. Do not edit them directly.

- `npm ci` checks the lockfile.
- `npm run build` checks JavaScript syntax and writes the two root artifacts using LF line endings.
- `npm test` builds and runs editor, settings and distribution checks.
- `npm run package` runs the tests, stages the four files in `selection-mark-menu/` and creates `selection-mark-menu.zip`. Windows uses PowerShell. Linux and macOS require zip.

## Release

1. Update package.json, package-lock.json, manifest.json, versions.json and CHANGELOG.md. Use a numeric version without a v prefix.
2. Run `npm run package`. Test both editing modes and settings in a disposable vault. Check alignment in English and Chinese. Push the reviewed commit and wait for Checks.
3. In the Obsidian Community dashboard, run **Review branch** on the pushed commit and review the results before tagging.
4. With publication approval, push the exact version tag on that commit. This triggers the release workflow. It checks the tag, builds and tests, attests all five files, uploads a draft, downloads the assets, checks bytes and provenance, and publishes only after verification. Do not create a second release manually.
5. Check the published assets and the new community scan. If verification fails, inspect the workflow and any draft before retrying. Never distribute data.json.

The two runtime artifacts are byte-reproducible. ZIP metadata may vary. Keep the complete matching source and GPL license available with the release.
