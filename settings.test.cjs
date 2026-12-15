const assert = require('node:assert/strict')
class Element {
  children = []
  empty() { this.children = [] }
  addClass() {}
  setAttribute() {}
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
global.document = {}
const mock = {}
new Function('require', 'module', require('fs').readFileSync('main.js', 'utf8'))(
  () => ({ Plugin: class {}, PluginSettingTab: class {}, Setting }), mock)
const root = new Element()
const plugin = Object.assign(new mock.exports(), {
  loadData() {}, registerDomEvent() {}, saveData(data) { this.saved = structuredClone(data) },
  addSettingTab(tab) { tab.containerEl = root; tab.display() }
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
  click('上移')
  assert.equal(plugin.saved.rules[0].name, '重点')
  click('下移')
  assert.equal(plugin.saved.rules[0].name, '小字')
  click('删除标注')
  click('删除标注')
  assert.equal(plugin.saved.rules.length, 0)
  click('添加标注')
  click('未命名 · 已隐藏')
  assert.equal(plugin.saved.rules.length, 1)
  console.log('Settings checks passed')
}
run().catch(e => { console.error(e); process.exitCode = 1 })
