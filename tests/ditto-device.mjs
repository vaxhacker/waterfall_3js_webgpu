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
    const draftKey = 'waterfallsim.ditto.conflict.v1.' + encodeURIComponent(name)
    const priorDraft = sessionStorage.getItem(draftKey)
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
      sessionStorage.removeItem(draftKey)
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
      reopened.remove()
      let recovery = open(name)
      await recovery.updateComplete
      const recovered = input(recovery).value === 'first tab' && sessionStorage.getItem(draftKey) === 'first tab'
        && recovery.shadowRoot.querySelector('.conflict pre')?.textContent === 'second tab'
      const choose = () => recovery.shadowRoot.querySelector('.conflict button')?.click()
      localStorage.setItem(key, 'yet another change')
      choose()
      await recovery.updateComplete
      const checked = localStorage.getItem(key) === 'yet another change'
        && recovery.shadowRoot.querySelector('.conflict pre')?.textContent === 'yet another change'
      Storage.prototype.setItem = function (k, value) {
        if (this === localStorage && k === key) throw new DOMException('Conflict quota', 'QuotaExceededError')
        return store.call(this, k, value)
      }
      choose()
      await recovery.updateComplete
      const retry = localStorage.getItem(key) === 'yet another change'
        && sessionStorage.getItem(draftKey) === 'first tab'
        && recovery.shadowRoot.querySelector('.disk').textContent === 'Save failed'
      recovery.remove()
      recovery = open(name)
      await recovery.updateComplete
      const afterQuota = input(recovery).value === 'first tab'
        && recovery.shadowRoot.querySelector('.conflict pre')?.textContent === 'yet another change'
        && localStorage.getItem(key) === 'yet another change'
      Storage.prototype.setItem = store
      choose()
      await recovery.updateComplete
      const resolved = localStorage.getItem(key) === 'first tab' && !recovery.shadowRoot.querySelector('.conflict')
        && sessionStorage.getItem(draftKey) === null
      input(recovery).focus()
      localStorage.setItem(key, 'remote revision')
      window.dispatchEvent(new StorageEvent('storage', { key, newValue: 'remote revision' }))
      await Promise.all([recovery.updateComplete, preview.updateComplete])
      const focused = input(recovery).value === 'first tab' && input(preview).value === 'remote revision'
      recovery.shadowRoot.querySelector('.conflict button:last-of-type')?.click()
      await recovery.updateComplete
      const discarded = input(recovery).value === 'remote revision' && sessionStorage.getItem(draftKey) === null
      return { synced, fits, stored, cleared, restored, persisted, blank, quota, conflict, recovered, checked, retry, afterQuota, resolved, focused, discarded }
    } finally {
      Storage.prototype.setItem = store
      host.remove()
      if (priorDraft === null) sessionStorage.removeItem(draftKey)
      else sessionStorage.setItem(draftKey, priorDraft)
      if (original === null) localStorage.removeItem(key)
      else localStorage.setItem(key, original)
    }
  })
  for (const [feature, ok] of Object.entries(notes)) assert.ok(ok, `DITT0 · ${feature}`)
  console.log('DITT0 · single-document editing, preview, private storage, quota and 286 px width passed')
}

// Storage events come from the browser. The saved note is shared but the
// unresolved draft must survive a reload in its own tab alone.
export async function checkDittoTabs(browser, bundle) {
  const context = await browser.newContext()
  const url = 'https://cascade.test/', scene = 'DITT0 · two writers'
  const errors = []
  try {
    await context.route(url, route => route.fulfill({ contentType: 'text/html', body: '<main></main>' }))
    const mount = async (page, preview = false) => {
      await page.addScriptTag({ content: bundle })
      await page.evaluate(async ({ scene, preview }) => {
        await window.model.loadStudios()
        const editor = Object.assign(document.createElement('ditto-editor'), { scene, preview })
        document.body.append(editor)
        await editor.updateComplete
      }, { scene, preview })
    }
    const open = async preview => {
      const page = await context.newPage()
      page.on('pageerror', error => errors.push(error.message))
      await page.goto(url)
      await mount(page, preview)
      return page
    }
    const a = await open(false), b = await open(false), observer = await open(true)
    const area = page => page.locator('ditto-editor textarea')
    // The observing tab can receive a storage event without a new animation frame.
    const ready = (page, text) => page.waitForFunction(expected =>
      document.querySelector('ditto-editor').shadowRoot.querySelector('textarea').value === expected, text, { polling: 50 })
    const conflict = async (page, own, saved) => {
      await page.bringToFront()
      await page.locator('.conflict').waitFor()
      assert.equal(await area(page).inputValue(), own)
      assert.equal(await page.locator('.conflict pre').textContent(), saved)
    }
    assert.equal(await area(observer).evaluate(field => field.readOnly), true)
    await a.bringToFront()
    await area(a).fill('first')
    await ready(b, 'first')
    await b.bringToFront()
    await area(b).fill('second')
    await ready(observer, 'second')
    await conflict(a, 'first', 'second')
    await area(a).fill('unresolved first')
    await a.locator('ditto-editor').evaluate(async editor => {
      const scene = editor.scene
      editor.scene = 'another note'
      await editor.updateComplete
      editor.scene = scene
      await editor.updateComplete
    })
    await conflict(a, 'unresolved first', 'second')
    await a.reload()
    await mount(a)
    await conflict(a, 'unresolved first', 'second')
    assert.equal(await area(observer).inputValue(), 'second')
    await a.getByRole('button', { name: 'Save my draft' }).click()
    await ready(observer, 'unresolved first')
    await conflict(b, 'second', 'unresolved first')
    await b.getByRole('button', { name: 'Use saved text' }).click()
    await ready(b, 'unresolved first')
    for (const page of [a, b, observer]) {
      assert.equal(await page.locator('.conflict').count(), 0)
      assert.equal(await page.evaluate(scene =>
        sessionStorage.getItem('waterfallsim.ditto.conflict.v1.' + encodeURIComponent(scene)), scene), null)
    }
    assert.deepEqual(errors, [])
  } finally { await context.close() }
}
