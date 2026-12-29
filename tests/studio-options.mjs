import assert from 'node:assert/strict'

/** These controls are numbers in files, links and routes. The exposed
 * editors must use the same names and indices as the effect panel. */
export async function checkStudioOptions(page) {
  const checks = await page.evaluate(async () => {
    const { defaults, deviceKeys, updateWindowStyle } = window.model
    const keys = deviceKeys('Falls')
    async function choose(root, field, pick) {
      // Explorer can wrap the native menu in flow-select. The band
      // count also has a plain select on the device.
      const choice = root.querySelector('flow-select')
      if (choice || field === keys.audioWarmBands) {
        await choice?.updateComplete
        const menu = choice?.shadowRoot.querySelector('select') ?? root.querySelector('select')
        if (!menu) throw new Error('Missing native menu for ' + field)
        const start = menu.selectedIndex
        const options = Array.from(menu.options, x => x.textContent.trim())
        menu.selectedIndex = pick
        menu.dispatchEvent(new Event('change', { bubbles: true }))
        return { start, options }
      }
      // Illustrated options only exist while the picker is open.
      const picker = root.querySelector('face-picker')
      if (!picker) throw new Error('Missing illustrated menu for ' + field)
      await picker.updateComplete
      const trigger = picker.shadowRoot.querySelector('[role=combobox]')
      if (trigger.dataset.setting !== field) throw new Error('Wrong menu for ' + field)
      trigger.click()
      await picker.updateComplete
      const items = Array.from(picker.shadowRoot.querySelectorAll('[role=option]'))
      const selected = items.filter(item => item.ariaSelected === 'true')
      if (selected.length !== 1 || !items[pick]?.querySelector('svg'))
        throw new Error('Missing selection or diagram for ' + field)
      if (!items[pick].getClientRects().length || trigger.ariaExpanded !== 'true')
        throw new Error('Closed menu for ' + field)
      const options = items.map(item => item.textContent.trim())
      if (items[pick].ariaLabel !== options[pick]) throw new Error('Wrong option label for ' + field)
      items[pick].click()
      return { start: items.indexOf(selected[0]), options }
    }
    const results = []
    for (const [field, pick, expected] of [
      ['audioTapeRecordValve', 1, '12AX7'], ['audioTapeAStock', 2, 'High output'],
      ['audioTapeBPlayValve', 2, '12AU7'], ['audioTankModel', 3, 'Three springs'],
      [keys.audioEchoStock, 1, 'Ferric'], [keys.audioEchoCoils, 1, 'Three springs'],
      [keys.audioConverterSockets, 2, 'Both'], [keys.audioWarmValve, 2, '12AU7'],
      [keys.audioFlightBank, 1, 'Studio'], [keys.audioTankModel, 4, 'Gated bloom'],
      [keys.audioWarmBands, 1, 'Three bands'],
    ]) {
      for (const name of ['setting-row', 'setting-about']) {
        const el = document.createElement(name)
        // An offscreen trigger closes its popover. Keep the fixture above Explorer.
        el.style.cssText = 'position:fixed;left:0;top:0;display:block;width:300px'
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
          const live = root.querySelector('dl dd')?.textContent
          const routes = root.querySelector('parameter-routes')
          if (!routes) throw new Error(name + ' missing routes for ' + field)
          await routes.updateComplete
          const { start, options } = await choose(root, field, pick)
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
  assert.equal(checks.length, 22)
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
