const assert = require('node:assert/strict')
class Element {
  children = []
  empty() { this.children = [] }
  addClass() {}
  setAttribute(key, value) { this[key] = value }
  setText(text) { this.text = text }
  createEl(tag, opts = {}) {
    const child = Object.assign(new Element(), { tag, cls: opts.cls, text: opts.text })
    this.children.push(child)
    return child
  }
  createDiv() { return this.createEl('div') }
  all() { return [this, ...this.children.flatMap(c => c.all())] }
}
class Setting {
  constructor(el) { this.el = el }
  setClass(cls) { assert.equal(cls, 'smm-field'); return this }
  setName() { return this }
  addText(fn) { fn({ setValue: () => ({ onChange: f => this.el.createEl('input').change = f }) }) }

}
let modern = true
let language = 'zh-CN'
global.document = { addEventListener() {}, removeEventListener() {} }
const mock = {}
const renderer = {}
new Function('require', 'module', require('fs').readFileSync('main.js', 'utf8') + '\nmodule.exports.previewTests = {canRenderSample, renderReading} ')(
  () => ({ Plugin: class {}, PluginSettingTab: class {}, Setting, Component: class {}, MarkdownRenderer: renderer, requireApiVersion: () => modern, setIcon: (el, icon) => { el.icon = icon }, getLanguage: () => language }), mock)
