import { copyFileSync, mkdirSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const folder = 'selection-mark-menu'
const files = ['main.js', 'styles.css', 'manifest.json', 'LICENSE']
mkdirSync(folder, { recursive: true })
if (readdirSync(folder).some(name => !files.includes(name))) {
  throw new Error('Unexpected files in staging directory. Use a clean checkout.')
}
for (const file of files) copyFileSync(file, folder + '/' + file)
if (process.platform === 'win32') {
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
    'Compress-Archive -LiteralPath selection-mark-menu -DestinationPath selection-mark-menu.zip -Force -ErrorAction Stop'])
} else {
  execFileSync('zip', ['-q', '-X', '-FS', folder + '.zip', ...files.map(file => folder + '/' + file)])
}
