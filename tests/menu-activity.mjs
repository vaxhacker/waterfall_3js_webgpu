import assert from 'node:assert/strict'

// Check enabled, open and measured states independently. A silent test
// destination provides opposite-polarity channels without audible output.
export async function checkMenuActivity(page) {
  const previous = await page.evaluate(() => matchMedia('(prefers-reduced-motion:reduce)').matches)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const menu = page.locator('#meter-menu')
  try {
    await page.evaluate(async () => {
      const { defaults } = window.model
      const el = document.createElement('instrument-menu')
      el.id = 'meter-menu'
      el.style.cssText = 'position:fixed;top:5px;right:12px;z-index:2500'
      el.settings = { ...defaults, resortEnabled: true, audioRoar: 40, audioMixFallsDry: 0,
        audioSteel: 0, audioChant: 70, audioMixChantMute: 1 }
      el.open = new Set(['steel'])
      el.order = 'Groups'
      const ctx = new AudioContext()
      const tone = ctx.createOscillator()
      const tap = ctx.createChannelMerger(2)
      for (const ear of [0, 1]) {
        const gain = ctx.createGain()
        gain.gain.value = ear ? -.125 : .5
        tone.connect(gain).connect(tap, 0, ear)
      }
      const muted = ctx.createGain()
      muted.gain.value = 0
      tap.connect(muted).connect(ctx.destination)
      tone.start()
      el.ctx = ctx
      el.reads = 0
      el.audio = { state:'running', scopeTap(id) {
        el.reads++
        return id === 'Falls' ? tap : undefined
      } }
      document.body.append(el)
      await ctx.resume()
    })
    const button = menu.getByRole('button', { name: 'Apps', exact: true })
    const reads = () => menu.evaluate(el => el.reads)
    assert.equal(await reads(), 0)
    await button.click()
    assert.equal(await menu.locator('[data-app="resort"][data-on]:not([data-shown])').count(), 1)
    assert.equal(await menu.locator('[data-app="steel"][data-shown]:not([data-on])').count(), 1)
    assert.equal(await menu.locator('[data-app="chant"][data-on]').count(), 0)
    assert.equal(await menu.locator('[data-app="field"][data-on]').count(), 1)
    assert.equal(await menu.locator('[data-app="apollo"][data-on]').count(), 0)
    const lit = id => menu.locator(`[data-app="${id}"][data-on]`).count()
    assert.equal(await lit('mixer'), 1, 'The mixer is on while sound plays')
    await menu.evaluate(el => { el.kept = el.audio; el.audio = undefined })
    assert.equal(await lit('mixer'), 0, 'and off while it does not')
    await menu.evaluate(el => { el.audio = el.kept })
    // An audio mapping can wait in Sens0R with no physical input connected.
    assert.equal(await lit('input'), 0)
    const route = lane => menu.evaluate((el, lane) => {
      const { settings } = el
      el.settings = { ...settings, routes: { ...settings.routes, flow: 16 }, chainLanes: { ...settings.chainLanes, flow: lane } }
    }, lane)
    await route(4)
    assert.equal(await lit('input'), 0)
    await route(0)
    assert.equal(await lit('input'), 0)
    await menu.evaluate(el => { el.inputSource = 'File' })
    assert.equal(await lit('input'), 1)
    await menu.evaluate(el => { el.inputSource = 'Water' })
    assert.equal(await lit('input'), 0)
    await menu.evaluate(el => { el.inputSource = undefined })
    await menu.evaluate(el => { el.settings = { ...el.settings, audioApollo: 18, audioField: 0 } })
    assert.equal(await menu.locator('[data-app="field"][data-on]').count(), 0)
    assert.equal(await menu.locator('[data-app="apollo"][data-on]').count(), 1)
    await page.waitForFunction(() => document.querySelector('#meter-menu').shadowRoot
      .querySelector('[data-meter="Falls"]').style.getPropertyValue('--r'))
    const levels = await menu.locator('[data-meter="Falls"]').evaluate(el =>
      ['--l', '--r'].map(key => parseFloat(el.style.getPropertyValue(key))))
    assert.ok(levels[0] > levels[1] && levels[1] > 0)
    await menu.evaluate(el => { el.settings = { ...el.settings, resortEnabled: false } })
    assert.equal(await menu.locator('[data-app="resort"][data-on]').count(), 0)
    // Keep matching entries in place. Filtered and closed entries should
    // come back with current window and effect indicators.
    const search = menu.getByRole('combobox')
    // Moving onto the star still highlights its row, without waiting on a preview.
    const first = menu.locator('.entry').first()
    const background = () => first.getByRole('option').evaluate(row => getComputedStyle(row).backgroundColor)
    await search.hover()
    const plain = await background()
    await first.getByRole('button').hover()
    assert.notEqual(await background(), plain)
    assert.deepEqual(await first.evaluate(entry =>
      [entry, entry.querySelector('[role=option]'), entry.querySelector('.favorite')]
        .map(node => getComputedStyle(node).transitionDuration)), ['0s', '0s', '0s'])
    await search.hover()
    assert.equal(await background(), plain)
    const navigation = await search.evaluate(async input => {
      const root = input.getRootNode()
      const el = root.host
      const open = el.open
      const checked = []
      el.preview = id => id
      el.open = new class extends Set {
        has(id) {
          checked.push(id)
          return super.has(id)
        }
      }(open)
      await el.updateComplete
      checked.length = 0
      try {
        for (let step = 0; step < 2; step++) {
          input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
          await el.updateComplete
        }
        // Two deliberate steps before paint should show only the final preview.
        await new Promise(requestAnimationFrame)
        await el.updateComplete
        const rows = [...root.querySelectorAll('[data-app]')]
        return {
          current: input.getAttribute('aria-activedescendant') === rows[1].id,
          preview: root.querySelector('app-preview')?.app === rows[1].dataset.app,
          selected: rows.flatMap((row, i) => row.ariaSelected === 'true' ? [i] : []),
          tabbable: rows.flatMap((row, i) => row.nextElementSibling.tabIndex === 0 ? [i] : []),
          onlyMoved: checked.every(id => rows.slice(0, 2).some(row => row.dataset.app === id)),
        }
      } finally {
        el.preview = undefined
        el.open = open
      }
    })
    assert.deepEqual(navigation, { current: true, preview: true, selected: [1], tabbable: [1], onlyMoved: true })
    await menu.evaluate(el => {
      el.resortRow = el.shadowRoot.querySelector('[data-app="resort"]')
      el.agateRow = el.shadowRoot.querySelector('[data-app="agate"]')
    })
    await search.fill('a')
    assert.equal(await menu.evaluate(el => el.agateRow === el.shadowRoot.querySelector('[data-app="agate"]')), true)
    await search.fill('agate')
    assert.equal(await menu.evaluate(el => el.resortRow.isConnected), false)
    await menu.evaluate(el => { el.open = new Set(['resort']) })
    await search.press('Escape')
    assert.equal(await menu.evaluate(el => el.resortRow === el.shadowRoot.querySelector('[data-app="resort"][data-shown]')), true)
    await search.press('Escape')
    assert.equal(await menu.evaluate(el => el.resortRow.isConnected), false)
    await menu.evaluate(el => {
      el.open = new Set()
      el.settings = { ...el.settings, resortEnabled: true }
    })
    const stopped = await reads()
    await page.waitForTimeout(240)
    assert.equal(await reads(), stopped)
    await page.emulateMedia({ reducedMotion:'reduce' })
    await button.click()
    assert.equal(await menu.evaluate(el =>
      el.resortRow === el.shadowRoot.querySelector('[data-app="resort"][data-on]:not([data-shown])')), true)
    await page.waitForTimeout(240)
    assert.equal(await reads(), stopped)
    console.log('Menu source level, mute, effect state, dismissal and reduced motion passed', levels)
  } finally {
    await menu.evaluateAll(nodes => Promise.all(nodes.map(el => { el.remove(); return el.ctx.close() })))
    await page.emulateMedia({ reducedMotion: previous ? 'reduce' : 'no-preference' })
  }
}
