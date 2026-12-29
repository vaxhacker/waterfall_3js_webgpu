import assert from 'node:assert/strict'

/** Reuse one open World folder across scene changes. A room, a pool and
 * the river each have their own power switch and send one ordinary edit. */
export async function checkWaterway(page) {
  const original = page.viewportSize()
  await page.setViewportSize({ width: 900, height: 820 })
  const host = page.locator('#world-test')
  const site = host.locator('landscape-controls')
  const power = name => site.getByRole('switch', { name, exact: true })
  const room = power('Liminal Spaces'), pool = power('Riveria pool'), river = power('Upstream river')
  const select = name => site.getByRole('combobox', { name, exact: true })
  const states = async (indoor, lined, label) => {
    assert.equal(await room.getAttribute('aria-checked'), String(indoor))
    assert.equal(await pool.getAttribute('aria-checked'), String(lined))
    assert.equal(await site.locator('.readout b').innerText(), label)
    for (const key of [room, pool, river]) assert.ok(await key.isVisible())
  }
  const load = name => host.evaluate((el, name) => {
    const { show, preset, presets } = window.model
    show(el, preset(presets.findIndex(s => s.name === name)))
  }, name)
  const edits = () => host.evaluate(el => el.edits)
  const saved = await page.evaluate(() => {
    const keys = ['cascade.waterways.v1', 'cascade.explorer.v1', 'waterfallsim.app-presets.v1.waterway']
    const stored = keys.map(key => [key, localStorage.getItem(key)])
    localStorage.removeItem(keys[1])
    localStorage.setItem(keys[0], JSON.stringify([
      { name: 'Old gate', route: { source: 'Hidden', entry: 'Steel floodgate', destination: 'Gorge' } },
      { name: 'Incomplete', route: {} },
    ]))
    localStorage.setItem(keys[2], JSON.stringify([
      { name: 'Old canal', data: { patch: { waterwaySource: 'Aqueduct', waterwayEntry: 'Roman arch' } } },
    ]))
    return stored
  })
  try {
    await page.evaluate(async () => {
      const { preset, presets, explore, readFolder, updateWindowStyle, palette } = window.model
      const el = explore(preset(presets.findIndex(s => s.name === 'After Closing')))
      el.id = 'world-test'
      el.style.cssText = 'position:fixed;left:0;top:0;display:block;width:600px;height:760px;z-index:520'
      updateWindowStyle(el.style, { ...el.settings, ...palette('Lagoon'), theme: 'Lagoon' })
      document.body.append(el)
      await readFolder(el, 'World')
    })
    await states(true, false, 'Liminal Spaces')
    await load('Golden Hour')
    await states(false, false, 'Open highlands')
    assert.equal(await site.locator('a,button:has-text("Undo"),button:has-text("Apply")').count(), 0)
    assert.deepEqual(await edits(), [])
    await room.click()
    await states(true, false, 'Liminal Spaces')
    const first = await edits()
    assert.equal(first.length, 1)
    assert.equal(first[0].hallBypass, false)
    assert.ok(first[0].hallBays > 0)
    await pool.click()
    await states(true, true, 'Indoor pool')
    await select('Outdoor pool placement').selectOption('0')
    await select('Room placement').selectOption('1')
    await select('Room placement').selectOption('2')
    await room.click()
    await states(false, true, 'Outdoor pool')
    assert.equal(await select('Outdoor pool placement').inputValue(), '0')
    await room.click()
    await pool.click()
    await states(true, false, 'Liminal Spaces')
    await room.click()
    await states(false, false, 'Open highlands')
    assert.deepEqual((await edits()).slice(1), [
      { resortEnabled: true }, { resortReplace: 0 }, { hallCut: 1 }, { hallCut: 2 },
      { hallBypass: true }, { hallBypass: false }, { resortEnabled: false }, { hallBypass: true },
    ])
    const channel = select('Upstream style'), entry = select('Waterfall entrance')
    await channel.selectOption('Forest river')
    await entry.selectOption('Roman arch')
    assert.equal(await river.getAttribute('aria-checked'), 'false')
    await river.click()
    await room.click()
    assert.match(await site.locator('small').innerText(), /Built banks/)
    assert.equal(await entry.inputValue(), 'Roman arch')
    await channel.selectOption('Match')
    await entry.selectOption('Match')
    assert.deepEqual(await site.locator('.water-style b').allInnerTexts(), ['Liminal corridor', 'Concrete spillway'])
    await room.click()
    assert.deepEqual(await site.locator('.water-style b').allInnerTexts(), ['Forest river', 'Rock ledge'])
    await river.click()
    assert.equal(await entry.inputValue(), 'Match')
    assert.equal(await site.locator('.water-style b').last().innerText(), 'Scene intake')
    const layouts = select('Saved Waterway layouts')
    assert.equal(await layouts.locator('option').count(), 3)
    await layouts.selectOption('1')
    assert.deepEqual((await edits()).at(-1), { waterwaySource: 'Aqueduct', waterwayEntry: 'Roman arch' })
    assert.equal(await river.getAttribute('aria-checked'), 'false')
    assert.equal(await entry.inputValue(), 'Roman arch')
    await layouts.selectOption('0')
    assert.equal(await layouts.inputValue(), '')
    assert.equal(await entry.inputValue(), 'Steel floodgate')
    await states(false, false, 'Open highlands')

    // Follow the actual single-column route on a phone.
    await host.evaluate(el => { el.style.width = '360px' })
    await page.setViewportSize({ width: 360, height: 800 })
    for (const id of ['World', 'World#']) {
      const item = host.locator('[role=treeitem][data-id="' + id + '"]')
      if (await item.getAttribute('aria-expanded') !== 'true') await item.locator('> .row').click()
    }
    await load('Open All Winter')
    await states(false, true, 'Outdoor pool')
    await pool.click()
    await states(false, false, await host.evaluate(el => el.base.region))
    assert.ok(await site.evaluate(el => el.scrollWidth <= el.clientWidth + 1))

    // A region without a named basin used to lose its selection. Reuse
    // the same mounted controls for every scene, including normal gorges.
    const missing = await site.evaluate(async el => {
      const { presets, preset } = window.model
      const root = el.shadowRoot, errors = []
      for (const [i, { name }] of presets.entries()) {
        const s = preset(i)
        el.settings = el.live = s
        await el.updateComplete
        const powers = [...root.querySelectorAll('device-power')]
        await Promise.all(powers.map(button => button.updateComplete))
        const expected = [s.hallBays > 0 && !s.hallBypass, s.resortEnabled, s.riverEnabled]
        const wrong = powers.some((power, j) => {
          const button = power.shadowRoot.querySelector('button')
          return !button.checkVisibility() || button.getAttribute('aria-checked') !== String(expected[j])
        })
        const stale = ['hallCut', 'resortReplace', 'waterwaySource', 'waterwayEntry'].some(key =>
          root.querySelector('select[data-setting=' + key + ']').value !== String(s[key]))
        if (powers.length !== 3 || wrong || stale) errors.push(name)
      }
      return errors
    })
    assert.deepEqual(missing, [])
  } finally {
    await page.evaluate(saved => {
      document.querySelector('#world-test')?.remove()
      for (const [key, value] of saved) {
        if (value === null) localStorage.removeItem(key)
        else localStorage.setItem(key, value)
      }
    }, saved)
    await page.setViewportSize(original)
  }
}
