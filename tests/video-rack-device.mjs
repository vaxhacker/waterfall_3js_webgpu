import { toggleSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

export async function checkVideoRack(page) {
  await page.evaluate(() => {
    const { defaults, applyPatch, updateWindowStyle, palette } = window.model
    const rack = document.createElement('video-rack')
    rack.id = 'vr-test'
    rack.style.cssText =
      'position:fixed;inset:0 auto auto 0;width:904px;max-height:100dvh;overflow:auto;z-index:500'
    rack.pins = []
    rack.settings = { ...defaults, rackMix: 59, routes: { rackPitch: 2 } }
    updateWindowStyle(rack.style, { ...defaults, ...palette('Lagoon'), theme: 'Lagoon' })
    rack.edits = []
    rack.maps = []
    rack.monitors = 0
    rack.watchVideo = () => {
      rack.monitors++
      return () => rack.monitors--
    }
    rack.addEventListener('tune', ({ detail }) => {
      rack.edits.push(detail)
      rack.settings = applyPatch(rack.settings, detail)
    })
    rack.addEventListener('map-lfo', ({ detail }) => rack.maps.push(detail))
    rack.addEventListener('route-amount', ({ detail }) => {
      const { key, bit, lane } = detail
      rack.maps.push({ key, bit, lane })
      rack.settings = applyPatch(rack.settings, window.model.editMapping(rack.settings, detail))
    })
    document.body.append(rack)
  })
  const rack = page.locator('#vr-test')
  const get = (key) => rack.evaluate((el, k) => el.settings[k], key)
  try {
    const performance = rack.getByLabel('Rack performance', { exact: true })
    await performance.waitFor()
    assert.equal(await rack.evaluate((el) => el.edits.length), 0)
    assert.equal(await rack.evaluate((el) => el.monitors), 1)
    assert.equal(await rack.locator('flow-slider').count(), 15)
    const seed = rack.getByRole('textbox', { name: 'Rack seed' })
    assert.equal(await seed.inputValue(), String(await get('rackSeed')))
    assert.equal(await rack.getByRole('combobox').count(), 1)
    assert.equal(await rack.locator('patch-jack').count(), 18)
    assert.equal(await rack.locator('patch-cords svg g').count(), 6)
    assert.equal(await rack.locator('button[data-bit]').count(), 80)
    for (const width of [960, 800, 700, 616, 520, 400, 360, 320, 245]) {
      const items = await rack.evaluate((el, w) => {
        el.style.width = w + 'px'
        return [el, ...el.shadowRoot.querySelectorAll('section,header,.master,.rail,.sockets,flow-slider,.number-entry')]
          .filter((n) => n.scrollWidth > n.clientWidth + 1)
          .map((n) => n.outerHTML.slice(0, 60))
      }, width)
      assert.deepEqual(items, [], String(width))
    }
    await rack.evaluate((el) => (el.style.width = '904px'))
    await performance.selectOption('3')
    assert.equal(await get('rackVoice'), 3)
    assert.equal(await get('rackBypass'), false)
    assert.equal(await get('rackMix'), 59)
    const loop = await get('rackReturn')
    assert.equal(await get('rackWire'), 3)
    const loopJack = rack.getByRole('button', { name: 'Regeneration', exact: true })
    const waterJack = rack.getByRole('button', { name: 'Water key', exact: true })
    await loopJack.dragTo(waterJack)
    assert.equal(await get('rackWire'), 6)
    // In a scaled window the loose end must follow the pointer, even between jacks.
    await rack.evaluate(el => { el.style.transformOrigin = 'top left'; el.style.transform = 'scale(.75)' })
    const plug = await waterJack.boundingBox()
    const x = Math.round(plug.x + 96), y = Math.round(plug.y + 48)
    await page.mouse.move(plug.x + plug.width / 2, plug.y + plug.height / 2)
    await page.mouse.down()
    await page.mouse.move(x, y, { steps: 4 })
    const tip = await rack.locator('patch-cords svg .edge').last().evaluate(path => {
      const point = path.getPointAtLength(path.getTotalLength()).matrixTransform(path.getScreenCTM())
      return [point.x, point.y]
    })
    await page.mouse.up()
    await rack.evaluate(el => { el.style.transform = '' })
    assert.ok(Math.hypot(tip[0] - x, tip[1] - y) < 2, 'loose end follows the pointer')
    assert.equal(await get('rackWire'), 6)
    await waterJack.press('Enter')
    assert.equal(await get('rackWire'), 0)
    assert.equal(await rack.locator('patch-cords svg g').count(), 5)
    await waterJack.click()
    assert.equal(await get('rackWire'), 6)
    assert.equal(await get('rackReturn'), loop)
    await rack.getByRole('slider', { name: 'Loop gain', exact: true }).press('ArrowLeft')
    assert.equal(await get('rackReturn'), loop - 1)
    await rack.getByRole('button', { name: 'LFO C · Loop gain', exact: true }).click()
    const socket = rack.getByRole('button', { name: 'Sidechain · Loop gain', exact: true })
    await toggleSidechain(socket, 'rackReturn')
    assert.deepEqual(await rack.evaluate((e) => e.maps), [
      { key: 'rackReturn', bit: 4 },
      { key: 'rackReturn', bit: 16, lane: 8 },
    ])
    assert.deepEqual(await get('routes'), { rackPitch: 2, rackReturn: 16 })
    assert.equal((await get('chainLanes')).rackReturn, 8)
    await toggleSidechain(socket, 'rackReturn')
    assert.deepEqual(await get('routes'), { rackPitch: 2 })
    assert.equal(await get('rackReturn'), loop - 1)
    const hold = rack.getByRole('button', { name: 'Hold feedback frame' })
    await hold.click()
    assert.equal(await get('rackFreeze'), true)
    await rack.getByRole('switch', { name: 'Reprise power' }).click()
    assert.equal(await get('rackLoopOff'), true)
    await rack.getByRole('switch', { name: 'VideoRack power' }).click()
    assert.equal(await get('rackBypass'), true)
    await rack.getByRole('button', { name: 'Recall', exact: true }).click()
    assert.equal(await get('rackLoopOff'), false)
    assert.equal(await get('rackReturn'), loop)
    assert.equal(await get('rackFreeze'), false)
    assert.equal(await get('rackWire'), 3)
    await performance.selectOption('12')
    assert.equal(await get('rackRiftOff'), false)
    const lift = rack.getByRole('slider', { name: 'Beam lift' })
    const angle = () => lift.evaluate(el => getComputedStyle(el).getPropertyValue('--live-turn'))
    const initial = await angle()
    const original = await get('rackSeed')
    await rack.evaluate(el => { el.live = { ...el.settings, rackLift: 98, rackSeed: 93 } })
    assert.notEqual(await angle(), initial)
    assert.equal(await lift.inputValue(), '74')
    assert.equal(await seed.inputValue(), '93')
    await seed.focus()
    assert.equal(await seed.inputValue(), String(original))
    await seed.fill('241')
    await rack.evaluate(el => { el.live = undefined })
    assert.equal(await seed.inputValue(), '241')
    await seed.press('Escape')
    assert.equal(await seed.inputValue(), String(original))
    assert.equal(await get('rackSeed'), original)
    await rack.getByRole('switch', { name: 'RIFT power' }).click()
    assert.equal(await get('rackRiftOff'), true)
    assert.deepEqual(await get('routes'), { rackPitch: 2 })
    assert.equal(
      await rack.evaluate((el) => {
        el.remove()
        return el.monitors
      }),
      0
    )
  } finally {
    await rack.evaluateAll((items) => items.forEach((el) => { el.remove() }))
  }
}
