import assert from 'node:assert/strict'

/** Exercise the real mixer, strip power memory, search and bus catalog.
 * The meter spy needs no audio permissions or GPU. */
export async function checkActiveStrips(page) {
  const viewport = page.viewportSize()
  await page.setViewportSize({ width: 1260, height: 940 })
  const catalog = await page.evaluate(() => {
    const { mixerBuses, defaults, applyPatch, updateWindowStyle } = window.model
    const bench = document.createElement('div')
    bench.id = 'active-strips-test'
    bench.style.cssText = 'position:fixed;inset:0;background:#14232b;color:white;z-index:9999;padding:6px'
    const zero = Object.fromEntries(mixerBuses.flatMap(({ sources }) => sources.map(key => [key, 0])))
    bench.mount = (initial = { ...defaults, ...zero }, visit = {}) => {
      const el = document.createElement('sound-mixer')
      el.style.cssText = 'width:1088px;height:800px'
      el.settings = el.base = initial
      el.scene = visit
      el.audioState = 'off'
      el.reads = new Set()
      el.edits = []
      el.reader = id => {
        el.reads.add(id)
        return [0, 0]
      }
      el.patch = data => { el.settings = el.base = applyPatch(el.base, data) }
      updateWindowStyle(el.style, el.base)
      bench.replaceChildren(el)
    }
    bench.addEventListener('tune', e => {
      bench.firstElementChild.edits.push(e.detail)
      bench.firstElementChild.patch(e.detail)
    })
    document.body.append(bench)
    bench.mount()
    return mixerBuses
  })
  const bench = page.locator('#active-strips-test')
  const mixer = bench.locator('sound-mixer')
  const menu = mixer.getByRole('combobox', { name: 'Mixer sources' })
  const bank = mixer.locator('.console:has(> .channels)')
  const strip = id => bank.locator(`mix-strip[track="${id}"]`)
  const strips = () => bank.locator('mix-strip').evaluateAll(nodes => nodes.map(el => el.track))
  const selected = () => bank.locator('mix-strip[selected]').getAttribute('track')
  const power = mixer.locator('.editor mix-strip[horizontal] device-power').getByRole('switch')
  const fixed = ['TapeA', 'TapeB', 'Master']
  const field = key => mixer.evaluate((el, key) => el.base[key], key)
  const reveal = key => mixer.evaluate((el, key) => el.reveal(key), key)
  const expectMeters = async ids => {
    await mixer.evaluate(el => el.reads.clear())
    await page.waitForFunction(ids => {
      const el = document.querySelector('#active-strips-test sound-mixer')
      return ids.every(id => el.reads.has(id))
    }, ids)
    assert.deepEqual(await mixer.evaluate(el => [...el.reads].sort()), [...ids].sort())
  }
  const resize = async width => mixer.evaluate(async (el, width) => {
    el.style.width = `${width}px`
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
  }, width)
  const anchor = async id => {
    const { x, y, width } = await strip(id).boundingBox()
    return [x, y, width]
  }
  const visible = async id => {
    const row = await mixer.locator('.console > .channels').boundingBox()
    const box = await strip(id).boundingBox()
    return box.x >= row.x - 1 && box.x + box.width <= row.x + row.width + 1
  }
  try {
    assert.equal(await menu.inputValue(), 'Active')
    assert.deepEqual(await strips(), fixed)
    assert.equal(await selected(), 'Master')
    assert.equal(await mixer.locator('.empty').isVisible(), true)
    await resize(390)
    assert.ok(await visible('TapeA') && await visible('TapeB'))
    assert.equal(await mixer.locator('.empty-hint').isVisible(), true)
    await resize(1088)
    const playing = catalog.find(strip => strip.id === 'Chant')
    const pilot = playing.sources[0]
    const first = catalog[0]
    const last = catalog.at(-1)
    await bench.evaluate((el, key) => el.mount({ ...el.firstElementChild.base, [key]: 42 }), pilot)
    assert.equal(await selected(), playing.id)
    assert.deepEqual(await strips(), [playing.id, ...fixed])
    await expectMeters([playing.id, ...fixed])
    const master = await anchor('Master')
    const fader = await anchor(playing.id)
    const sourceRack = mixer.locator('.editor rack-device[data-device="Source"]')
    const rack = await sourceRack.elementHandle()
    const owner = await strip(playing.id).elementHandle()
    const same = async (current = rack) => {
      assert.ok(await current.evaluate(el => el.isConnected))
      assert.ok(await owner.evaluate(el => el.isConnected && el.selected))
      assert.deepEqual(await anchor(playing.id), fader)
      assert.deepEqual(await anchor('Master'), master)
    }

    // An LFO can close a source momentarily. A different source may first
    // become active mid-session. Append it without moving the existing one.
    await mixer.evaluate((el, key) => { el.settings = { ...el.base, [key]: 0 } }, pilot)
    await same()
    await mixer.evaluate((el, key) => { el.settings = { ...el.base, [key]: 4 } }, first.sources.at(-1))
    await mixer.evaluate(el => { el.settings = el.base })
    assert.deepEqual(await strips(), [playing.id, first.id, ...fixed])
    await same()
    for (const action of ['mute', 'solo']) {
      const button = strip(playing.id).locator(`button.${action}`)
      await button.click()
      assert.equal(await button.getAttribute('aria-pressed'), 'true')
      await same()
      await button.click()
    }
    await strip(playing.id).getByRole('slider', { name: / · Dry gain$/ }).press('Home')
    assert.equal(await field(`audioMix${playing.id}Dry`), -60)
    await same()
    await power.click()
    assert.equal(await field(pilot), 0)
    assert.equal(await strip(playing.id).locator('.status').textContent(), 'Source off')
    await same()
    await strip(first.id).locator('.owner').click()
    assert.ok((await strips()).includes(playing.id))
    await strip(playing.id).locator('.owner').click()
    await power.click()
    assert.equal(await field(pilot), 42)

    const restored = await sourceRack.elementHandle()
    const before = await mixer.evaluate(el => el.edits.length)
    await menu.selectOption('All')
    assert.deepEqual(await strips(), [...catalog.map(item => item.id), ...fixed])
    assert.deepEqual(await anchor('Master'), master)
    assert.equal(await mixer.evaluate(el => el.edits.length), before)
    const unselected = catalog.find(bus => ![playing.id, first.id, last.id].includes(bus.id))
    await strip(unselected.id).locator('button.mute').click()
    await menu.selectOption('Active')
    assert.equal(await selected(), playing.id)
    assert.deepEqual(await strips(), [playing.id, first.id, unselected.id, ...fixed])
    await expectMeters(await strips())
    await same(restored)

    // Search can open an off channel without powering it or leaving the
    // compact view. Both the selected strip and its controls must be visible.
    await resize(390)
    const output = await anchor('Master')
    const edits = await mixer.evaluate(el => el.edits.length)
    assert.ok(await reveal(`audioMix${last.id}Mute`))
    assert.equal(await selected(), last.id)
    assert.equal(await field(last.sources[0]), 0)
    assert.ok(await visible(last.id))
    assert.ok(await strip(last.id).locator('button.mute').evaluate(el => el.matches(':focus')))
    assert.equal(await menu.inputValue(), 'Active')
    await menu.selectOption('All')
    assert.ok(await visible(last.id))
    await menu.selectOption('Active')
    assert.ok(await visible(last.id))
    assert.ok(await reveal('audioTapeBSolo'))
    assert.ok(await visible('TapeB'))
    assert.ok(await mixer.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    assert.ok(await reveal('audioTapeAMute'))
    assert.ok(await visible('TapeA'))
    // New live sources can push returns out of the mobile bank. Keep
    // a visible selection in view, but respect a deliberate scroll away.
    const visibleIds = await strips()
    const pending = catalog.filter(bus => !visibleIds.includes(bus.id))
    const wake = bus => mixer.evaluate((el, key) => { el.settings = { ...el.base, [key]: 30 } }, bus.sources[0])
    await strip('TapeA').evaluate(el => el.scrollIntoView({ inline: 'end', block: 'nearest', behavior: 'instant' }))
    assert.ok(await visible('TapeA') && !(await visible('TapeB')))
    await wake(pending[0])
    assert.ok(await visible('TapeA'))
    await mixer.locator('.console > .channels').evaluate(row => { row.scrollLeft = 0 })
    await wake(pending[1])
    assert.ok(await visible(playing.id))
    await mixer.evaluate(el => { el.settings = el.base })
    assert.deepEqual(await anchor('Master'), output)
    assert.ok(await reveal(pilot))
    assert.equal(await selected(), playing.id)
    assert.equal(await mixer.evaluate(el => el.edits.length), edits)
    await power.click()
    await menu.selectOption('All')
    // Reopening this mixer keeps the scene visit that parked the Chant level.
    await bench.evaluate(el => {
      const { base, scene } = el.firstElementChild
      el.mount(base, scene)
    })
    assert.equal(await menu.inputValue(), 'Active')
    assert.deepEqual(await strips(), fixed)
    assert.equal(await selected(), 'Master')
    // A normal edit while the source is unmounted must carry its parked
    // level forward. Search alone cannot commit the edit or power it up.
    await mixer.evaluate(el => el.patch({ audioLevel: 37 }))
    assert.ok(await reveal(pilot))
    assert.equal(await selected(), playing.id)
    assert.deepEqual(await strips(), [playing.id, ...fixed])
    assert.equal(await field(pilot), 0)
    assert.equal(await mixer.evaluate(el => el.edits.length), 0)
    await power.click()
    assert.equal(await field(pilot), 42)
    await power.click()

    // A reopened window may reuse its host. Forget the previous view and
    // choose the first source in the new scene even if the menu was All.
    await menu.selectOption('All')
    await bench.evaluate(async (el, key) => {
      const host = el.firstElementChild
      host.remove()
      host.patch({ [key]: 24 })
      await host.updateComplete
      el.append(host)
    }, first.sources[0])
    assert.equal(await menu.inputValue(), 'Active')
    assert.deepEqual(await strips(), [first.id, ...fixed])
    assert.equal(await selected(), first.id)

    // A new visit to the same settings starts at the current level.
    await bench.evaluate(el => el.mount(el.firstElementChild.base))
    assert.ok(await reveal(pilot))
    assert.equal(await field(pilot), 0)
    await power.click()
    assert.equal(await field(pilot), 37)
  } finally {
    await bench.evaluate(el => el.remove())
    if (viewport) await page.setViewportSize(viewport)
  }
}
