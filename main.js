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
    const refresh = () => { save(); this.display() }
    el.createEl('p', { text: '选中文字松开左键即可标注。名称为空或前后缀都为空时隐藏该项。' })
    rules.forEach((rule, i) => {
      new Setting(el).setName('标注 ' + (i + 1))
        .addButton(b => b.setButtonText('上移').setDisabled(!i).onClick(() => {
          rules.splice(i - 1, 0, ...rules.splice(i, 1))
          refresh()
        }))
        .addButton(b => b.setButtonText('删除').onClick(() => { rules.splice(i, 1); refresh() }))
      for (const [key, label] of Object.entries({ name: '菜单名称', before: '前缀', after: '后缀' })) {
        new Setting(el).setName(label).addText(t => t.setValue(rule[key]).onChange(value => {
          rule[key] = value
          return save()
        }))
      }
    })
    new Setting(el).addButton(b => b.setButtonText('添加标注').setCta().onClick(() => {
      rules.push({ name: '', before: '', after: '' })
      refresh()
    }))
  }
}

