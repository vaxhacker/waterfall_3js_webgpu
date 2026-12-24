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
    // Folders keep most rows out of sight. A search brings one back.
    const search = menu.getByRole('combobox')
    const row = async (id, state) => {
      await search.fill(id)
      await menu.locator(`[data-app="${id}"]`).waitFor()
      return menu.locator(`[data-app="${id}"]${state}`).count()
    }
    const lit = id => row(id, '[data-on]')
    // Ambience holds the only sound that plays. It says so while it is folded.
    const sounding = menu.locator('.folder:has(.lit)')
    assert.deepEqual(await sounding.evaluateAll(all => all.map(el => el.getAttribute('aria-label'))), ['Ambience'])
    assert.equal(await row('resort', '[data-on]:not([data-shown])'), 1)
    assert.equal(await row('steel', '[data-shown]:not([data-on])'), 1)
    assert.equal(await lit('chant'), 0)
    assert.equal(await lit('field'), 1)
    assert.equal(await lit('apollo'), 0)
    assert.equal(await lit('mixer'), 1, 'The mixer is on while sound plays')
    await menu.evaluate(el => { el.kept = el.audio; el.audio = undefined })
    assert.equal(await lit('mixer'), 0, 'and off while it does not')
    await menu.evaluate(el => { el.audio = el.kept })
    // Lane 0 listens to Input. Lane 4 is the scene's Crest signal, for Sens0R.
    assert.equal(await lit('input'), 0)
    const route = lane => menu.evaluate((el, lane) => {
      const { settings } = el
      el.settings = { ...settings, routes: { ...settings.routes, flow: 16 }, chainLanes: { ...settings.chainLanes, flow: lane } }
    }, lane)
    await route(4)
    assert.equal(await lit('input'), 0, 'A scene signal is not a sidechain')
    await route(0)
    assert.equal(await lit('input'), 1)
    await menu.evaluate(el => { el.settings = { ...el.settings, audioApollo: 18, audioField: 0 } })
    assert.equal(await lit('field'), 0)
    assert.equal(await lit('apollo'), 1)
    await search.fill('falls')
    await page.waitForFunction(() => document.querySelector('#meter-menu').shadowRoot.querySelector('app-finder').shadowRoot
      .querySelector('[data-meter="Falls"]')?.style.getPropertyValue('--r'))
    const levels = await menu.locator('[data-meter="Falls"]').evaluate(el =>
      ['--l', '--r'].map(key => parseFloat(el.style.getPropertyValue(key))))
    assert.ok(levels[0] > levels[1] && levels[1] > 0)
    await menu.evaluate(el => { el.settings = { ...el.settings, resortEnabled: false } })
    assert.equal(await lit('resort'), 0)
    await search.press('Escape')
    await search.press('Escape')
    const stopped = await reads()
    await page.waitForTimeout(240)
    assert.equal(await reads(), stopped)
    await page.emulateMedia({ reducedMotion:'reduce' })
    await button.click()
    await page.waitForTimeout(240)
    assert.equal(await reads(), stopped)
    console.log('Menu source level, mute, effect state, dismissal and reduced motion passed', levels)
  } finally {
    await menu.evaluateAll(nodes => Promise.all(nodes.map(el => { el.remove(); return el.ctx.close() })))
    await page.emulateMedia({ reducedMotion: previous ? 'reduce' : 'no-preference' })
  }
}
