const assert = require('node:assert/strict')
class Element {
  children = []
  empty() { this.children = [] }
  addClass() {}
  setAttribute(key, value) { this[key] = value }
  setText(text) { this.text = text }
  createEl(tag, opts = {}) {
    const child = Object.assign(new Element(), { tag, text: opts.text })
    this.children.push(child)
    return child
  }
  createDiv() { return this.createEl('div') }
  all() { return [this, ...this.children.flatMap(c => c.all())] }
}
class Setting {
  constructor(el) { this.el = el }
  setName() { return this }
  setDesc() { return this }
  addText(fn) { fn({ setValue: () => ({ onChange: f => this.el.createEl('input').change = f }) }) }
  addButton(fn) {
    const b = this.el.createEl('button')
    fn({ setButtonText: text => { b.text = text; return { setWarning: () => ({ onClick: f => b.onclick = f }) } } })
  }
}
let language = 'zh-CN'
global.document = {}
const mock = {}
new Function('require', 'module', require('fs').readFileSync('main.js', 'utf8'))(
  () => ({ Plugin: class {}, PluginSettingTab: class {}, Setting, setIcon: (el, icon) => { el.icon = icon }, getLanguage: () => language }), mock)
const root = new Element()
const plugin = Object.assign(new mock.exports(), {
  loadData() {}, registerDomEvent() {}, saveData(data) { this.saved = structuredClone(data) },
  addSettingTab(tab) { this.tab = tab; tab.containerEl = root; tab.display() }
})
const click = text => root.all().find(e => e.text === text).onclick()
async function run() {
  await plugin.onload()
  click('🟢 高亮')
  const fields = root.all().filter(e => e.tag === 'input')
  fields[0].change('重点')
  fields[1].change('==⭐')
  assert.equal(root.all().find(e => e.tag === 'code').text, '==⭐选中的文字==')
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
  assert.equal(plugin.saved.rules[0].name, '重点')
  assert.ok(arrow('up').disabled)
  arrow('down').onclick()
  assert.equal(plugin.saved.rules[0].name, '小字')
  language = 'en'
  plugin.tab.display()
  checkArrows('Move Up', 'Move Down')
  const has = text => root.all().some(e => e.text === text)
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
  click('删除')
  assert.equal(plugin.saved.rules.length, 0)
  click('添加')
  click('未命名 · 已隐藏')
  assert.equal(plugin.saved.rules.length, 1)
  language = 'en'
  plugin.tab.display()
  click('Unnamed · Hidden')
  click('Delete')
  assert.ok(has('No marks yet'))
  assert.ok(has('Click “Add” to create your first mark.'))
  assert.ok(arrow('up').disabled && arrow('down').disabled)
  click('Add')
  const legacy = [{ name: '小字', before: '【', after: '】' }]
  plugin.loadData = () => ({ rules: structuredClone(legacy) })
  await plugin.onload()
  assert.ok(has('小字') && has('【Selected text】'))
  assert.deepEqual(plugin.rules, legacy)
  console.log('Settings and language checks passed')
}
run().catch(e => { console.error(e); process.exitCode = 1 })