const root = new Element()
const plugin = Object.assign(new mock.exports(), {
  loadData() {}, registerEvent() {}, app: { workspace: { iterateAllLeaves() {}, on() {} } }, saveData(data) { this.saved = structuredClone(data) },
  addSettingTab(tab) { this.tab = tab; tab.containerEl = root; tab.display() }
})
const click = text => root.all().find(e => e.text === text).onclick()
async function run() {
  await plugin.onload()
  const byTag = tag => root.all().filter(e => e.tag === tag)
  for (const label of ['源码模式','编辑模式','阅读模式']) assert.ok(root.all().some(e => e.text === label))
  assert.equal(byTag('code')[0].text, '<small>选中的文字</small>')
  assert.deepEqual(byTag('small').map(e => e.text), ['选中的文字', '选中的文字'])
  assert.equal(byTag('span').filter(e => e.text === '<small>').length, 1)
  click('🟢 高亮')
  const fields = root.all().filter(e => e.tag === 'input')
  for (const [dot, color] of Object.entries({ '🟢':'green', '🔴':'red', '🟠':'orange', '🟡':'yellow', '🔵':'blue', '🟣':'purple' })) {
    fields[1].change('==' + dot)
    assert.equal(byTag('code')[0].text, '==' + dot + '选中的文字==')
    const mark = byTag('mark')[0]
    assert.equal(mark['data-highlight'], color)
    assert.equal(mark.text, '选中的文字')
    const spans = byTag('span')
    assert.equal(spans.find(e => e.cls === 'cm-highlight cm-highlight-' + color).text, mark.text)
    assert.equal(spans.find(e => e.cls === 'highlight-swatch')['data-highlight'], color)
    assert.equal(spans.filter(e => e.cls?.includes('cm-highlight-' + color)).length, 3)
  }
  modern = false
  fields[1].change('==🟢')
  assert.equal(byTag('mark')[0].text, '🟢选中的文字')
  assert.equal(byTag('mark')[0]['data-highlight'], undefined)
  modern = true
  fields[1].change('<img src=x>')
  assert.equal(byTag('img').length, 0)
  assert.equal(byTag('mark').length, 0)
  fields[0].change('重点')
  fields[1].change('==⭐')
  assert.equal(root.all().find(e => e.tag === 'code').text, '==⭐选中的文字==')
  assert.equal(byTag('mark')[0].text, '⭐选中的文字')
  assert.equal(byTag('mark')[0]['data-highlight'], undefined)
  assert.equal(byTag('span').find(e => e.cls === 'cm-highlight').text, '⭐选中的文字')
  assert.equal(byTag('span').filter(e => e.text === '==').length, 2)
  click('重点')
  const arrow = direction => root.all().find(e => e.icon === 'arrow-' + direction)
  const checkArrows = (up, down) => {
    for (const [key, label] of Object.entries({up, down})) {
      const b = arrow(key)
      assert.equal(b.text, '')
      assert.equal(b.title, label)
      assert.equal(b['aria-label'], label)
    }
  }
  checkArrows('上移', '下移')
  assert.ok(arrow('down').disabled)
  arrow('up').onclick()
  await plugin.flush()
  assert.equal(plugin.saved.rules[0].name, '重点')
  assert.ok(arrow('up').disabled)
  arrow('down').onclick()
  await plugin.flush()
  assert.equal(plugin.saved.rules[0].name, '小字')
  language = 'en'
  plugin.tab.display()
  checkArrows('Move Up', 'Move Down')
  const has = text => root.all().some(e => e.text === text)
  assert.ok(['Source Mode','Editing Mode','Reading Mode'].every(has))
  assert.ok(has('Menu Preview') && has('Mark Settings') && has('Small Text'))
  assert.ok(has('重点') && has('==⭐Selected text=='))
  const saved = structuredClone(plugin.saved)
  plugin.loadData = () => structuredClone(saved)
  language = 'de'
  await plugin.onload()
  assert.ok(has('Small Text') && has('重点'))
  assert.deepEqual(plugin.rules, saved.rules)
  language = 'zh-TW'
  plugin.tab.display()
  assert.ok(has('小字') && has('重点'))
  click('删除')
  click('撤销删除')
  await plugin.flush()
  assert.deepEqual(plugin.saved.rules, saved.rules)
  click('删除')
  click('删除')
  await plugin.flush()
  assert.equal(plugin.saved.rules.length, 0)
  click('添加')
  click('未命名 · 已隐藏')
  await plugin.flush()
  assert.equal(plugin.saved.rules.length, 1)
  language = 'en'
  plugin.tab.display()
  click('Unnamed · Hidden')
  click('Delete')
  assert.ok(has('No marks yet'))
  assert.ok(has('Click “Add” to create your first mark.'))
  assert.ok(arrow('up').disabled && arrow('down').disabled)
  click('Add')
  assert.ok(has('Undo Delete'))
  await plugin.flush()
  const writes = []
  plugin.saveData = async data => { writes.push(data) }
  const name = byTag('input')[0]
  name.change('a')
  name.change('ab')
  name.change('abc')
  assert.equal(writes.length, 0)
  plugin.tab.hide()
  await plugin.flush()
  assert.deepEqual(writes.map(d => d.rules[0].name), ['abc'])
  const legacy = [{ name: '小字', before: '【', after: '】' }]
  plugin.loadData = () => ({ rules: structuredClone(legacy) })
  await plugin.onload()
  assert.ok(has('小字') && has('【Selected text】'))
  assert.deepEqual(plugin.rules, legacy)
  const { canRenderSample, renderReading } = mock.exports.previewTests
  assert.ok(canRenderSample('==🟢Selected text=='))
  assert.ok(canRenderSample('<small>Selected text</small>'))
  assert.ok(!canRenderSample('![](https://example.org)Selected text'))
  assert.ok(!canRenderSample('<small class="custom">Selected text</small>'))
  const pending = []
  renderer.render = async (_, text, el) => {
    el.textContent = text
    el.childNodes = [text]
    await new Promise(resolve => pending.push(resolve))
  }
  const target = {
    ownerDocument: { createElement: () => ({}) }, isConnected: true,
    replaceChildren(text) { this.result = text }
  }
  let children = 0
  const host = { addChild() { children++ }, removeChild() { children-- } }
  const first = renderReading(host, target, 'old')
  target.previewText = 'new'
  const last = renderReading(host, target, 'new')
  pending[1]()
  await last
  pending[0]()
  await first
  assert.equal(target.result, 'new')
  assert.equal(children, 0)
  console.log('Settings and language checks passed')
}
run().catch(e => { console.error(e); process.exitCode = 1 })
