import assert from 'node:assert/strict'

/** Exercise the registered controls in a private copy. The menu suite checks
 * opening and closing every window leaves the actual scene unchanged. */
export async function checkOctopus(studio, page) {
  await studio.evaluate((editor) => {
    const panel = document.createElement('octopus-studio')
    const settings = { ...editor.settings, wind: 0.3, octopusInput: 50, octopus: { source: 'octopusInput', targets: [] } }
    Object.assign(panel, { settings, scene: {}, id: 'octopus-test' })
    panel.style.cssText = 'position:fixed;left:0;top:0;width:min(880px,100%);z-index:99999;max-height:100dvh;overflow:auto'
    // The studio shell uses --tint for the first two HSL components.
    panel.style.setProperty('--tint', '186 37%')
    panel.addEventListener('tune', e => {
      e.stopPropagation()
      panel.settings = { ...panel.settings, ...e.detail }
    })
    document.body.append(panel)
  })
  const panel = page.locator('#octopus-test')
  const routing = () => panel.evaluate(el => el.settings.octopus)
  const button = name => panel.getByRole('button', { name, exact: true })
  try {
    await checkMixer(panel, button, routing)
    await button('Manual routing').press('Enter')
    assert.ok(await button('Change input').evaluate(el => el.matches(':focus')))
    await button('Mix sources').press('Enter')
    assert.ok(await button('Manual routing').evaluate(el => el.matches(':focus')))
    await button('Manual routing').click()
    await panel.locator('.tank img').evaluate(el => el.decode())
    assert.equal(await panel.locator('.port').count(), 8)
    await panel.getByText(/Master volume belongs to the listener/).waitFor()
    // Equal visits keep the same instrument under the keyboard. A held
    // key cannot write into the new visit until it comes up and is pressed again.
    const dial = panel.locator('.source flow-slider input[type="range"]')
    await dial.focus()
    const node = await dial.elementHandle()
    await page.keyboard.down('ArrowUp')
    try {
      await panel.evaluate(el => { el.scene = {} })
      const stale = await node.evaluate(input => {
        const event = new KeyboardEvent('keydown', { key: 'ArrowUp', repeat: true, cancelable: true, bubbles: true })
        input.dispatchEvent(event)
        return [input.isConnected, input.matches(':focus'), input.hasAttribute('data-manual-hold'), event.defaultPrevented]
      })
      assert.deepEqual(stale, [true, true, false, true])
    } finally {
      await page.keyboard.up('ArrowUp')
      await node.dispose()
    }
    await page.keyboard.press('ArrowDown')
    assert.equal(await panel.evaluate(el => el.settings.octopusInput), 50)
    await checkStarter(panel)
    const destinations = panel.locator('.destinations parameter-picker')
    assert.equal(await destinations.evaluate(el => el.allow('audioLevel')), false)
    await button('Mist density').click()
    await button('Crosswind').click()
    assert.deepEqual((await routing()).targets.map(t => t.key), ['mist', 'wind'])
    await checkSignals(panel)
    // A generated edge such as 0.3 - 2.56 should fit the field. A visit or
    // cancelled edit must not commit the shorter display text to the scene.
    await button('Edit arm 2 · Crosswind').click()
    const rows = panel.locator('macro-assignment')
    const wind = rows.nth(1)
    const edge = wind.getByLabel('At 0%', { exact: true })
    const attached = await routing()
    assert.equal(await edge.inputValue(), '-2.26')
    await edge.focus()
    await edge.press('Tab')
    await edge.fill('0.987')
    await edge.press('Escape')
    assert.equal(await edge.inputValue(), '-2.26')
    assert.deepEqual(await routing(), attached)
    await wind.locator('summary').click()
    await button('Change input').click()
    const source = panel.locator('.source parameter-picker')
    const search = source.locator('input[type=search]')
    assert.ok(await search.evaluate(el => el.matches(':focus')))
    assert.equal(await source.evaluate(el => el.allow('audioLevel')), false)
    await search.fill('Audio')
    const next = source.getByRole('button', { name: 'Next page' })
    const results = () => source.locator('button.result').allTextContents()
    await next.waitFor()
    const firstPage = await results()
    assert.equal(firstPage.length, 8)
    await next.click()
    assert.ok(await next.evaluate(el => el.matches(':focus')))
    assert.notDeepEqual(await results(), firstPage)
    await source.getByRole('button', { name: 'Previous page' }).click()
    assert.deepEqual(await results(), firstPage)
    await next.click()
    await search.fill('audioPanFordRoot')
    assert.equal(await next.count(), 0)
    assert.equal((await results()).length, 1)
    const original = await routing()
    const composing = key => search.evaluate((input, key) => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key, isComposing: true, bubbles: true, composed: true }))
    }, key)
    await composing('Enter')
    await composing('Escape')
    assert.equal(await search.inputValue(), 'audioPanFordRoot')
    await search.press('Tab')
    const clear = source.getByRole('button', { name: 'Clear search' })
    assert.ok(await clear.evaluate(el => el.matches(':focus')))
    await clear.press('Enter')
    assert.deepEqual(await routing(), original)
    assert.equal(await search.inputValue(), '')
    assert.ok(await search.evaluate(el => el.matches(':focus')))
    await composing('Escape')
    assert.equal(await source.count(), 1)
    await search.fill('Audio')
    assert.deepEqual(await results(), firstPage)
    await search.fill('unmatched parameter')
    await search.press('Escape')
    assert.equal(await search.inputValue(), '')
    await search.press('Escape')
    assert.equal(await source.count(), 0)
    assert.ok(await button('Change input').evaluate(el => el.matches(':focus')))
    await button('Change input').click()
    assert.equal(await source.getByRole('button', { name: 'Mist density' }).count(), 0)
    await source.getByRole('button', { name: 'Flow rate', exact: true }).click()
    assert.equal((await routing()).source, 'flow')
    assert.ok(await button('Change input').evaluate(el => el.matches(':focus')))
    await button('Edit arm 1 · Mist density').click()
    const { low, high } = (await routing()).targets[0]
    await button('Reverse').click()
    const reversed = (await routing()).targets[0]
    assert.deepEqual([reversed.low, reversed.high], [high, low])
    // An incoming jump identifies the target even though its source is Flow.
    await rows.first().locator('summary').click()
    assert.equal(await panel.evaluate(el => el.reveal('wind')), true)
    assert.equal(await panel.evaluate(el => el.reveal('flow')), false)
    assert.ok(await wind.locator('summary').evaluate(el => el.matches(':focus')))
    assert.equal(await wind.locator('details[open]').count(), 1)
    await panel.evaluate(el => {
      el.live = { ...el.settings, wind: el.settings.wind === 0 ? 1 : 0 }
    })
    assert.match(await wind.locator('output').innerText(), /→/)
    assert.doesNotMatch(await rows.first().locator('output').innerText(), /→/)
    for (const width of [880, 320]) {
      await panel.evaluate((element, size) => { element.style.width = size + 'px' }, width)
      assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Octopus at ' + width)
      const labelLines = await wind.locator('.scale label').first().evaluate(el => {
        const range = document.createRange()
        range.selectNodeContents(el.firstChild)
        return range.getClientRects().length
      })
      assert.equal(labelLines, 1, 'Scale fits on one line at ' + width)
      await panel.screenshot({ path: '.cache/octopus-' + width + '.png' })
    }
    await edge.fill('1.12345678901234')
    await edge.press('Enter')
    assert.equal((await routing()).targets[1].low, 1.12345678901234)
    assert.equal(await edge.inputValue(), '1.12345678901234')
    await wind.getByLabel('Scale', { exact: true }).selectOption('Stairs')
    await wind.getByLabel('Steps').waitFor()
    assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Octopus with steps at 320px')
    // Delayed commit after a same-value scene handoff must be harmless.
    const before = await routing()
    await panel.evaluate(el => {
      const row = el.shadowRoot.querySelector('macro-assignment')
      el.inert = true
      row.dispatchEvent(new CustomEvent('edit-assignment', { detail: null }))
      el.inert = false
    })
    assert.deepEqual(await routing(), before)
    await panel.evaluate(async el => {
      const row = el.shadowRoot.querySelector('macro-assignment')
      el.scene = {}
      await el.updateComplete
      row.dispatchEvent(new CustomEvent('edit-assignment', { detail: null }))
    })
    assert.deepEqual(await routing(), before)
    await button('Use the Octopus dial').click()
    assert.equal((await routing()).source, 'octopusInput')
    assert.ok(await button('Change input').evaluate(el => el.matches(':focus')))
    await button('Edit arm 2 · Crosswind').click()
    await button('Remove Crosswind').click()
    assert.deepEqual((await routing()).targets.map(t => t.key), ['mist'])
    assert.ok(await button('Add a destination').evaluate(el => el.matches(':focus')))
    const find = destinations.locator('input[type=search]')
    const fields = ['Root', 'Interval', 'Bars', 'Notes', 'Rest', 'Drift', 'Harmonics'].map(k => 'audioPanFord' + k)
    for (const key of fields) {
      await find.fill(key)
      await destinations.locator('button.result:only-child').waitFor()
      await find.press('Enter')
    }
    assert.deepEqual((await routing()).targets.map(t => t.key), ['mist', ...fields])
    assert.equal(await destinations.count(), 0)
    const last = rows.nth(7)
    await last.locator('summary:focus').waitFor()
    assert.equal(await last.locator('details[open]').count(), 1)
    const port = panel.locator('.port').last()
    await port.focus()
    assert.match(await port.evaluate(el => getComputedStyle(el).backgroundImage), /conic-gradient/)
    await last.getByRole('button', { name: /^Remove / }).click()
    assert.equal((await routing()).targets.length, 7)
    assert.ok(await port.evaluate(el => {
      const root = el.getRootNode()
      const p = el.getBoundingClientRect(), frame = root.host.getBoundingClientRect()
      // Scroll offsets round to a pixel. A fractional button edge can
      // land just outside the frame, even when every pixel is visible.
      const center = root.elementFromPoint(p.left + p.width / 2, p.top + p.height / 2)
      return el.matches(':focus:enabled') && el.ariaLabel === 'Add a destination' && el.contains(center)
        && p.top >= frame.top - .5 && p.bottom <= frame.bottom + .5
        && p.left >= frame.left - .5 && p.right <= frame.right + .5
    }), 'the newly free port is visible on the narrow layout')
    // A user can move to another control before the host returns the edit.
    await panel.evaluate(el => {
      const row = [...el.shadowRoot.querySelectorAll('macro-assignment')].at(-1)
      row.reveal()
      el.addEventListener('tune', () => el.shadowRoot.querySelector('.change').focus(), { once: true })
      row.shadowRoot.querySelector('button[aria-label^="Remove"]').click()
      return el.updateComplete
    })
    assert.equal((await routing()).targets.length, 6)
    assert.ok(await button('Change input').evaluate(el => el.matches(':focus')), 'keep the newer focus')

    // An occupied exact key must never be silently replaced by the
    // partial matches, whether choosing an input or an arm.
    await find.fill('audioMacaw')
    await destinations.getByRole('button', { name: 'Macaw calls', exact: true }).click()
    const blocked = async (picker, field) => {
      const before = await routing()
      await field.fill('audioMacaw')
      const other = picker.getByRole('button', { name: 'Call chance', exact: true })
      await other.waitFor()
      // Sens0R added a second partial match. Neither can stand in for
      // the occupied exact key when the player presses Enter.
      assert.deepEqual(await picker.locator('button.result').evaluateAll(
        buttons => buttons.map(button => button.ariaLabel).sort()), ['Call chance', 'Macaw strike'])
      assert.match(await picker.locator('small[role=status]').innerText(), /unavailable/)
      await field.press('Enter')
      assert.deepEqual(await routing(), before)
      assert.equal(await field.inputValue(), 'audioMacaw')
      await other.click()
    }
    await button('Change input').click()
    await blocked(source, search)
    assert.equal((await routing()).source, 'audioMacawChance')
    await button('Edit arm 7 · Macaw calls').click()
    await button('Remove Macaw calls').click()
    await button('Change input').click()
    await search.fill('audioMacaw')
    await source.getByRole('button', { name: 'Macaw calls', exact: true }).waitFor()
    await search.press('Enter')
    assert.equal((await routing()).source, 'audioMacaw')
    await blocked(destinations, find)
    assert.equal((await routing()).targets.at(-1).key, 'audioMacawChance')
  } finally {
    await panel.evaluate(el => el.remove())
  }
}

