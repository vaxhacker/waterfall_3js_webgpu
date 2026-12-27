import assert from 'node:assert/strict'

export async function checkDitto(page) {
  const notes = await page.evaluate(async () => {
    const host = document.createElement('div')
    host.style.cssText = 'position:fixed;left:2px;top:2px;width:286px'
    document.body.append(host)
    const open = (scene, preview = false) => {
      const element = document.createElement('ditto-editor')
      element.scene = scene
      element.preview = preview
      host.append(element)
      return element
    }
    const name = 'DITT0 "Rain" & ∞ · test'
    const key = 'waterfallsim.ditto.v1.' + encodeURIComponent(name)
    const original = localStorage.getItem(key)
    const store = Storage.prototype.setItem
    const input = (editor) => editor.shadowRoot.querySelector('textarea')
    const write = async (editor, text) => {
      const area = input(editor)
      area.value = text
      area.dispatchEvent(new InputEvent('input'))
      await editor.updateComplete
    }
    try {
      const editor = open(name)
      const preview = open(name, true)
      await Promise.all([editor.updateComplete, preview.updateComplete])
      const text = 'Tape + 雨\n<b>& waterfall ♪</b>'
      await write(editor, text)
      await preview.updateComplete
      const synced = input(preview).value === text && input(preview).readOnly
      const fits = editor.scrollWidth <= editor.clientWidth + 1
      await write(preview, 'preview editing is inert')
      const stored = localStorage.getItem(key) === text
      editor.scene = ''
      await editor.updateComplete
      const cleared = input(editor).readOnly && input(editor).value === ''
      editor.scene = name
      await editor.updateComplete
      const restored = input(editor).value === text
      editor.remove()
      const reopened = open(name)
      await reopened.updateComplete
      const persisted = input(reopened).value === text
      await write(reopened, '')
      const blank = input(preview).value === ''
      Storage.prototype.setItem = function (k, value) {
        if (k === key) throw new DOMException('Test quota', 'QuotaExceededError')
        return store.call(this, k, value)
      }
      await write(reopened, 'temporary')
      const quota = reopened.shadowRoot.querySelector('.disk').textContent === 'Session only'
      Storage.prototype.setItem = store
      await write(reopened, '')
      localStorage.setItem(key, 'second tab')
      await write(reopened, 'first tab')
      const conflict = localStorage.getItem(key) === 'second tab' && input(reopened).value === 'first tab'
        && reopened.shadowRoot.querySelector('.conflict pre')?.textContent === 'second tab'
      reopened.shadowRoot.querySelector('.conflict button')?.click()
      await reopened.updateComplete
      const resolved = localStorage.getItem(key) === 'first tab' && !reopened.shadowRoot.querySelector('.conflict')
      return { synced, fits, stored, cleared, restored, persisted, blank, quota, conflict, resolved }
    } finally {
      Storage.prototype.setItem = store
      host.remove()
      if (original === null) localStorage.removeItem(key)
      else localStorage.setItem(key, original)
    }
  })
  for (const [feature, ok] of Object.entries(notes)) assert.ok(ok, `DITT0 · ${feature}`)
  console.log('DITT0 · single-document editing, preview, private storage, quota and 286 px width passed')
}
