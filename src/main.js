const { Plugin, MarkdownView, PluginSettingTab, Setting, getLanguage, setIcon, Notice, requireApiVersion, MarkdownRenderer, Component } = require('obsidian')

const messages = {
  undo: ["撤销删除","Undo Delete"],
  failed: ["保存标注失败，请检查笔记库的写入权限。","Could not save marks. Check vault write access."],
  invalid: ["标注配置异常，已暂停插件。请检查 data.json 并重新启用。","Invalid mark settings. Check data.json and re-enable the plugin."],
  small: ["小字","Small Text"],
  highlight: ["🟢 高亮","🟢 Highlight"],
  preview: ["菜单预览","Menu Preview"],
  up: ["上移","Move Up"],
  down: ["下移","Move Down"],
  add: ["添加","Add"],
  empty: ["暂无标注","No marks yet"],
  hint: ["点击「添加」创建第一项。","Click “Add” to create your first mark."],
  settings: ["标注设置","Mark Settings"],
  unnamed: ["未命名","Unnamed"],
  hidden: [" · 已隐藏"," · Hidden"],
  sample: ["选中的文字","Selected text"],
  label: ["菜单名称","Menu Label"],
  prefix: ["前缀","Prefix"],
  suffix: ["后缀","Suffix"],
  source: ["源码模式","Source Mode"],
  editing: ["编辑模式","Editing Mode"],
  reading: ["阅读模式","Reading Mode"],
  output: ["写入笔记的内容","Text inserted into the note"],
  remove: ["删除","Delete"]
}

function t(key) {
  const language = getLanguage?.() || document.documentElement?.lang || 'en'
  return messages[key][/^zh(?:[-_]|$)/i.test(language) ? 0 : 1]
}

// Only new built-ins carry a translation key. Legacy labels may be user edits.
function labelOf(rule) {
  return ['small', 'highlight'].includes(rule.defaultKey) ? t(rule.defaultKey) : rule.name
}

const defaults = () => [
  { defaultKey: 'small', name: t('small'), before: '<small>', after: '</small>' },
  { defaultKey: 'highlight', name: t('highlight'), before: '==🟢', after: '==' }
]

function loadRules(data) {
  if (data == null) return defaults()
  if (!Array.isArray(data.rules)) throw new Error(t('invalid'))
  return data.rules.map(rule => {
    if (!rule || typeof rule.name !== 'string' ||
        ['before', 'after'].some(key => rule[key] !== undefined && typeof rule[key] !== 'string')) {
      throw new Error(t('invalid'))
    }
    return { before: '', after: '', ...rule }
  })
}

function snapshot(editor) {
  if (editor.listSelections().length !== 1) return
  const text = editor.getSelection()
  if (!text.trim()) return
  return { text, from: editor.getCursor('from'), to: editor.getCursor('to') }
}

function inlinePair({before, after}) {
  return inlineMarks.find(([open, close]) =>
    before.startsWith(open) && after === close)
}

function colorPrefix(text) {
  return highlightColors.has(text.slice(0, 2))
    ? text.slice(0, text[2] === '\uFE0F' ? 3 : 2) : ''
}

function isHighlight(rule) {
  return rule.after === '==' && rule.before === '==' + colorPrefix(rule.before.slice(2))
}

// Parse complete spans only. Delimiters in code, escaped markers and unmatched
// boundaries are ambiguous; leave the selection intact rather than nesting.
function highlightLine(body, target) {
  if (!body.includes('==')) return { same: false, result: target + body + '==' }
  if (body.includes('`') || body.includes('\\==')) return null
  const pieces = body.split('==')
  if (pieces.length % 2 === 0) return null
  let same = true
  const plain = pieces.slice()
  for (let i = 1; i < pieces.length; i += 2) {
    const color = colorPrefix(pieces[i])
    const inner = pieces[i].slice(color.length)
    if (!inner.trim() || inner.startsWith('=') || pieces[i + 1].startsWith('=')) return null
    plain[i] = inner
    if (color.slice(0, 2) !== target.slice(2, 4)) {
      same = false
      pieces[i] = target.slice(2) + inner
    }
  }
  return { same, result: pieces.join('=='), unmarked: plain.join('') }
}

