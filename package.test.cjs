const assert = require('node:assert/strict')
const fs = require('node:fs')
const meta = require('./manifest.json')
const pkg = require('./package.json')
assert.equal(meta.id, 'selection-mark-menu')
assert.equal(meta.version, pkg.version)
assert.equal(meta.version, require('./package-lock.json').version)
assert.equal(require('./versions.json')[meta.version], meta.minAppVersion)
assert.equal(pkg.author, meta.author)
assert.equal(pkg.license, 'GPL-3.0-only')
assert.match(fs.readFileSync('LICENSE', 'utf8'), /Version 3, 29 June 2007/)
for (const file of ['README.md', 'README.zh-CN.md', 'CHANGELOG.md', 'main.js', 'styles.css']) {
  assert.ok(fs.statSync(file).size > 0)
}
for (const file of ['main.js', 'styles.css']) {
  assert.equal(fs.readFileSync(file, 'utf8'), fs.readFileSync('src/' + file, 'utf8').replaceAll('\r\n', '\n'))
}
const css = fs.readFileSync('styles.css', 'utf8')
assert.doesNotMatch(css, /:has\(|column-gap\s*:/)
assert.match(css, /\.setting-item\.smm-field/)
assert.equal(require('./package-lock.json').packages[''].version, meta.version)
assert.ok(fs.readFileSync('CHANGELOG.md','utf8').includes('## ' + meta.version + ' '))
console.log('Package checks passed')
