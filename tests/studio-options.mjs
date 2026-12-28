import assert from 'node:assert/strict'

/** These controls are numbers in files, links and routes. The exposed
 * editors must use the same names and indices as the effect panel. */
export async function checkStudioOptions(page) {
  const checks = await page.evaluate(async () => {
    const { defaults, deviceKeys, updateWindowStyle } = window.model
    const keys = deviceKeys('Falls')
    const results = []
    for (const [field, pick, expected] of [
      ['audioTapeRecordValve', 1, '12AX7'], ['audioTapeAStock', 2, 'High output'],
      ['audioTapeBPlayValve', 2, '12AU7'], ['audioTankModel', 3, 'Three springs'],
      [keys.audioEchoStock, 1, 'Ferric'], [keys.audioEchoCoils, 1, 'Three springs'],
      [keys.audioConverterSockets, 2, 'Both'], [keys.audioWarmValve, 2, '12AU7'],
      [keys.audioFlightBank, 1, 'Studio'], [keys.audioTankModel, 4, 'Gated bloom'],
    ]) {
      for (const name of ['setting-row', 'setting-about']) {
        const el = document.createElement(name)
        el.style.cssText = 'display:block;width:300px'
        const base = { ...defaults, [field]: 0, routes: { [field]: 1 } }
        updateWindowStyle(el.style, base)
        const settings = name === 'setting-about' ? { ...base, [field]: pick } : base
        Object.assign(el, { base, settings, origin: defaults, pins: [], located: true, field })
        const edits = [], pins = []
        el.addEventListener('tune', event => edits.push(event.detail))
        el.addEventListener('pin-setting', event => pins.push(event.detail))
        document.body.append(el)
        try {
          await el.updateComplete
          const root = el.shadowRoot
          const choice = root.querySelector('flow-select')
          await choice?.updateComplete
          const menu = choice?.shadowRoot.querySelector('select') ?? root.querySelector('select')
          const live = root.querySelector('dl dd')?.textContent
          const routes = root.querySelector('parameter-routes')
          if (!menu || !routes) throw new Error(name + ' missing menu or routes for ' + field)
          await routes.updateComplete
          const start = menu.selectedIndex
          menu.selectedIndex = pick
          menu.dispatchEvent(new Event('change', { bubbles: true }))
          const options = Array.from(menu.options, x => x.textContent.trim())
          const pin = root.querySelectorAll('button.pin')
          pin[0]?.click()
          results.push({ name, field, expected, pick, options, start, live, pins, edits, pinCount: pin.length,
            mask: routes.mask, param: routes.param, overflow: el.scrollWidth - el.clientWidth })
        } finally {
          el.remove()
        }
      }
    }
    return results
  })
  assert.equal(checks.length, 20)
  for (const row of checks) {
    const info = JSON.stringify(row)
    assert.equal(row.options[row.pick], row.expected, info)
    assert.equal(row.start, 0, info)
    if (row.name === 'setting-about') assert.equal(row.live, row.expected, info)
    assert.equal(row.pinCount, 1, info)
    assert.equal(row.mask, 1, info)
    assert.equal(row.param, row.field, info)
    assert.deepEqual(row.pins, [row.field], info)
    assert.deepEqual(row.edits, [{ [row.field]: row.pick }], info)
    assert.ok(row.overflow < 2, info)
  }
  console.log('Studio menus ·', checks.length, 'named settings kept a single pin, the saved value and the active route')
}