function formatSelection(text, rule) {
  const { before, after } = rule
  const pair = inlinePair(rule)
  // Only remove complete, unambiguous pairs. Literal words and one-sided rules
  // may be ordinary prose, so they only ever insert text.
  const unwrap = value => {
    if (!before || !after || !value.startsWith(before) || !value.endsWith(after)) return null
    if (!pair && !(/^[^\p{L}\p{N}\s]/u.test(before) && /[^\p{L}\p{N}\s]$/u.test(after))) return null
    const inner = value.slice(before.length, -after.length)
    if (!inner.trim() || inner.includes(pair?.[0] ?? before) || inner.includes(after)) return null
    if (before === '==' && highlightColors.has(inner.slice(0, 2))) return null
    return inner
  }
  if (!pair) return unwrap(text) ?? before + text + after
  // Preserve line endings and Markdown block prefixes. Only toggle off when
  // every selected nonblank body already carries this same mark.
  const lines = text.split(/(\r\n|\n|\r)/)
  const parts = []
  for (let i = 0; i < lines.length; i += 2) {
    const line = lines[i]
    const prefix = line.match(/^[ \t]*(?:>[ \t]*)*(?:(?:#{1,6}|[-+*]|\d+[.)])[ \t]+(?:\[[ xX]\][ \t]+)?)?/)[0]
    const body = line.slice(prefix.length).trimEnd()
    if (body) parts.push({ i, prefix, body, tail: line.slice(prefix.length + body.length), inner: unwrap(body) })
  }
  if (isHighlight(rule)) {
    const spans = parts.map(part => highlightLine(part.body, before))
    if (spans.some(span => !span)) return text
    const clear = spans.every(span => span.same)
    parts.forEach(({ i, prefix, tail }, index) => {
      lines[i] = prefix + (clear ? spans[index].unmarked : spans[index].result) + tail
    })
    return lines.join('')
  }
  const remove = parts.every(part => part.inner !== null)
  for (const { i, prefix, body, tail, inner } of parts) {
    lines[i] = prefix + (remove ? inner : inner === null ? before + body + after : body) + tail
  }
  return lines.join('')
}

function highlightRange(editor, selection) {
  const { from, to, text } = selection
  const left = editor.getLine(from.line).slice(0, from.ch)
  const right = editor.getLine(to.line).slice(to.ch)
  const inside = value => value.split('==').length % 2 === 0
  // Expand either edge independently, but never include unselected prose.
  // Interior delimiters (including those on different lines) remain intact.
  if ((left.endsWith('=') && text.startsWith('=')) ||
      (text.endsWith('=') && right.startsWith('='))) return null
  const opening = inside(left) ? left.slice(left.lastIndexOf('==')) : ''
  const closing = inside(right) ? '==' : ''
  if (opening && (!isHighlight({ before: opening, after: '==' }) ||
      left.endsWith('\\' + opening))) return null
  if (closing && !right.startsWith('==')) return null
  return {
    from: { line: from.line, ch: from.ch - opening.length },
    to: { line: to.line, ch: to.ch + closing.length },
    text: opening + text + closing
  }
}

function apply(editor, selection, rule) {
  if (JSON.stringify(snapshot(editor)) !== JSON.stringify(selection)) return
  const range = isHighlight(rule) && editor.getLine ? highlightRange(editor, selection) : selection
  if (!range) return
  const result = formatSelection(range.text, rule)
  if (result === range.text) return
  editor.replaceRange(result, range.from, range.to)
  editor.focus()
}

module.exports = class SelectionMenu extends Plugin {
  async onload() {
    this.rules = []
    try {
      this.rules = loadRules(await this.loadData())
    } catch {
      new Notice(t('invalid'), 10000)
      return
    }
    this.closed = false
    this.options = new Options(this.app, this)
    this.addSettingTab(this.options)
    this.documents = new Map()
    this.bindDocument(document)
    const workspace = this.app.workspace
    // Hotkeys and plugins may edit via the Editor API without a DOM input event.
    this.registerEvent(workspace.on('editor-change', editor => {
      if (this.selectionOwner?.editor === editor) this.selectionOwner.dismiss()
    }))
    workspace.iterateAllLeaves(leaf => this.bindDocument(leaf.view.containerEl.ownerDocument))
    this.registerEvent(workspace.on('window-open', (_, win) => this.bindDocument(win.document)))
    this.registerEvent(workspace.on('window-close', (_, win) => this.documents.get(win.document)?.()))
  }

  bindDocument(doc) {
    if (!doc || this.documents.has(doc)) return
    let started
    let timer
    const down = event => {
      if (this.menuDoc === doc && this.menu.contains(event.target)) {
        event.preventDefault()
        return
      }
      this.selectionOwner?.dismiss()
      clearTimeout(timer)
      started = event.button === 0 && event.target.closest?.('.markdown-source-view .cm-content')
    }
    const up = event => {
      const start = started
      started = null
      if (!start || event.button !== 0) return
      const view = this.app.workspace.getActiveViewOfType(MarkdownView)
      if (!view || view.getMode() !== 'source' || !view.containerEl.contains(start)) return
      const { file, editor } = view
      const current = () => !this.closed && this.app.workspace.getActiveViewOfType(MarkdownView) === view &&
        view.file === file && view.editor === editor && view.getMode() === 'source'
      this.selectionOwner?.dismiss()
      this.selectionOwner = { editor, dismiss }
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (!current()) return dismiss()
        const selection = snapshot(view.editor)
        const rules = this.rules.filter(r => labelOf(r).trim() && (r.before || r.after))
        if (!selection || !rules.length) return dismiss()
        this.menu?.remove()
        this.menuDoc = doc
        // A native Menu installs a keyboard scope. Keep editor focus and its
        // original selection throughout the entire typing sequence instead.
        const menu = this.menu = doc.createElement('div')
        menu.className = 'menu smm-popup'
        for (const rule of rules) {
          const item = doc.createElement('div')
          item.className = 'menu-item'
          item.textContent = labelOf(rule)
          item.onclick = () => {
            if (this.menu !== menu) return
            dismiss()
            if (current()) apply(editor, selection, rule)
          }
          menu.appendChild(item)
        }
        doc.body.appendChild(menu)
        const { clientWidth, clientHeight } = doc.documentElement
        const top = event.clientY + 8
        menu.style.left = Math.max(0, Math.min(event.clientX, clientWidth - menu.offsetWidth)) + 'px'
        menu.style.top = Math.max(0, top + menu.offsetHeight <= clientHeight
          ? top : event.clientY - menu.offsetHeight - 8) + 'px'
      }, 0)
    }
    // Close before the editor handles the first keystroke. Never consume or
    // replay it: replacement, composition and undo belong to the editor.
    const dismiss = () => {
      clearTimeout(timer)
      started = null
      if (this.selectionOwner?.dismiss === dismiss) this.selectionOwner = null
      if (this.menuDoc !== doc) return
      const menu = this.menu
      this.menu = null
      this.menuDoc = null
      menu?.remove()
    }
    const keydown = event => {
      if (event.key?.length === 1 && (event.ctrlKey || event.metaKey || event.altKey)) return
      if (!['Shift', 'Control', 'Meta', 'Alt', 'CapsLock'].includes(event.key)) dismiss()
    }
    const target = doc.defaultView ?? doc
    const blur = () => dismiss()
    target.addEventListener('blur', blur)
    const inputs = ['compositionstart', 'beforeinput', 'input', 'paste', 'cut']
    target.addEventListener('keydown', keydown, true)
    for (const type of inputs) doc.addEventListener(type, dismiss, true)
    doc.addEventListener('mousedown', down, true)
    doc.addEventListener('mouseup', up, true)
    this.documents.set(doc, () => {
      clearTimeout(timer)
      doc.removeEventListener('mousedown', down, true)
      doc.removeEventListener('mouseup', up, true)
      this.documents.delete(doc)
      target.removeEventListener('blur', blur)
      target.removeEventListener('keydown', keydown, true)
      for (const type of inputs) doc.removeEventListener(type, dismiss, true)
      dismiss()
    })
  }

  scheduleSave() {
    this.dirty = true
    clearTimeout(this.saveTimer)
    this.saveTimer = setTimeout(() => this.flush(), 250)
  }

  flush() {
    clearTimeout(this.saveTimer)
    if (!this.dirty) return this.writing
    this.dirty = false
    const data = { rules: this.rules.map(rule => ({ ...rule })) }
    const write = async () => {
      try {
        await this.saveData(data)
      } catch {
        this.dirty = true
        new Notice(t('failed'))
      }
    }
    this.writing = (this.writing ?? Promise.resolve()).then(write)
    return this.writing
  }

  onunload() {
    this.flush()
    clearTimeout(this.options?.undoTimer)
    this.closed = true
    for (const release of this.documents?.values() ?? []) release()
    this.menu?.remove()
  }
}

// Show inline formatting without executing embeds, HTML attributes or plugin code.
const inlineMarks = [
  ['==', '==', 'mark'], ['**', '**', 'strong'], ['__', '__', 'strong'],
  ['~~', '~~', 'del'], ['*', '*', 'em'], ['_', '_', 'em'], ['`', '`', 'code'],
  ...['small', 'mark', 'strong', 'b', 'i', 'em', 'u', 'del', 's', 'sup', 'sub', 'kbd', 'code']
    .map(tag => ['<' + tag + '>', '</' + tag + '>', tag])
]

const highlightColors = new Map([
  ['🔴', 'red'], ['🟠', 'orange'], ['🟡', 'yellow'],
  ['🟢', 'green'], ['🔵', 'blue'], ['🟣', 'purple']
])

function highlightNode(parent, color, editing) {
  if (!editing) {
    const mark = parent.createEl('mark')
    if (color) mark.setAttribute('data-highlight', color)
    return mark
  }

  const cls = color ? 'cm-highlight cm-highlight-' + color : 'cm-highlight'
  const formatting = cls + ' cm-formatting cm-formatting-highlight'
  parent.createEl('span', { cls: formatting + ' cm-formatting-highlight-start', text: '==' })
  if (color) {
    const widget = parent.createEl('span', { cls: 'cm-highlight-color-widget' })
    widget.setAttribute('data-highlight', color)
    const swatch = widget.createEl('span', { cls: 'highlight-swatch' })
    swatch.setAttribute('data-highlight', color)
  }
  const body = parent.createEl('span', { cls })
  parent.createEl('span', { cls: formatting + ' cm-formatting-highlight-end', text: '==' })
  return body
}

function renderInline(container, source, editing) {
  container.empty()
  let node = container
  let text = source
  for (let depth = 0; depth < 12; depth++) {
    const pair = inlineMarks.find(([open, close]) =>
      text.startsWith(open) && text.endsWith(close) && text.length > open.length + close.length)
    if (!pair) break
    const [open, close, tag] = pair
    if (open === '==') {
      text = text.slice(2, -2)
      const color = requireApiVersion?.('1.14.0') === false ? null : highlightColors.get(text.slice(0, 2))
      if (color) text = text.slice(2).replace(/^\uFE0F/, '')
      node = highlightNode(node, color, editing)
      continue
    }
    if (editing) node.createEl('span', { cls: 'smm-delimiter', text: open })
    const inner = node.createEl(tag)
    if (editing) node.createEl('span', { cls: 'smm-delimiter', text: close })
    node = inner
    text = text.slice(open.length, -close.length)
    if (tag === 'code') break
  }
  node.setText(text)
}

// Restrict host rendering to known wrappers around the fixed sample.
// Unknown text, embeds and HTML attributes stay in the inert fallback.
function canRenderSample(source) {
  let text = source
  for (let depth = 0; depth < 12; depth++) {
    if (text === t('sample')) return true
    const pair = inlineMarks.find(([a, b]) => text.startsWith(a) && text.endsWith(b) && text.length > a.length + b.length)
    if (!pair) return false
    text = text.slice(pair[0].length, -pair[1].length)
    if (pair[0] === '==' && highlightColors.has(text.slice(0, 2))) text = text.slice(2).replace(/^\uFE0F/, '')
  }
  return false
}

async function renderReading(plugin, reading, text) {
  const target = reading.ownerDocument.createElement('div')
  const owner = new Component()
  plugin.addChild(owner)
  try {
    await MarkdownRenderer.render(plugin.app, text, target, '', owner)
    if (plugin.closed || !reading.isConnected || reading.previewText !== text) return
    const content = target.childElementCount === 1 && target.firstElementChild.tagName === 'P'
      ? target.firstElementChild : target
    if (content.textContent.trim()) reading.replaceChildren(...content.childNodes)
  } catch {
    // The inline fallback is already visible.
  } finally {
    if (!plugin.closed) plugin.removeChild(owner)
  }
}

function createExamples(editor, plugin) {
  editor.createEl('h4', { text: t('output') })
  const group = editor.createDiv('smm-examples')
  const mode = key => {
    const row = group.createDiv('smm-mode')
    row.createEl('span', { cls: 'smm-mode-label', text: t(key) })
    if (key === 'source') return row.createEl('code', { cls: 'smm-result' })
    if (key === 'reading') return row.createDiv('smm-result markdown-rendered')
    const view = row.createDiv('smm-result markdown-source-view mod-cm6 is-live-preview')
    return view.createDiv('cm-s-obsidian').createDiv('cm-content').createDiv('cm-line')
  }
  const source = mode('source')
  const editing = mode('editing')
  const reading = mode('reading')
  return text => {
    if (reading.previewText === text) return
    reading.previewText = text
    source.setText(text)
    renderInline(editing, text, true)
    renderInline(reading, text, false)
    if (plugin && MarkdownRenderer?.render && reading.ownerDocument && canRenderSample(text)) {
      void renderReading(plugin, reading, text)
    }
  }
}

class Options extends PluginSettingTab {
  constructor(app, plugin) { super(app, plugin); this.plugin = plugin }
  hide() {
    this.plugin.flush()
    clearTimeout(this.undoTimer)
    this.deleted = null
  }

  display() {
    const el = this.containerEl
    el.empty()
    const rules = this.plugin.rules
    const save = () => this.plugin.scheduleSave()
    el.addClass('smm-settings')
    const grid = el.createDiv('smm-grid')
    const left = grid.createDiv()
    const editor = grid.createDiv('smm-editor')
    left.createEl('h3', { text: t('preview') })
    const list = left.createDiv('smm-list')
    const actions = left.createDiv('smm-actions')
    const button = (parent, text, click, disabled = false) => {
      const b = parent.createEl('button', { text, attr: { type: 'button' } })
      b.disabled = disabled
      b.onclick = click
      return b
    }
    const i = this.index = Math.max(0, Math.min(this.index || 0, rules.length - 1))
    const rule = rules[i]
    const select = index => {
      this.index = index
      this.display()
    }
    const update = index => { save(); this.plugin.flush(); select(index) }
    const move = offset => {
      rules.splice(i, 1)
      rules.splice(i + offset, 0, rule)
      update(i + offset)
    }
    const rows = rules.map((r, j) => {
      const row = button(list, '', () => select(j))
      row.setAttribute('aria-pressed', String(j === i))
      return row
    })
    const moveButton = (direction, offset, disabled) => {
      const b = button(actions, '', () => move(offset), disabled)
      b.title = t(direction)
      b.setAttribute('aria-label', b.title)
      b.addClass('smm-move')
      setIcon(b, 'arrow-' + direction)
    }
    moveButton('up', -1, !i)
    moveButton('down', 1, i >= rules.length - 1)
    button(actions, t('add'), () => {
      rules.push({ name: '', before: '', after: '' })
      update(rules.length - 1)
    }).addClass('mod-cta')
    if (this.deleted) {
      const { index, previous } = this.deleted
      this.undoButton = button(left, t('undo'), () => {
        clearTimeout(this.undoTimer)
        this.deleted = null
        const target = Math.min(index, rules.length)
        rules.splice(target, 0, previous)
        update(target)
      })
      this.undoButton.addClass('smm-undo')
    }
    if (!rule) {
      list.setText(t('empty'))
      editor.createEl('p', { text: t('hint') })
      return
    }
    editor.createEl('h3', { text: t('settings') })
    const refresh = () => {
      rules.forEach((r, j) => {
        const hidden = !labelOf(r).trim() || !(r.before || r.after)
        rows[j].setText((labelOf(r).trim() || t('unnamed')) + (hidden ? t('hidden') : ''))
      })
      updateExamples(rule.before + t('sample') + rule.after)
    }
    for (const [key, label] of Object.entries({ name: t('label'), before: t('prefix'), after: t('suffix') })) {
      new Setting(editor).setClass('smm-field').setName(label).addText(input => input.setValue(key === 'name' ? labelOf(rule) : rule[key]).onChange(value => {
        if (key === 'name') delete rule.defaultKey
        rule[key] = value
        refresh()
        return save()
      }))
    }
    const updateExamples = createExamples(editor, this.plugin)
    const footer = editor.createDiv('smm-delete')
    button(footer, t('remove'), () => {
      clearTimeout(this.undoTimer)
      this.deleted = { index: i, previous: rule }
      this.undoTimer = setTimeout(() => {
        this.deleted = null
        this.undoButton?.remove()
      }, 8000)
      rules.splice(i, 1)
      update(i)
    }).addClass('mod-warning')
    refresh()
  }
}
