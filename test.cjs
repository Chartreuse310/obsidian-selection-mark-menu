const assert = require('node:assert/strict')
let items, shown
const popupDOM = {
  documentElement: { clientWidth: 800, clientHeight: 600 },
  body: { appendChild() { shown = true } },
  createElement() {
    return {
      ownerDocument: this, style: {}, offsetWidth: 140, offsetHeight: 80,
      appendChild(item) { items.push(item) },
      contains(target) { return target === this },
      click() { this.onclick() },
      remove() { shown = false }
    }
  }
}
const moduleMock = {}
new Function('require','module',require('fs').readFileSync('main.js','utf8'))(
  () => ({ Plugin: class {}, PluginSettingTab: class {}, Notice: class {} }), moduleMock)
global.document = { ...popupDOM,
  addEventListener(k, f) { listeners[k] = f },
  removeEventListener(k) { delete listeners[k] }
}
const events = {}
const listeners = {}
let text, output, count
const view = { getMode: () => 'source', containerEl: { contains: () => true },
  editor: { getSelection: () => text, listSelections: () => Array(count),
    getCursor: key => key, replaceRange: value => output = value, focus() {} } }
const plugin = Object.assign(new moduleMock.exports(), {
  loadData() {}, addSettingTab() {}, registerEvent() {},
  app: { workspace: { iterateAllLeaves() {}, on(k, fn) { events[k] = fn }, getActiveViewOfType: () => view } }
})
async function select(value, n = 1, button = 0) {
  text = value
  count = n
  shown = false
  items = []
  output = null
  const event = { button, target: { closest: () => true } }
  listeners.mousedown(event)
  listeners.mouseup(event)
  await new Promise(resolve => setTimeout(resolve, 10))
}
async function run() {
  await plugin.onload()
  await select('内容')
  assert.ok(shown)
  assert.deepEqual(items.map(i => i.textContent), ['Small Text', '🟢 Highlight'])
  document.documentElement.lang = 'zh'
  await select('内容')
  assert.deepEqual(items.map(i => i.textContent), ['小字', '🟢 高亮'])
  items[0].click()
  assert.equal(output, '<small>内容</small>')
  await select('内容')
  items[1].click()
  assert.equal(output, '==🟢内容==')
  await select('  one  \r\n\r\n- [ ] two\n> three\n')
  items[1].click()
  assert.equal(output, '  ==🟢one==  \r\n\r\n- [ ] ==🟢two==\n> ==🟢three==\n')
  await select('a\n\nb')
  items[0].click()
  assert.equal(output, '<small>a</small>\n\n<small>b</small>')
  plugin.rules.push({name:'block',before:'<div>',after:'</div>'})
  await select('a\n\nb')
  items[2].click()
  assert.equal(output, '<div>a\n\nb</div>')
  plugin.rules.push({name:'literal', before:'a', after:'b'})
  for (const [input, index, expected] of [
    ['<small>内容</small>', 0, '内容'],
    ['==🟢a==\n\n- ==🟢b==', 1, 'a\n\n- b'],
    ['==🟢a==\nb', 1, '==🟢a==\n==🟢b=='],
    ['<div>a\n\nb</div>', 2, 'a\n\nb'],
    ['a normal b', 3, 'aa normal bb']
  ]) {
    await select(input)
    items[index].click()
    assert.equal(output, expected)
  }
  plugin.rules.push({name:'plain', before:'==', after:'=='})
  for (const [input, index, expected] of [
    ['==🔴内容==', 1, '==🟢内容=='],
    ['==内容==', 1, '==🟢内容=='],
    ['==🟢内容==', 4, '==内容=='],
    ['==🟢️内容==', 1, '内容'],
    ['==🔴a== and ==🟢b==', 1, '==🟢a== and ==🟢b=='],
    ['==🟢a== and ==🟢b==', 1, 'a and b'],
    ['before ==🔵part== end', 1, 'before ==🟢part== end'],
    ['==🟢a==\n- ==🟣b==\n\nc', 1, '==🟢a==\n- ==🟢b==\n\n==🟢c=='],
    ['==🔴a== ==b', 1, null],
    ['==🔴==', 1, null]
  ]) {
    await select(input)
    items[index].click()
    assert.equal(output, expected, input)
  }
  const colors = ['', '🔴', '🟠', '🟡', '🟢', '🔵', '🟣']
  const previousRules = plugin.rules
  plugin.rules = colors.map(dot => ({ name: dot || 'plain', before: '==' + dot, after: '==' }))
  for (const from of colors) {
    for (const [index, to] of colors.entries()) {
      await select('==' + from + '内容==')
      items[index].click()
      assert.equal(output, from === to ? '内容' : '==' + to + '内容==', from + ' -> ' + to)
    }
  }
  plugin.rules = previousRules
  console.log('49 highlight conversions passed')
  const originalEditor = view.editor
  let range
  view.editor = {...originalEditor,
    getLine: () => 'x==🔴abc==y',
    getCursor: key => ({line:0, ch:key === 'from' ? 5 : 5 + text.length}),
    replaceRange(value, a, b) { output = value; range = [a.ch, b.ch] }
  }
  await select('abc')
  items[1].click()
  assert.equal(output, '==🟢abc==')
  assert.deepEqual(range, [1,10])
  await select('ab')
  items[1].click()
  assert.equal(output, null)
  // Brackets delimit the visible selection. Assert the entire resulting note.
  for (const [fixture, expected] of [
    ['x==🔴[aa== and ==🔵bb]==y', 'x==🟢aa== and ==🟢bb==y'],
    ['x==🟢[aa== and ==🟢bb]==y', 'xaa and bby'],
    ['x[==🔴aa== and ==🔵bb]==y', 'x==🟢aa== and ==🟢bb==y'],
    ['x==🔴[aa== and ==🔵bb==]y', 'x==🟢aa== and ==🟢bb==y'],
    ['x==🔴[aa==\n\n- ==🔵bb]==y', 'x==🟢aa==\n\n- ==🟢bb==y'],
    ['x==🔴a[a== and ==🔵bb]==y', null],
    ['x==🔴[aa== and ==🔵b]b==y', null],
    ['x=[=🔴aa== and ==🔵bb=]=y', null],
    ['x==🔴[aa== and ==broken==🔵bb]==y', null]
  ]) {
    const start = fixture.indexOf('[')
    const end = fixture.indexOf(']') - 1
    const note = fixture.replace('[','').replace(']','')
    const lines = note.split('\n')
    const pos = offset => {
      const rows = note.slice(0, offset).split('\n')
      return {line: rows.length - 1, ch: rows.at(-1).length}
    }
    const offset = p => lines.slice(0,p.line).reduce((n,line) => n + line.length + 1,0) + p.ch
    view.editor = {...originalEditor,
      getLine: n => lines[n],
      getCursor: key => pos(key === 'from' ? start : end),
      replaceRange(value,a,b) { output = note.slice(0,offset(a)) + value + note.slice(offset(b)) }
    }
    await select(note.slice(start,end))
    items[1].click()
    assert.equal(output, expected, fixture)
  }
  view.editor = originalEditor
  await select('旧')
  text = '新'
  items[0].click()
  assert.equal(output, null)
  for (const args of [[' '], ['多', 2], ['右', 1, 2]]) {
    await select(...args)
    assert.equal(shown, false)
  }
  for (const [type, event] of [
    ['keydown', {key:'a'}], ['keydown', {key:'Backspace'}], ['keydown', {key:'Delete'}],
    ['keydown', {key:'Process', keyCode:229}], ['compositionstart', {}],
    ['beforeinput', {}], ['input', {}], ['paste', {}], ['cut', {}]
  ]) {
    await select('original')
    listeners[type](event)
    assert.equal(shown, false, type)
    items[0].click()
    assert.equal(output, null)
  }
  await select('keep')
  listeners.keydown({key:'Shift'})
  assert.ok(shown)
  const popup = plugin.menu
  let prevented = false
  listeners.mousedown({target:popup, button:0, preventDefault(){ prevented = true }})
  assert.ok(prevented)
  for (const key of ['=', '=']) {
    listeners.keydown({key, preventDefault:assert.fail, stopPropagation:assert.fail})
    assert.equal(shown, false)
    assert.equal(output, null)
    assert.equal(text, 'keep')
  }
  const quick = select('fast')
  listeners.keydown({key:'='})
  await quick
  assert.equal(shown, false)
  for (const key of ['Escape','ArrowDown','Enter','Tab']) {
    await select('keep')
    listeners.keydown({key})
    assert.equal(shown, false)
  }
  const pending = select('fast')
  listeners.beforeinput({})
  await pending
  assert.equal(shown, false)
  // A command can replace text via the editor API without any DOM input event.
  for (const shortcut of [{key:'b',ctrlKey:true}, {key:'k',metaKey:true}, {key:'1',altKey:true}]) {
    await select('selected')
    listeners.keydown(shortcut)
    events['editor-change']({}, {})
    assert.ok(shown, 'another editor must not close the menu')
    events['editor-change'](view.editor, view)
    assert.equal(shown, false, 'command edits dismiss the menu')
    items[0].click()
    assert.equal(output, null, 'a dismissed menu cannot apply a stale rule')
  }
  const pendingCommand = select('pending')
  events['editor-change'](view.editor, view)
  await pendingCommand
  assert.equal(shown, false)
  const secondary = {}
  const doc = { ...popupDOM,
    addEventListener(k, f) { assert.ok(!secondary[k]); secondary[k] = f },
    removeEventListener(k) { delete secondary[k] }
  }
  events['window-open'](null, {document: doc})
  events['window-open'](null, {document: doc})
  const event = {button: 0, target: {closest: () => true}}
  const other = {document: doc}
  text = 'popout'
  items = []
  secondary.mousedown(event)
  secondary.mouseup(event)
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(plugin.menu.ownerDocument, doc)
  listeners.input({})
  assert.equal(shown, true)
  events['editor-change'](view.editor, view)
  assert.equal(shown, false)
  secondary.mousedown(event)
  secondary.mouseup(event)
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.ok(shown)
  secondary.compositionstart({})
  assert.equal(shown, false)
  events['window-close'](null, other)
  assert.deepEqual(secondary, {})
  output = null
  items[0].click()
  assert.equal(output, null)
  for (const change of ['file', 'mode', 'editor', 'position', 'unload']) {
    view.file = { path: 'a.md' }
    view.getMode = () => 'source'
    view.editor.getCursor = key => key
    await select('same')
    if (change === 'file') view.file = { path: 'b.md' }
    if (change === 'mode') view.getMode = () => 'preview'
    if (change === 'editor') view.editor = { ...view.editor }
    if (change === 'position') view.editor.getCursor = () => 'other'
    if (change === 'unload') plugin.onunload()
    items[0].click()
    assert.equal(output, null, change)
  }
  const make = rules => Object.assign(new moduleMock.exports(), {
    loadData: () => ({rules}), addSettingTab() {}, registerEvent() {}, app: plugin.app
  })
  const partial = make([{name:'legacy', before:'★'}])
  await partial.onload()
  assert.equal(partial.rules[0].after, '')
  for (const bad of [null, {}, [null], [{name:42}], [{name:'bad',after:[]}]] ) {
    const broken = make(bad)
    await broken.onload()
    assert.deepEqual(broken.rules, [])
  }
  console.log('Editor and menu language checks passed')
}
run().catch(e => { console.error(e); process.exitCode = 1 })
