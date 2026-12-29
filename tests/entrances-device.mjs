import assert from 'node:assert/strict'

export async function checkEntrances(page) {
  const host = page.locator('#entrances-test')
  const choice = name => host.getByRole('radio', { name, exact: true })
  const selected = () => host.locator('input:checked').inputValue()
  const readout = () => host.getByRole('status').innerText()
  const changes = () => host.evaluate(el => el.changes)
  const show = patch => host.evaluate(async (el, patch) => {
    el.settings = el.live = { ...el.settings, ...patch }
    await el.updateComplete
  }, patch)
  const original = page.viewportSize()
  try {
    await page.evaluate(async () => {
      const el = document.createElement('entrances-studio')
      el.id = 'entrances-test'
      el.style.cssText = 'position:fixed;left:0;top:0;z-index:520;width:min(522px,100vw)'
      el.settings = el.live = { ...window.model.defaults, riverEnabled: false }
      el.changes = []
      el.addEventListener('tune', e => {
        el.changes.push(e.detail)
        el.settings = el.live = window.model.applyPatch(el.settings, e.detail)
      })
      document.body.append(el)
      await el.updateComplete
    })
    assert.equal(await readout(), 'Auto · Scene intake')
    await show({ riverEnabled: true, region: 'Cavern' })
    assert.equal(await readout(), 'Auto · Round tunnel')
    assert.equal(await selected(), 'Match')
    assert.equal(await choice('Auto').isChecked(), true)
    await show({ riverEnabled: false })
    assert.deepEqual(await changes(), [])
    const entries = ['Rock ledge', 'Concrete spillway', 'Steel floodgate', 'Round tunnel',
      'Roman arch', 'Drain pipes', 'Infinity edge', 'Open air', 'Auto']
    assert.equal(await host.getByRole('radio').count(), entries.length)
    const expected = []
    for (const width of [800, 390, 320, 280]) {
      await page.setViewportSize({ width, height: 820 })
      for (const name of entries) {
        await choice(name).click()
        const waterwayEntry = name === 'Auto' ? 'Match' : name
        assert.equal(await selected(), waterwayEntry)
        assert.equal(await readout(), name === 'Auto' ? 'Auto · Scene intake' : name)
        expected.push({ waterwayEntry })
        assert.deepEqual(await changes(), expected)
        assert.equal(await host.evaluate(el => el.settings.riverEnabled), false)
        assert.ok(await host.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
      }
    }
    await choice('Auto').press('ArrowRight')
    assert.equal(await selected(), 'Rock ledge')
    expected.push({ waterwayEntry: 'Rock ledge' })
    for (const [scene, channel, entry] of [
      ['Check In at the Weir', 'Tiled canal', 'Infinity edge'],
      ['Room With an Aqueduct', 'Tiled canal', 'Roman arch'],
      ['The Canal Goes Indoors', 'Tiled canal', 'Roman arch'],
      ['Fluorescent Headwaters', 'Liminal corridor', 'Roman arch'],
      ['Night Gate Seven', 'Liminal corridor', 'Steel floodgate'],
      ['First Shift at the Baths', 'Liminal corridor', 'Steel floodgate'],
    ]) {
      const source = await host.evaluate(async (el, scene) => {
        const { preset, presets } = window.model
        el.settings = el.live = preset(presets.findIndex(p => p.name === scene))
        await el.updateComplete
        return el.settings.waterwaySource
      }, scene)
      assert.equal(source, channel, scene)
      assert.equal(await selected(), entry, scene)
      assert.equal(await readout(), entry, scene)
    }
    assert.deepEqual(await changes(), expected)
  } finally {
    await host.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
