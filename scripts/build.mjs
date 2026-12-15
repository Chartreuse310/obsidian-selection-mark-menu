import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

// Obsidian compares the root artifacts with the release. No timestamp or bundler.
execFileSync(process.execPath, ['--check', 'src/main.js'], { stdio: 'inherit' })
for (const file of ['main.js', 'styles.css']) {
  const source = readFileSync('src/' + file, 'utf8').replaceAll('\r\n', '\n')
  writeFileSync(file, source)
}