// This panel has no app host. Inspect outgoing commands and supply saved
// wiring explicitly so this check never changes the scene in the window.
async function checkSignals(panel) {
  const sc = panel.locator('.sidechain')
  const button = name => sc.getByRole('button', { name, exact: true })
  const commands = () => panel.evaluate(el => el.commands)
  await panel.evaluate(el => {
    el.commands = []
    for (const name of ['route-amount', 'open-input']) el.addEventListener(name, e => {
      e.stopPropagation()
      el.commands.push(e.detail)
    })
    el.settings = { ...el.settings, routes: { octopusInput: 1 }, chainLanes: {}, routeAmounts: {}, routeRanges: {}, sceneDepth: 100 }
  })
  await button('All sources').click()
  await button('Drums & grains').click()
  assert.deepEqual(await commands(), [], 'browsing never rewires the input')
  await button('Close editor').click()
  await panel.evaluate(el => el.addEventListener('check-sidechain-bank', e => e.preventDefault(), { once: true }))
  await button('Kick').click()
  assert.deepEqual(await commands(), [], 'a different mixer bank cannot take this edit')
  await button('Impact trigger').click()
  const edit = { key: 'octopusInput', bit: 16, lane: 12, amount: .4, range: null }
  assert.deepEqual(await commands(), [edit])
  await panel.evaluate(el => {
    el.settings = { ...el.settings, routes: { octopusInput: 17, wind: 16 }, chainLanes: { octopusInput: 12, wind: 8 },
      routeAmounts: { octopusInput: { 16: .4 } } }
    el.live = { ...el.settings, octopusInput: 70 }
  })
  assert.deepEqual(await sc.locator('.travel b').allTextContents(), ['50%', '70%', '90%'])
  const direct = panel.getByRole('button', { name: 'Sidechain for Crosswind', exact: true })
  assert.match(await direct.innerText(), /Wind level/)
  await direct.click()
  const arm = panel.locator('.arm-editor')
  await arm.getByRole('button', { name: 'Change source' }).waitFor()
  await direct.click()
  const empty = panel.getByRole('button', { name: 'Sidechain for Mist density', exact: true })
  await empty.click()
  await arm.getByRole('button', { name: 'Wind level', exact: true }).click()
  assert.deepEqual((await commands()).at(-1), { ...edit, lane: 8, key: 'mist' })
  await empty.click()
  await button('Edit mapping').click()
  await button('Change source').click()
  await button('Drums & grains').click()
  await button('Kick').click()
  assert.deepEqual((await commands()).at(-1), { ...edit, lane: 30 })
  await panel.evaluate(async el => {
    const fields = el.shadowRoot.querySelector('sidechain-fields')
    el.scene = {}
    await el.updateComplete
    fields.dispatchEvent(new CustomEvent('sc-edit', { detail: { amount: 1, lane: 8 } }))
  })
  assert.equal((await commands()).length, 3, 'a retired editor cannot rewire the new visit')
  await button('Disconnect').click()
  assert.deepEqual(await panel.evaluate(el => el.settings.routes), { octopusInput: 1, wind: 16 })
  await button('Reconnect Impact trigger · +40%').click()
  assert.deepEqual((await commands()).at(-1), edit)
  await panel.evaluate(el => {
    el.live = undefined
    el.settings = { ...el.settings, routes: {}, chainLanes: {}, routeAmounts: {} }
  })
}

