const { Plugin, MarkdownView, Menu, PluginSettingTab, Setting } = require('obsidian')

const defaults = () => [
  { name: '小字', before: '<small>', after: '</small>' },
  { name: '🟢 高亮', before: '==🟢', after: '==' }
]

function snapshot(editor) {
  if (editor.listSelections().length !== 1) return
  const text = editor.getSelection()
  if (!text.trim()) return
  return { text, from: editor.getCursor('from'), to: editor.getCursor('to') }
}

function apply(editor, selection, rule) {
  if (JSON.stringify(snapshot(editor)) !== JSON.stringify(selection)) return
  editor.replaceRange(rule.before + selection.text + rule.after, selection.from, selection.to)
  editor.focus()
}

module.exports = class SelectionMenu extends Plugin {
  async onload() {
    this.rules = (await this.loadData())?.rules ?? defaults()
    this.addSettingTab(new Options(this.app, this))
    this.registerDomEvent(document, 'mousedown', event => {
      this.started = event.button === 0 && event.target.closest?.('.markdown-source-view .cm-content')
    }, true)
    this.registerDomEvent(document, 'mouseup', event => {
      const start = this.started
      this.started = null
      if (!start || event.button !== 0) return
      const view = this.app.workspace.getActiveViewOfType(MarkdownView)
      if (!view || view.getMode() !== 'source' || !view.containerEl.contains(start)) return
      clearTimeout(this.timer)
      this.timer = setTimeout(() => {
        if (this.app.workspace.getActiveViewOfType(MarkdownView) !== view) return
        const selection = snapshot(view.editor)
        const rules = this.rules.filter(r => r.name.trim() && (r.before || r.after))
        if (!selection || !rules.length) return
        this.menu?.hide()
        const menu = this.menu = new Menu()
        for (const rule of rules) {
          menu.addItem(item => item.setTitle(rule.name).onClick(() => {
            if (this.app.workspace.getActiveViewOfType(MarkdownView) === view)
              apply(view.editor, selection, rule)
          }))
        }
        menu.showAtPosition({ x: event.clientX, y: event.clientY + 8 })
      }, 0)
    }, true)
  }

  onunload() {
    clearTimeout(this.timer)
    this.menu?.hide()
  }
}

class Options extends PluginSettingTab {
  constructor(app, plugin) { super(app, plugin); this.plugin = plugin }
  display() {
    const el = this.containerEl
    el.empty()
    const rules = this.plugin.rules
    const save = () => this.plugin.saveData({ rules })
    el.addClass('smm-settings')
    const grid = el.createDiv('smm-grid')
    const left = grid.createDiv()
    const editor = grid.createDiv('smm-editor')
    left.createEl('h3', { text: '菜单预览' })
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
    const update = index => { save(); select(index) }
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
    button(actions, '上移', () => move(-1), !i)
    button(actions, '下移', () => move(1), i >= rules.length - 1)
    button(actions, '添加标注', () => {
      rules.push({ name: '', before: '', after: '' })
      update(rules.length - 1)
    }).addClass('mod-cta')
    if (!rule) {
      list.setText('暂无标注')
      editor.createEl('p', { text: '点击「添加标注」创建第一项。' })
      return
    }
    editor.createEl('h3', { text: '标注设置' })
    const refresh = () => {
      rules.forEach((r, j) => {
        const hidden = !r.name.trim() || !(r.before || r.after)
        rows[j].setText((r.name.trim() || '未命名') + (hidden ? ' · 已隐藏' : ''))
      })
      example.setText(rule.before + '选中的文字' + rule.after)
    }
    for (const [key, label] of Object.entries({ name: '菜单名称', before: '前缀', after: '后缀' })) {
      new Setting(editor).setName(label).addText(t => t.setValue(rule[key]).onChange(value => {
        rule[key] = value
        refresh()
        return save()
      }))
    }
    editor.createDiv({ cls: 'setting-item-description', text: '写入笔记的内容' })
    const example = editor.createEl('code', { cls: 'smm-example' })
    new Setting(editor).setDesc('名称为空或前后缀都为空时，该项不会出现在划词菜单中。')
      .addButton(b => b.setButtonText('删除标注').setWarning().onClick(() => {
        rules.splice(i, 1)
        update(i)
      }))
    refresh()
  }
}