// The starter uses a single tune event so both arm assignments and the
// route are one undoable gesture. Don't wake or replace a saved mapping.
async function checkStarter(panel) {
  const starter = panel.getByRole('button', { name: 'Try Kick → Mist + Crosswind' })
  await panel.evaluate(el => {
    el.original = el.settings
    el.settings = { ...el.settings, routes: { mist: 2, wind: 16 }, chainLanes: { wind: 8 },
      routeAmounts: { octopusInput: { 16: -.3 }, wind: { 16: .2 } }, routeRanges: {} }
  })
  assert.equal(await starter.count(), 0)
  await panel.evaluate(el => {
    el.settings = { ...el.settings, routeAmounts: { wind: { 16: .2 } } }
    el.edits = 0
    el.countEdit = () => el.edits++
    el.addEventListener('tune', el.countEdit)
  })
  await starter.click()
  const result = await panel.evaluate(el => {
    el.removeEventListener('tune', el.countEdit)
    const { routes, chainLanes, routeAmounts, octopus } = el.settings
    const keys = octopus.targets.map(t => t.key)
    el.settings = el.original
    return { edits: el.edits, routes, chainLanes, routeAmounts, keys }
  })
  assert.deepEqual(result, { edits: 1, routes: { mist: 2, wind: 16, octopusInput: 16 },
    chainLanes: { wind: 8, octopusInput: 30 }, routeAmounts: { wind: { 16: .2 }, octopusInput: { 16: .4 } },
    keys: ['mist', 'wind'] })
}

async function checkMixer(panel, button, routing) {
  await panel.evaluate(el => {
    el.preMix = el.settings
    el.settings = { ...el.settings, routes: {}, chainLanes: {}, routeAmounts: {}, routeRanges: {} }
  })
  await button('Kick + Rain example').click()
  const rows = panel.locator('modulation-destination')
  const mist = rows.first()
  assert.deepEqual((await routing()).mix.sources.map(s => [s.lane, s.weight]), [[30, 70], [7, 30]])
  await button('Reverse Mist density').press('Enter')
  assert.deepEqual((await routing()).targets.map(t => t.low), [20, 40])
  const low = mist.getByLabel('At 0%', { exact: true })
  await low.fill('31')
  await low.press('Enter')
  assert.equal((await routing()).targets[0].low, 31)
  assert.ok(await low.evaluate(el => el.matches(':focus')))
  await low.fill('48')
  await low.press('Escape')
  assert.equal(await low.inputValue(), '31')
  assert.ok(await low.evaluate(el => el.matches(':focus')))
  await button('Solo A Kick').click()
  assert.equal((await routing()).mix.solo, 0)
  const result = panel.getByRole('region', { name: 'Result', exact: true })
  assert.equal(await result.getByRole('button', { name: 'Bypass', exact: true }).count(), 1)
  const activeColor = el => getComputedStyle(el).backgroundColor === getComputedStyle(el.closest('.rail').querySelector('b')).color
  assert.ok(await result.locator('.modes button[aria-pressed=true]').evaluate(activeColor), 'Mix has a visible active fill')
  const sources = (await routing()).mix.sources
  await button('Bypass').click()
  assert.ok((await routing()).mix.bypass)
  assert.deepEqual((await routing()).mix.sources, sources)
  assert.ok(await button('Bypassed').evaluate(activeColor), 'Bypass has a visible active fill')
  await button('Bypassed').click()
  await panel.evaluate(el => {
    el.settings = { ...el.settings, routes: { mist: 16 }, chainLanes: { mist: 8 } }
  })
  const driver = button('Sidechain for Mist density')
  await driver.press('Enter')
  await panel.locator('.arm-editor .disconnect').press('Enter')
  assert.ok(await driver.evaluate(el => el.matches(':focus')), 'Disconnect returns to the edited destination')
  assert.deepEqual(await panel.evaluate(el => el.settings.routes), {})
  await button('Shape B Rain level').click()
  const attack = panel.getByLabel('B Attack (ms)', { exact: true })
  await attack.fill('78')
  await attack.press('Enter')
  assert.equal((await routing()).mix.sources[1].attack, 78)
  await button('+ Add source').press('Enter')
  await button('Drums & grains').click()
  assert.equal((await routing()).mix.sources.length, 2)
  await button('Snare').press('Enter')
  assert.equal((await routing()).mix.sources[2].lane, 31)
  assert.ok(await button('+ Add source').isDisabled())
  await button('Multiply').click()
  assert.equal((await routing()).mix.mode, 'Multiply')
  await button('+ Map control').click()
  await panel.locator('parameter-picker').getByRole('button', { name: 'Crosswind', exact: true }).click()
  assert.equal((await routing()).targets[2].key, 'wind')
  for (const w of [320, 480, 660, 880]) {
    await panel.evaluate((el, width) => { el.style.width = width + 'px' }, w)
    assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Mixer at ' + w)
  }
  const old = await low.elementHandle()
  const saved = await routing()
  await panel.evaluate(el => { el.scene = {} })
  await old.evaluate(el => {
    el.value = '72'
    el.dispatchEvent(new Event('change'))
  })
  await old.dispose()
  assert.deepEqual(await routing(), saved)
  await panel.evaluate(el => {
    el.settings = el.preMix
    delete el.preMix
    el.style.width = 'min(880px,100%)'
  })
}
