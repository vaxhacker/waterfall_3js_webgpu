import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

const bodies = ['sun', 'moon', 'planet', 'B', 'C', 'lunar']
const scenes = ['Hidden Sanctuary', 'The Dreaming Reef', 'Lunar Falls', 'Two Dawns at Longdendale']
const crowded = {
  moon: 4, planet: 8, sunBPower: 1, sunCPower: .9, lunarRadius: 11, moonSpeed: 0, orbitSpeed: 0,
  sun: 14, moonX: 14, longitude: 14, sunBAzimuth: 14, sunCAzimuth: 14, lunarAzimuth: 14,
  elevation: 14, moonY: 14, latitude: 14, sunBAlt: 14, sunCAlt: 14, lunarElevation: 14,
}
const number = text => parseFloat(text.replace('−', '-'))
const wrap = angle => ((angle % 360) + 540) % 360 - 180

/** One studio on a page of its own, with every edit and signal on record. */
async function mount(page, { scene = '', patch = {}, time = 41, running = false, width = 1100 } = {}) {
  await page.evaluate(({ scene, patch, time, running, width }) => {
    document.getElementById('orrery-test')?.remove()
    const { defaults, presets, preset, applyPatch, modulate } = window.model
    const index = presets.findIndex(p => p.name === scene)
    if (scene && index < 0) throw Error('No scene ' + scene)
    const el = document.createElement('orrery-studio')
    el.id = 'orrery-test'
    el.style.cssText = `position:fixed;left:0;top:0;width:min(${width}px,100vw);max-height:100dvh;overflow:auto;z-index:900`
    el.settings = { ...(scene ? preset(index) : defaults), ...patch }
    Object.assign(el, { pins: [], running, moment: time, reads: 0, writes: [], signals: [] })
    el.held = new Map()
    el.addEventListener('hold-setting', ({ detail: { key, hold } }) => {
      if (!hold.signal) return
      el.held.set(hold, key)
      hold.signal.addEventListener('abort', () => el.held.delete(hold), { once: true })
    })
    el.readTime = () => { el.reads++; return el.moment }
    // Where the oscillators have everything now. The app works it out for every frame.
    el.swing = () => { el.live = modulate(el.settings, el.moment) }
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = applyPatch(el.settings, detail)
      if (el.live) el.swing()
    })
    for (const type of ['pin-setting', 'map-lfo', 'route-amount', 'open-instrument', 'get-audio', 'toggle-audio'])
      el.addEventListener(type, ({ detail }) => el.signals.push([type, detail]))
    document.body.append(el)
  }, { scene, patch, time, running, width })
  const host = page.locator('#orrery-test')
  await host.locator('orrery-dial svg').first().waitFor()
  await page.waitForFunction(() => document.querySelector('#orrery-test').style.getPropertyValue('--u'))
  const dial = host.locator('orrery-dial'), bank = host.locator('setting-bank')
  const click = selector => host.locator(selector).first().click()
  const o = {
    host, dial, bank, click,
    button: name => host.getByRole('button', { name, exact: true }),
    body: id => dial.locator(`button.body[data-body="${id}"]`),
    view: id => click(`.nav button[data-id="${id}"]`),
    motion: () => click('.motion button'),
    pick: async id => {
      if (!await host.locator('.bodies').count()) await click('.title button')
      await click(`.bodies button[data-id="${id}"]`)
      await host.locator('.bodies').waitFor({ state: 'detached' })
    },
    preset: async name => {
      if (!await host.locator('.presets').count()) await click('.preset button')
      while (!await host.locator(`.presets button[data-id="${name}"]`).count()) await click('.presets [aria-label="Next page"]')
      await click(`.presets button[data-id="${name}"]`)
    },
    /** Bearing and altitude of the chosen body. */
    place: () => host.evaluate(async el => {
      await el.updateComplete
      return ['azimuth', 'altitude'].map(name => el.shadowRoot.querySelector(`[data-reading="${name}"]`).value)
    }),
    state: async () => (await host.locator('.place').innerText()).trim(),
    /** The lines under a reading, each as what moves the body and its button.
     * Before them where the body is now, when something swings it. */
    mover: of => host.locator(`.reading.${of}`).evaluate(async el => {
      await el.getRootNode().host.updateComplete
      const lines = [...el.querySelectorAll('moved-by')]
      await Promise.all(lines.map(line => line.updateComplete))
      const words = (root, ...parts) => parts.map(part => root.querySelector(part)?.textContent.trim()).filter(Boolean)
      return [...words(el, '.now'), ...lines.map(line => words(line.shadowRoot, 'p', 'button').join('|'))]
    }),
    /** The button that lets go of a body, or the one that holds the sky. */
    stopper: of => host.locator(`.reading.${of} moved-by`).last().getByRole('button'),
    holder: of => host.locator(`.reading.${of} moved-by`).first().getByRole('button'),
    foot: async () => (await host.locator('.foot').innerText()).replace(/\s+/g, ' ').trim(),
    held: () => host.evaluate(el => [...el.held].map(([hold, key]) => hold.moved ? key : 'pressed ' + key).sort()),
    read: key => host.evaluate((el, k) => el.settings[k], key),
    settings: () => host.evaluate(el => JSON.stringify(el.settings)),
    writes: () => host.evaluate(el => el.writes.splice(0)),
    signals: () => host.evaluate(el => el.signals.splice(0)),
    set: patch => host.evaluate((el, p) => { el.settings = { ...el.settings, ...p } }, patch),
    /** Move time and have the face look at it now, not at its next tick. */
    jump: time => host.evaluate(async (el, to) => {
      el.moment = to
      if (el.live) el.swing()
      for (const part of [el, el.shadowRoot.querySelector('orrery-dial')]) {
        part.requestUpdate()
        await part.updateComplete
      }
    }, time),
    day: () => host.locator('[data-reading="time"]').evaluate(el => el.value),
    /** The name of the control that has the keyboard. */
    focused: () => host.evaluate(async el => {
      await el.updateComplete
      let node = document.activeElement
      while (node.shadowRoot?.activeElement) node = node.shadowRoot.activeElement
      return node.getAttribute('aria-label') ?? node.textContent.trim()
    }),
  }
  o.places = async () => {
    const all = {}
    for (const id of bodies) {
      await o.pick(id)
      all[id] = [...await o.place(), await o.state()]
    }
    return all
  }
  return o
}
const center = async locator => {
  const { x, y, width, height } = await locator.boundingBox()
  return { x: x + width / 2, y: y + height / 2, width, height }
}

/** Drag a body by an angle around a point, or cancel with Escape. */
async function turn(page, handle, hub, degrees, cancel = false, pressed = () => {}) {
  const p = await center(handle)
  const x = p.x - hub.x, y = p.y - hub.y
  await page.mouse.move(p.x, p.y)
  await page.mouse.down()
  await pressed()
  const to = angle => {
    const a = angle * Math.PI / 180
    return { x: hub.x + x * Math.cos(a) - y * Math.sin(a), y: hub.y + y * Math.cos(a) + x * Math.sin(a) }
  }
  for (let i = 1; i <= 6; i++) {
    const at = to(i / 6 * degrees)
    await page.mouse.move(at.x, at.y)
  }
  const held = await center(handle), goal = to(degrees)
  if (cancel) await page.keyboard.press('Escape')
  await page.mouse.up()
  return Math.hypot(held.x - goal.x, held.y - goal.y)
}

export async function checkOrrery(page) {
  const size = page.viewportSize()
  await page.setViewportSize({ width: 1200, height: 800 })
  try {
    for (const check of [checkMotion, checkLinkedUndo, checkMovers, checkHand, checkOwnership, checkBankBinding, checkPages, checkReveal, checkDial, checkTouch, checkObservatory, checkClock, checkYearEnd, checkRouting, checkIdle, checkLayouts]) await check(page)
  } finally {
    await page.evaluate(() => document.getElementById('orrery-test')?.remove())
    await page.setViewportSize(size)
  }
  console.log('Orrery motion, movers, grip, pages, jumps, dial, touch, observatory, clock, routing, idle drawing and layouts passed')
}

/** Engaging and leaving orbits in the named scenes. */
async function checkMotion(page) {
  for (const scene of scenes) {
    const o = await mount(page, { scene })
    const before = await o.settings(), seen = await o.places()
    const anchor = await o.dial.boundingBox()
    assert.deepEqual(await o.writes(), [])
    await o.motion()
    assert.match(await o.foot(), /^In orbit\. Every body is where you left it\..*Undo$/, scene)
    assert.equal(await o.host.getByRole('switch', { name: 'In orbit' }).getAttribute('aria-checked'), 'true')
    assert.equal((await o.writes()).length, 1)
    await o.button('Undo').click()
    assert.equal(await o.settings(), before, scene + ' undo')
    assert.equal(await o.button('Undo').count(), 0)
    await o.motion()
    const after = await o.places()
    for (const id of bodies) if (seen[id][2] !== 'Not in the sky') for (const i of [0, 1])
      assert.ok(Math.abs(wrap(after[id][i] - seen[id][i])) < .06, `${scene} ${id} ${seen[id]} → ${after[id]}`)
    assert.deepEqual(await o.dial.boundingBox(), anchor, 'The dial stays put')
  }
  // Time has carried the orbits away, so leaving them says what moved.
  const o = await mount(page, { scene: 'Two Dawns at Longdendale' })
  await o.pick('B')
  const seen = await o.place()
  await o.motion()
  await o.set({ orreryRate: .01 })
  await o.jump(60)
  await o.motion()
  assert.match(await o.foot(), /^Manual\. .*Sun B moved \d+°/)
  assert.deepEqual(await o.place(), seen)
  // An edit from elsewhere retires the offer to undo.
  await o.set({ orreryEnabled: true })
  assert.equal(await o.button('Undo').count(), 0)
}

/** A sky preset can move a separate dial and give another arm a new pivot. */
async function checkLinkedUndo(page) {
  const octopus = { source: 'orreryLatitude', targets: [
    { key: 'mist', low: 0, high: 80, at: 75, home: 30, curve: 1 },
    { key: 'orreryHour', low: -60, high: 100, at: 50, home: 0, curve: 1 },
  ] }
  const patch = { octopus, orreryLatitude: 45, orreryHour: 50, mist: 30, orreryTide: 0 }
  const o = await mount(page, { patch })
  const before = JSON.parse(await o.settings())
  await o.preset('Totality')
  const applied = await o.read('octopus')
  assert.equal(await o.read('mist'), 20)
  assert.deepEqual(applied.targets[1], { ...octopus.targets[1], home: 73 })
  // The preset lists Tide but did not change it. Keep a later edit to it.
  await o.set({ orreryTide: .11 })
  await o.button('Undo').click()
  const [edit, undo] = await o.writes()
  assert.equal(edit.mist, undefined)
  assert.equal(undo.mist, 30)
  assert.deepEqual(undo.octopus, octopus)
  assert.deepEqual(JSON.parse(await o.settings()), { ...before, orreryTide: .11 })

  await o.preset('Totality')
  await o.set({ octopus: { ...applied, targets: [applied.targets[0], { ...applied.targets[1], high: 105 }] } })
  assert.equal(await o.button('Undo').count(), 0, 'a newer arm assignment retires the offer')

  // A different editor can write before Lit has removed the old button.
  const late = await mount(page, { patch })
  await late.preset('Totality')
  await late.writes()
  await late.host.evaluate(el => {
    el.settings = { ...el.settings, mist: 67 }
    el.shadowRoot.querySelector('.notice button').click()
  })
  assert.deepEqual(await late.writes(), [])
  assert.equal(await late.read('mist'), 67)
}

/** A number stands still where its body is set. The line below it names what
 * moves the body and brings it to rest in one press. */
async function checkMovers(page) {
  const near = (a, b) => assert.ok(Math.abs(wrap(a - b)) < .06, `${a} ≉ ${b}`)
  // Two oscillators swing the Sun around the bearing it is set to.
  const o = await mount(page, { scene: 'Hidden Sanctuary' })
  assert.deepEqual([await o.mover('azimuth'), await o.mover('altitude')], [[], []], 'Nothing moves it')
  const swings = async line => {
    await o.host.evaluate(el => el.swing())
    const set = await o.place(), seen = new Set()
    for (const time of [41, 42.3, 43.9]) {
      await o.jump(time)
      assert.deepEqual(await o.place(), set, 'The number stands still')
      const [now, ...lines] = await o.mover('azimuth')
      assert.match(now, /^→ [+−]?\d+°$/)
      assert.deepEqual(lines, [line])
      seen.add(now)
    }
    assert.equal(seen.size, 3)
    assert.deepEqual(await o.mover('altitude'), [])
    return set
  }
  await o.set({ routes: { sun: 3 } })
  const set = await swings('LFO A+B|Stop'), mapped = await o.settings()
  await o.stopper('azimuth').press('Enter')
  assert.deepEqual(await o.writes(), [{ routes: {} }])
  assert.deepEqual(await o.mover('azimuth'), [])
  assert.equal(await o.foot(), 'LFO A+B let go of Azimuth. Undo')
  assert.deepEqual(await o.place(), set)
  // The pressed button is gone. The keyboard goes to the way back, and then to the number.
  assert.equal(await o.focused(), 'Undo')
  await page.keyboard.press('Enter')
  assert.equal(await o.settings(), mapped)
  assert.match(await o.focused(), /^Edit value · Sun azimuth/)
  // A macro that is mapped itself swings the Sun as well.
  await o.set({ macroMap: [{ label: 'Dawn', targets: [{ key: 'sun', low: -40, high: 60, home: set[0], at: .5, curve: 1 }] }], routes: { macro1: 1 } })
  await swings('Dawn|Stop')
  // Stop releases this arm while the macro keeps moving the other arm.
  const source = 'octopusInput', feed = { key: source, low: 0, high: 100, home: 50, at: 50, curve: 1 }
  const sun = { ...feed, key: 'sun', low: -80, high: 80, home: set[0] }
  const mist = { ...feed, key: 'mist', home: await o.read('mist') }
  await o.set({ macroMap: [{ label: 'Dawn', targets: [feed] }], octopus: { source, targets: [sun, mist] } })
  await o.host.evaluate(el => el.swing())
  const linked = await o.settings()
  assert.equal((await o.mover('azimuth')).at(-1), 'Octopus|Stop')
  await o.writes()
  await o.stopper('azimuth').click()
  assert.deepEqual(await o.writes(), [{ octopus: { source, targets: [mist] } }])
  assert.deepEqual(await o.mover('azimuth'), [])
  assert.equal(await o.foot(), 'Octopus let go of Azimuth. Undo')
  await o.button('Undo').click()
  assert.equal(await o.settings(), linked)
  assert.equal((await o.mover('azimuth')).at(-1), 'Octopus|Stop')
  // A drifting planet carries its number along, and stays where it is stopped.
  const d = await mount(page, { scene: 'Lunar Falls', running: true, patch: { orbitSpeed: .4 } })
  await d.pick('planet')
  assert.deepEqual(await d.mover('azimuth'), ['Drifting|Stop'])
  const [from] = await d.place()
  await d.jump(60)
  const [to] = await d.place()
  assert.ok(Math.abs(wrap(to - from)) > 1, `${from} → ${to}`)
  // A bearing typed or stepped on the way is where the planet is now.
  await d.click('.azimuth drag-value button')
  await d.jump(60.4)
  await page.keyboard.type('30')
  await page.keyboard.press('Enter')
  near((await d.place())[0], 30)
  await page.keyboard.press('ArrowUp')
  near((await d.place())[0], 30.1)
  assert.deepEqual([...new Set((await d.writes()).flatMap(Object.keys))], ['longitude'])
  await d.stopper('azimuth').click()
  assert.match(await d.foot(), /holds here\. Undo$/)
  await d.jump(90)
  near((await d.place())[0], 30.1)
  assert.deepEqual(await d.mover('azimuth'), [])
  // One clock turns every orbit. It is held where it is and goes on from there.
  const b = await mount(page, { scene: 'Lunar Falls', running: true })
  await b.preset('Retrograde')
  const rate = await b.read('orreryRate')
  await b.jump(300)
  for (const of of ['azimuth', 'altitude']) assert.deepEqual(await b.mover(of), ['In orbit|Hold sky'])
  const held = await b.place()
  await b.holder('altitude').click()
  assert.equal(await b.read('orreryRate'), 0)
  await b.jump(400)
  for (const i of [0, 1]) near((await b.place())[i], held[i])
  for (const of of ['azimuth', 'altitude']) assert.deepEqual(await b.mover(of), ['Sky held|Resume'])
  await b.holder('azimuth').click()
  assert.equal(await b.read('orreryRate'), rate)
  for (const i of [0, 1]) near((await b.place())[i], held[i])
  // With a mapping in the orbits, one place holds the sky and starts it again,
  // to its lowest edge, and another lets go of the mapping and is empty after that.
  const routes = { orreryLatitude: 1 }
  await b.set({ routes })
  const hold = await center(b.holder('azimuth')), edge = hold.y + hold.height / 2 - .8
  for (const [y, wanted] of [[hold.y, 0], [hold.y, rate], [edge, 0], [edge, rate], [edge, 0]]) {
    await page.mouse.click(hold.x, y)
    assert.deepEqual([await b.read('orreryRate'), await b.read('routes')], [wanted, routes])
  }
  for (const of of ['azimuth', 'altitude']) {
    const [now, ...lines] = await b.mover(of)
    assert.match(now, /^→ [+−]?\d+°$/)
    assert.deepEqual(lines, ['Sky held|Resume', 'LFO A on Latitude|Stop'])
  }
  const stop = await center(b.stopper('azimuth'))
  await page.mouse.click(stop.x, stop.y)
  assert.equal(await b.foot(), 'LFO A let go of Latitude. Undo')
  assert.deepEqual([await b.read('orreryRate'), await b.read('routes')], [0, {}])
  const rest = await b.settings()
  await page.mouse.click(stop.x, stop.y)
  assert.equal(await b.settings(), rest)
}

/** A body and its number stay under the hand, whatever else moves the body. */
async function checkHand(page) {
  const run = (o, each) => o.host.evaluate((el, by) => { el.clockwork = setInterval(() => { el.moment += by; if (el.live) el.swing(); el.requestUpdate() }, 40) }, each)
  const rest = o => o.host.evaluate(el => clearInterval(el.clockwork))
  const o = await mount(page, { scene: 'Hidden Sanctuary', patch: { routes: { sun: 1 }, routeAmounts: { sun: { 1: .6 } } } })
  await o.host.evaluate(el => el.swing())
  const lag = await turn(page, o.body('sun'), await center(o.dial), -40, false, () => run(o, .15))
  assert.ok(lag < 2, `An oscillator pulls the Sun ${lag.toFixed(1)}px off the hand`)
  await rest(o)
  // The ring and the altitude grip start from where it is set as well.
  await o.set({ routes: { sun: 1, elevation: 1 } })
  await o.host.evaluate(el => el.swing())
  const from = await o.read('sun'), hub = await center(o.dial), r = hub.width * .42
  await page.mouse.move(hub.x, hub.y - r)
  await page.mouse.down()
  await page.mouse.move(hub.x + r, hub.y, { steps: 8 })
  assert.equal(await o.host.locator('.reading.azimuth[data-on]').count(), 1)
  assert.equal(await o.host.locator('.reading.altitude[data-on]').count(), 0)
  await page.mouse.up()
  assert.ok(Math.abs(wrap(await o.read('sun') - from - 90)) < 1, `The ring turned the Sun from ${from} to ${await o.read('sun')}`)
  await o.host.evaluate(el => { el.used = 'altitude' })
  const height = await o.read('elevation')
  await turn(page, o.dial.getByRole('slider', { name: 'Sun altitude' }), hub, -10)
  assert.ok(Math.abs(await o.read('elevation') - height - 10) < .3, `The grip raised the Sun from ${height} to ${await o.read('elevation')}`)
  // The number follows the hand from where the Sun is set, step by step.
  await run(o, .15)
  const start = await o.read('sun'), p = await center(o.host.locator('.azimuth drag-value')), read = []
  const look = async () => read.push(number(await o.host.locator('.azimuth drag-value').evaluate(async el => { await el.updateComplete; return el.text })))
  await page.mouse.move(p.x, p.y)
  await page.mouse.down()
  for (let i = 1; i <= 6; i++) {
    await page.mouse.move(p.x + i * 10, p.y)
    await page.waitForTimeout(40)
    await look()
  }
  await page.waitForTimeout(200)
  await look()
  await page.mouse.up()
  await look()
  await rest(o)
  for (const [i, value] of read.entries()) assert.ok(Math.abs(wrap(value - start - Math.min(6, i + 1) * 5)) < .2, `${start} → ${read}`)
  // Held in the hand on a drifting planet, a number stays where it was put.
  const d = await mount(page, { scene: 'Lunar Falls', running: true, patch: { orbitSpeed: 2 } })
  await d.pick('planet')
  await run(d, .1)
  const q = await center(d.host.locator('.azimuth drag-value'))
  await page.mouse.move(q.x, q.y)
  await page.mouse.down()
  await page.mouse.move(q.x + 50, q.y, { steps: 4 })
  await page.waitForTimeout(150)
  const [put] = await d.place(), stays = []
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(130)
    stays.push((await d.place())[0])
  }
  await page.mouse.up()
  await rest(d)
  for (const value of stays) assert.ok(Math.abs(wrap(value - put)) < 1, `${put} → ${stays}`)
}

/** A hand owns only the changed settings and only until its input ends. */
async function checkOwnership(page) {
  const o = await mount(page, { scene: 'Hidden Sanctuary', patch: { sun: 20, elevation: 26, orreryEnabled: false } })
  const az = o.host.locator('.azimuth drag-value'), button = az.locator('button')
  await o.body('sun').focus()
  await page.keyboard.down('ArrowRight')
  assert.deepEqual(await o.held(), ['sun'])
  assert.match(await o.dial.locator('#how').textContent(), /Manual hold/)
  await page.keyboard.press('Shift')
  assert.deepEqual(await o.held(), ['sun'])
  await page.keyboard.up('ArrowRight')
  assert.deepEqual(await o.held(), [])

  // The ring keeps the keyboard across a cut. Only a new press can turn it.
  const ring = await o.dial.locator('.ring').elementHandle()
  await ring.focus()
  await page.keyboard.down('ArrowRight')
  try {
    assert.deepEqual(await o.held(), ['sun'])
    await o.writes()
    await o.host.evaluate(el => { el.scene = {} })
    assert.ok(await ring.evaluate(input => input.isConnected && input.matches(':focus')))
    assert.deepEqual(await o.held(), [])
    await page.keyboard.down('ArrowRight')
    assert.deepEqual(await o.writes(), [])
  } finally { await page.keyboard.up('ArrowRight') }
  const sun = await o.read('sun')
  await page.keyboard.press('ArrowRight')
  assert.deepEqual(await o.writes(), [{ sun: Number((sun + .1).toFixed(1)) }])

  // A late native input on the same range cannot carry a drag into a new sky.
  const hub = await center(ring), r = hub.width * .44
  await ring.evaluate(input => input.addEventListener('pointerdown', e => { input.pointer = e.pointerId }, { once: true }))
  await page.mouse.move(hub.x, hub.y - r)
  await page.mouse.down()
  try {
    await page.mouse.move(hub.x + r, hub.y)
    assert.ok(await ring.evaluate(input => input.hasPointerCapture(input.pointer)))
    assert.deepEqual(await o.held(), ['sun'])
    await o.writes()
    await o.host.evaluate(el => {
      el.scene = {}
      el.settings = { ...el.settings, sun: 60 }
    })
    assert.deepEqual(await o.held(), [])
    assert.deepEqual(await ring.evaluate(input => {
      input.valueAsNumber = -90
      input.dispatchEvent(new Event('input', { bubbles: true }))
      return [input.isConnected, input.hasPointerCapture(input.pointer), Number(input.valueAsNumber.toFixed(3))]
    }), [true, false, 60])
    await page.mouse.move(hub.x, hub.y + r)
  } finally { await page.mouse.up() }
  assert.deepEqual(await o.writes(), [])
  await ring.dispose()

  await button.focus()
  await page.keyboard.down('ArrowRight')
  assert.deepEqual(await o.held(), ['sun'])
  assert.match(await button.getAttribute('aria-description'), /Manual hold/)
  await o.host.evaluate(el => { el.scene = {} })
  assert.deepEqual(await o.held(), [])
  await button.focus()
  await o.writes()
  await page.keyboard.down('ArrowRight')
  await page.keyboard.up('ArrowRight')
  assert.deepEqual(await o.writes(), [], 'A repeat cannot edit the next scene')

  const before = await o.read('sun'), p = await center(button)
  await page.mouse.move(p.x, p.y)
  await page.mouse.down()
  await page.mouse.move(p.x + 32, p.y)
  assert.deepEqual(await o.held(), ['sun'])
  assert.notEqual(await o.read('sun'), before)
  // A second hand moves another axis while the first is held.
  await o.body('sun').press('ArrowUp')
  const height = await o.read('elevation')
  assert.notEqual(height, 26)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.equal(await o.read('sun'), before)
  assert.equal(await o.read('elevation'), height)
  assert.deepEqual(await o.held(), [])

  // The stable capture host replaces selected text partway through a drag.
  // Folding the retained window must release its tracking callback too.
  for (const reason of ['fold', 'azimuth', 'altitude']) {
    const reading = reason === 'altitude' ? o.host.locator('[data-reading="altitude"]') : az
    await reading.locator('button').click()
    const input = reading.locator('input')
    await input.waitFor()
    const q = await center(input)
    await page.mouse.move(q.x, q.y)
    await page.mouse.down()
    try {
      await page.mouse.move(q.x + 32, q.y)
      assert.deepEqual(await o.held(), [reason === 'altitude' ? 'elevation' : 'sun'])
      await o.writes()
      await o.host.evaluate(async (el, reason) => {
        if (reason === 'fold') el.setAttribute('folded', '')
        else {
          el.scene = {}
          el.settings = { ...el.settings, sun: 71, elevation: 43 }
        }
        await el.updateComplete
        el.removeAttribute('folded')
      }, reason)
      assert.deepEqual(await o.held(), [])
      assert.ok(await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }))))
      await page.mouse.move(q.x + 80, q.y)
    } finally {
      await page.mouse.up()
    }
    assert.deepEqual(await o.writes(), [], reason)
    if (reason !== 'fold') assert.deepEqual(await Promise.all(['sun', 'elevation'].map(o.read)), [71, 43])
  }

  // Unlocking Moon phase replaces the active dial in the same visit.
  const moon = await mount(page, { patch: { moon: 4, moonPhase: 30, orreryEnabled: true, orreryPhaseLock: true } })
  assert.ok(await moon.host.evaluate(el => el.reveal('moonPhase')))
  const point = await center(moon.bank.locator('[data-setting="moonPhase"] round-meter'))
  await page.mouse.move(point.x, point.y)
  await page.mouse.down()
  try {
    await page.mouse.move(point.x + 32, point.y)
    assert.notEqual(await moon.read('moonPhase'), 30)
    assert.deepEqual(await moon.held(), ['moonPhase'])
    await moon.writes()
    await moon.set({ moonPhase: 81, orreryPhaseLock: false })
    assert.deepEqual(await moon.held(), [])
    await page.mouse.move(point.x + 59, point.y)
    await page.keyboard.press('Escape')
  } finally { await page.mouse.up() }
  assert.deepEqual(await moon.writes(), [])
  assert.deepEqual(await Promise.all(['moonPhase', 'orreryPhaseLock'].map(moon.read)), [81, false])
}

/** A different bank may use exactly the same label for another setting. */
async function checkBankBinding(page) {
  await page.evaluate(() => {
    const bank = document.createElement('setting-bank')
    bank.id = 'orrery-test'
    bank.style.cssText = 'position:fixed;left:40px;top:40px;width:180px;z-index:900'
    bank.banks = ['sun', 'moonX'].map(key => ({ title: key, entries: [{ key, label: 'Angle', note: '' }] }))
    bank.settings = { ...window.model.defaults, sun: 10, moonX: 20 }
    bank.addEventListener('tune', ({ detail }) => { bank.settings = { ...bank.settings, ...detail } })
    bank.addEventListener('pointerdown', e => { bank.pointer = e.pointerId })
    document.getElementById('orrery-test')?.remove()
    document.body.append(bank)
  })
  const bank = page.locator('#orrery-test'), meter = bank.locator('round-meter'), input = meter.locator('input')
  const angle = () => bank.evaluate(el => [el.settings.sun, el.settings.moonX])
  const change = index => bank.evaluate((el, i) => { el.bank = i }, index)
  await bank.locator('drag-value button').click()
  await bank.locator('drag-value input').fill('77')
  await change(1)
  await bank.locator('drag-value button').waitFor()
  assert.deepEqual(await angle(), [10, 20])
  await input.focus()
  await page.keyboard.down('ArrowRight')
  assert.match(await input.getAttribute('aria-description'), /Manual hold/)
  await change(0)
  await page.keyboard.up('ArrowRight')
  assert.equal(await meter.getAttribute('data-manual-hold'), null)

  const before = await angle(), { x, y } = await center(meter)
  const drag = async () => {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 30, y)
    assert.equal(await meter.getAttribute('data-manual-hold'), '')
  }
  await drag()
  const turn = await angle()
  assert.notDeepEqual(turn, before)
  await input.evaluate(el => {
    const pointerId = el.getRootNode().host.getRootNode().host.pointer
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      el.dispatchEvent(new PointerEvent(type, { pointerId: pointerId + 1, bubbles: true, composed: true }))
  })
  assert.deepEqual(await angle(), turn)
  assert.equal(await meter.getAttribute('data-manual-hold'), '')
  await input.evaluate(el => el.releasePointerCapture(el.getRootNode().host.getRootNode().host.pointer))
  await page.mouse.move(x + 40, y)
  await page.mouse.up()
  assert.deepEqual(await angle(), before, 'Unexpected capture loss cancels the drag')
  await drag()
  await change(1)
  await input.evaluate(el => {
    el.value = '.9'
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await page.mouse.move(x + 50, y)
  await page.mouse.up()
  assert.deepEqual(await angle(), turn, 'The old pointer cannot move the other angle')
  await drag()
  await bank.evaluate(el => { el.settings = { ...el.settings, moonX: 71 } })
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.mouse.up()
  assert.deepEqual(await angle(), [turn[0], 71], 'Cancellation preserves a newer edit')
  assert.equal(await meter.getAttribute('data-manual-hold'), null)
}

/** Every page opens in place, goes back three ways and writes nothing. */
async function checkPages(page) {
  const o = await mount(page, { patch: crowded })
  const before = await o.settings(), anchor = await o.dial.boundingBox()
  const at = () => o.host.locator('.face').getAttribute('data-page')
  await o.pick('moon')
  const pages = [['.title button', 'select'], ['.preset button', 'presets'], ['.fine button', 'mechanics'], ['.light button', 'light'], ['.guide button', 'guides']]
  for (const [button, name] of pages) {
    for (const back of ['same', 'escape', 'picture']) {
      await o.click(button)
      assert.equal(await at(), name)
      assert.deepEqual(await o.dial.boundingBox(), anchor)
      if (back === 'same') await o.click(button)
      else if (back === 'escape') await page.keyboard.press('Escape')
      else await page.mouse.click(anchor.x + anchor.width * .5, anchor.y + anchor.height * .8)
      assert.equal(await at(), 'home', `${name} back by ${back}`)
    }
  }
  // Escape goes up one level at a time, and is left alone at the top.
  await o.pick('planet')
  await o.click('.light button')
  assert.equal(await at(), 'index')
  await o.host.locator('.index').getByRole('button', { name: 'Rings', exact: true }).or(o.host.locator('.index').getByRole('button', { name: 'Next page' })).first().click()
  if (await at() === 'index') await o.host.locator('.index').getByRole('button', { name: 'Rings', exact: true }).click()
  assert.equal(await at(), 'light')
  await o.bank.locator('drag-value button').click()
  assert.equal(await o.host.locator('parameter-routes').count(), 1)
  await page.keyboard.press('Escape')
  for (const level of ['light', 'index', 'home']) {
    await o.host.locator('.face').evaluate(el => el.getRootNode().host.updateComplete)
    if (await at() !== level) await page.keyboard.press('Escape')
    assert.equal(await at(), level)
  }
  const heard = await page.evaluate(() => {
    let count = 0
    const hear = () => { count++ }
    addEventListener('keydown', hear)
    const el = document.querySelector('#orrery-test')
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }))
    removeEventListener('keydown', hear)
    return count
  })
  assert.equal(heard, 1)
  // Guides and events have a button of their own. A second press on a view does nothing.
  for (const [view, name, page] of [['orbit', 'Orbit guide', 'guides'], ['observatory', 'Sky grid', 'guides'], ['clock', 'Sky events', 'events']]) {
    for (let i = 0; i < 3; i++) {
      await o.view(view)
      assert.deepEqual([await at(), await o.dial.getAttribute('view')], ['home', view])
    }
    for (const wanted of [page, 'home']) {
      await o.button(name).click()
      assert.equal(await at(), wanted)
      assert.equal(await o.dial.evaluate(async el => { await el.updateComplete; return el.hasAttribute('guides') }), wanted === 'guides')
    }
  }
  assert.equal(await o.settings(), before)
  assert.deepEqual(await o.writes(), [])
  // The switch hides a body and shows it again at the size it had.
  await o.view('orbit')
  for (const id of bodies) {
    await o.pick(id)
    await o.click('.shown button')
    assert.equal(await o.state(), 'Not in the sky', id)
    await o.click('.shown button')
    assert.equal(await o.settings(), before, id)
  }
  // In the list a name chooses and closes. A switch does neither.
  await o.pick('sun')
  await o.click('.title button')
  for (const id of bodies) {
    const toggle = o.host.locator(`.bodies [data-switch="${id}"]`).getByRole('switch')
    for (const on of ['false', 'true']) {
      await toggle.click()
      assert.equal(await toggle.getAttribute('aria-checked'), on, id)
      assert.deepEqual([await at(), await o.host.locator('.title').evaluate(el => el.label)], ['select', 'Sun'])
    }
    assert.equal(await o.settings(), before, id)
  }
}

/** Every key the Orrery owns has one place, and a jump lands on it. */
async function checkReveal(page) {
  const o = await mount(page, { patch: crowded })
  const missed = await o.host.evaluate(async el => {
    const missed = []
    for (const [orreryEnabled, orreryPhaseLock] of [[false, true], [true, true], [true, false]]) {
      el.settings = { ...el.settings, orreryEnabled, orreryPhaseLock }
      await el.updateComplete
      for (const key of window.model.instruments.orrery.keys) {
        if (!await el.reveal(key)) { missed.push([key, orreryEnabled, orreryPhaseLock]); continue }
        let node = document.activeElement
        while (node.shadowRoot?.activeElement) node = node.shadowRoot.activeElement
        let reached
        for (let at = node; at && at !== el; at = at.parentElement ?? at.getRootNode().host) reached ??= at.dataset.setting
        // By hand each orbital dial waits behind the motion switch. In orbit
        // the hand-placed positions and phases have stand-ins.
        const waits = !orreryEnabled && key.startsWith('orrery') && !['orreryRate', 'orreryDay', 'orrerySpin', 'orreryTide'].includes(key)
        const wanted = waits ? ['orreryEnabled', key] : [key]
        if (!wanted.includes(reached) && !(orreryEnabled && !key.startsWith('orrery') && reached?.startsWith('orrery')
          || key === 'orreryShadow' && orreryPhaseLock && reached === 'orreryPhaseLock')) missed.push([key, reached, orreryEnabled, orreryPhaseLock])
      }
    }
    return [missed, el.writes]
  })
  assert.deepEqual(missed, [[], []])
}

/** The dial: every body, both kinds of motion, by pointer and by key. */
async function checkDial(page) {
  const own = { sun: ['sun'], moon: ['moonX'], planet: ['longitude'], B: ['sunBAzimuth'], C: ['sunCAzimuth'], lunar: ['lunarAzimuth'] }
  const orbital = { ...own, sun: ['orrerySeason', 'orreryBearing'], moon: ['orreryMoonMean'], planet: ['orreryPlanetMean'],
    B: ['sunBAzimuth', 'sunBAlt'], C: ['sunCAzimuth', 'sunCAlt'], lunar: ['lunarAzimuth', 'lunarElevation'] }
  for (const orbit of [false, true]) {
    const o = await mount(page, { patch: { ...crowded, ...(orbit ? { orreryEnabled: true, orreryDay: 1.1, sunBTrack: 1, sunCTrack: -.5,
      orreryLunarTrack: .8, orreryPlanetRadius: 4, orreryMoonRadius: 5 } : {}) } })
    const hub = await center(o.dial)
    for (const id of bodies) {
      const before = await o.settings()
      // A conjunction buries markers, so the list brings one to the top.
      await o.pick(id)
      assert.deepEqual(await o.writes(), [])
      const allowed = (orbit ? orbital : own)[id]
      const lag = await turn(page, o.body(id), hub, 30, true)
      assert.ok(lag < 2, `${id} trails the pointer by ${lag.toFixed(1)}px${orbit ? ' in orbit' : ''}`)
      const edits = await o.writes()
      const keys = [...new Set(edits.flatMap(Object.keys))]
      assert.ok(edits.length > 2 && keys.every(k => allowed.includes(k)), `${id}: ${keys}`)
      assert.equal(await o.settings(), before, id + ' escape')
      await o.body(id).press('ArrowRight')
      const [step] = await o.writes()
      assert.ok(Object.keys(step).every(k => allowed.includes(k)), id + ' key')
    }
  }
  // Any body follows the hand from the first drag, chosen or not, and a key
  // on it keeps the keyboard.
  const free = await mount(page, { patch: { ...crowded, moonX: 74, longitude: 134, sunBAzimuth: -166, sunCAzimuth: -106, lunarAzimuth: -46 } })
  const pool = await center(free.dial)
  for (const id of bodies) {
    const other = id === 'sun' ? 'moon' : 'sun'
    await free.pick(other)
    const lag = await turn(page, free.body(id), pool, 30)
    assert.ok(lag < 2, `${id} is let go ${lag.toFixed(1)}px behind the hand`)
    assert.equal(await free.body(id).getAttribute('aria-pressed'), 'true')
    await free.pick(other)
    await free.body(id).press('ArrowRight')
    await free.body(id).evaluate(el => el.getRootNode().host.updateComplete)
    assert.equal(await free.body(id).evaluate(el => el.matches(':focus')), true, id + ' keeps the keyboard')
  }
  // The enamel ring turns the chosen body. A press on it moves nothing.
  const o = await mount(page, { scene: 'Lunar Falls' })
  await o.pick('planet')
  const ring = o.dial.getByRole('slider', { name: /^Turn .*Earth/ }), hub = await center(ring), r = hub.width * .44
  const start = await o.read('longitude')
  await page.mouse.move(hub.x, hub.y - r)
  await page.mouse.down()
  assert.deepEqual(await o.writes(), [], 'The ring does not jump to a press')
  const box = await ring.boundingBox()
  await page.mouse.move(hub.x + r, hub.y, { steps: 8 })
  assert.ok(Math.abs(wrap(await o.read('longitude') - start - 90)) < 1)
  assert.deepEqual(await ring.boundingBox(), box, 'The hit target stays put while the trim sways')
  await page.keyboard.down('Shift')
  await page.mouse.move(hub.x, hub.y + r, { steps: 8 })
  await page.keyboard.up('Shift')
  await page.mouse.up()
  assert.ok(Math.abs(wrap(await o.read('longitude') - start - 99)) < 1)
  await page.mouse.move(hub.x - 100, hub.y)
  assert.ok(Math.abs(wrap(await o.read('longitude') - start - 99)) < 1)
  // The altitude has its own grip on the rim.
  await o.view('orbit')
  await o.click('[data-reading="altitude"] button')
  await page.keyboard.press('Enter')
  await o.host.evaluate(el => { el.used = 'altitude' })
  const grip = o.dial.getByRole('slider', { name: /altitude$/ }), height = await o.read('latitude'), away = await o.read('longitude')
  assert.ok(await turn(page, grip, hub, -10) < 2)
  assert.ok(Math.abs(await o.read('latitude') - height - 10) < .3)
  assert.equal(await o.read('longitude'), away)
  await grip.focus()
  await page.keyboard.down('ArrowRight')
  assert.deepEqual(await o.held(), ['latitude'])
  await page.keyboard.up('ArrowRight')
  assert.equal(await o.read('longitude'), away)
  await ring.focus()
  await page.keyboard.down('PageDown')
  assert.deepEqual(await o.held(), ['longitude'])
  await page.keyboard.up('PageDown')
  assert.deepEqual(await o.held(), [])
}

/** One finger on a body or the ring turns it. */
async function checkTouch(page) {
  const size = page.viewportSize()
  await page.setViewportSize({ width: 390, height: 844 })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  const swipe = async (from, to) => {
    const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    await send('touchStart', [from])
    for (let i = 1; i <= 8; i++) await send('touchMove', [{ x: from.x + (to.x - from.x) * i / 8, y: from.y + (to.y - from.y) * i / 8 }])
    await send('touchEnd', [])
  }
  try {
    const o = await mount(page, { scene: 'Lunar Falls' })
    await o.pick('planet')
    const hub = await center(o.dial), p = await center(o.body('planet')), start = await o.read('longitude')
    assert.ok(p.width >= 40)
    await swipe(p, { x: hub.x - (p.y - hub.y), y: hub.y + (p.x - hub.x) })
    const turned = wrap(await o.read('longitude') - start)
    assert.ok(Math.abs(turned - 90) < 2, `A finger turned the planet ${turned}°`)
    const before = await o.read('longitude'), r = hub.width * .42
    await swipe({ x: hub.x, y: hub.y - r }, { x: hub.x + r, y: hub.y })
    const wound = wrap(await o.read('longitude') - before)
    assert.ok(Math.abs(wound - 90) < 2, `A finger turned the ring ${wound}°`)
    assert.equal(await o.host.evaluate(el => el.scrollTop), 0)
  } finally {
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
    await cdp.detach()
    await page.setViewportSize(size)
  }
}

/** The horizon view, with a camera that looks straight at the falls. */
async function checkObservatory(page) {
  const o = await mount(page, { patch: { ...crowded, moonY: -35, longitude: -150, latitude: 40, sunCAzimuth: 20, sunCAlt: 60 } })
  await o.host.evaluate(el => {
    const f = 1 / Math.tan(25 * Math.PI / 180)
    el.rig = { camera: {
      matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] },
      projectionMatrix: { elements: [f / 1.6, 0, 0, 0, 0, f, 0, 0, 0, 0, -1, -1, 0, 0, -.2, 0] },
    } }
  })
  await o.view('observatory')
  const where = async id => { await o.pick(id); return o.state() }
  assert.match(await where('moon'), /^Below horizon/)
  assert.match(await where('planet'), /^Out of frame/)
  assert.match(await where('C'), /^Out of frame/)
  assert.match(await where('sun'), /^In frame/)
  // Turning the camera while time stands still redraws the brackets and the
  // state. The rig edits its matrices in place, so nothing announces it.
  const outline = () => o.dial.locator('.frame').getAttribute('d')
  const ahead = await outline()
  const look = angle => o.host.evaluate((el, a) => {
    const m = el.rig.camera.matrixWorld.elements
    m[0] = m[10] = Math.cos(a)
    m[2] = -Math.sin(a)
    m[8] = Math.sin(a)
  }, angle)
  await look(Math.PI)
  await o.host.locator('.place').getByText('Out of frame').waitFor()
  await page.waitForTimeout(250)
  assert.notEqual(await outline(), ahead)
  await look(0)
  await o.host.locator('.place').getByText('In frame').waitFor()
  await page.waitForTimeout(250)
  assert.equal(await outline(), ahead)
  assert.deepEqual(await o.writes(), [])
  const drag = async (id, dx, dy) => {
    const p = await center(o.body(id))
    await page.mouse.move(p.x, p.y)
    await page.mouse.down()
    await page.mouse.move(p.x + dx, p.y + dy, { steps: 5 })
    await page.mouse.up()
    const q = await center(o.body(id))
    return Math.hypot(q.x - p.x - dx, q.y - p.y - dy)
  }
  // Raise the Moon from under the ground to above the horizon.
  await o.pick('moon')
  assert.ok(await drag('moon', 40, -190) < 2)
  assert.doesNotMatch(await o.state(), /^Below/)
  assert.ok((await o.writes()).every(edit => Object.keys(edit).every(k => k === 'moonX' || k === 'moonY')))
  await o.body('moon').press('Shift+ArrowUp')
  assert.deepEqual(Object.keys((await o.writes())[0]), ['moonY'])
  // A press on the open sky puts the body there. In orbit it is for looking.
  const hub = await center(o.dial)
  await o.view('observatory')
  await page.mouse.click(hub.x - 60, hub.y - 120)
  const put = await center(o.body('moon'))
  assert.ok(Math.hypot(put.x - hub.x + 60, put.y - hub.y + 120) < 2)
  // The metal rim around the sky is no place for a body.
  await o.writes()
  const unit = hub.width / 720
  for (const [x, y] of [[0, -300], [210, -210], [-250, 180]]) {
    await page.mouse.click(hub.x + x * unit, hub.y + y * unit)
    await page.mouse.move(hub.x + x * unit, hub.y + y * unit)
    await page.mouse.down()
    await page.mouse.move(hub.x + x * unit / 2, hub.y + y * unit / 2, { steps: 4 })
    await page.mouse.up()
    assert.deepEqual(await o.writes(), [], `the rim at ${x}, ${y}`)
  }
  await o.motion()
  await o.writes()
  const p = await center(o.body('moon'))
  await drag('moon', 60, 30)
  await page.mouse.click(hub.x + 60, hub.y - 120)
  assert.deepEqual(await center(o.body('moon')), p)
  assert.deepEqual(await o.writes(), [])
}

/** Celestial time runs, reverses, holds and winds apart from the water. */
async function checkClock(page) {
  const o = await mount(page, { scene: 'Lunar Falls', running: true, patch: { moon: 4 } })
  await o.view('clock')
  // On Manual the clock stands still and says why. Nothing on it turns the orbits on.
  assert.match(await o.foot(), /^Sky paused\W+Set Motion to In orbit/)
  const face = o.dial.getByRole('slider', { name: 'Wind the celestial clock' }), middle = await center(face), reach = middle.width * .44
  await page.mouse.move(middle.x, middle.y - reach)
  await page.mouse.down()
  await page.mouse.move(middle.x + reach, middle.y, { steps: 8 })
  await page.mouse.up()
  for (const key of ['PageUp', 'ArrowRight', 'Home']) await face.press(key)
  await o.click('.events button')
  const controls = o.host.locator('transport-keys button, [data-reading="time"] button, fact-list button')
  assert.ok(await controls.count() > 6)
  for (const control of await controls.all()) assert.ok(await control.isDisabled())
  await page.keyboard.press('Escape')
  assert.deepEqual(await o.writes(), [])
  // A speed is kept for them. They start from the sky on show, at that speed.
  await o.button('Double speed').click()
  assert.deepEqual(await o.writes(), [{ orreryRate: .001 }])
  await o.motion()
  assert.match(await o.foot(), /^In orbit\./)
  assert.equal(await o.read('orreryRate'), .001)
  await o.preset('Earth clock')
  await o.jump(4000)
  await page.keyboard.press('Escape')
  const at = await o.day()
  const places = async () => {
    await o.view('orbit')
    const all = {}
    for (const id of ['sun', 'moon', 'planet']) { await o.pick(id); all[id] = await o.place() }
    await o.view('clock')
    return all
  }
  const sky = await places()
  // A new speed or direction continues from the sky on show.
  const [back, hold, play] = [0, 1, 2].map(i => o.host.locator('transport-keys button').nth(i))
  for (const [key, sign] of [[back, -1], [hold, 0], [play, 1], [o.button('Double speed'), 1], [o.button('Half speed'), 1]]) {
    await key.click()
    assert.equal(Math.sign(await o.read('orreryRate')), sign)
    assert.ok(Math.abs(await o.day() - at) < 1e-3, `${await o.day()} after ${at}`)
  }
  const again = await places()
  for (const id of Object.keys(sky)) for (const i of [0, 1]) assert.ok(Math.abs(wrap(again[id][i] - sky[id][i])) < .05, id)
  await back.click()
  assert.match(await o.foot(), /^Sky reverse .*Waterfall running$/)
  await o.jump(5000)
  assert.ok(await o.day() < at)
  await hold.click()
  assert.match(await o.foot(), /^Sky paused .*Waterfall running$/)
  // Wind by key and by pointer: one turn of the hand is one day.
  const ring = o.dial.getByRole('slider', { name: 'Wind the celestial clock' }), held = await o.day()
  await ring.press('PageUp')
  await ring.press('ArrowRight')
  assert.ok(Math.abs(await o.day() - held - 1 - 1 / 144) < 1e-3)
  await ring.press('ArrowLeft')
  await ring.press('PageDown')
  assert.ok(Math.abs(await o.day() - held) < 1e-3)
  const hub = await center(ring), r = hub.width * .44
  await page.mouse.move(hub.x, hub.y - r)
  await page.mouse.down()
  await page.mouse.move(hub.x + r, hub.y, { steps: 8 })
  await page.mouse.up()
  assert.ok(Math.abs(await o.day() - held - .25) < .005)
  await ring.press('Home')
  assert.equal(await o.day(), 0)
  // Type the hour.
  await page.keyboard.press('Escape')
  await o.click('[data-reading="time"] button')
  await o.host.getByLabel('Exact value · Celestial time').fill('18:30')
  await page.keyboard.press('Enter')
  assert.ok(Math.abs(await o.day() - 18.5 / 24) < 1e-4)
  // Events: jump there, see it, and step back over it.
  const fact = id => o.host.locator(`fact-list [data-fact="${id}"]`)
  await o.preset('Totality')
  assert.match(await fact('eclipse').innerText(), /Solar · 100\.0% covered/)
  await o.click('.events button')
  const step = async (id, way) => fact(id).getByRole('button').nth(way < 0 ? 0 : 1).click()
  await step('new', 1)
  assert.ok(Math.abs(await o.day() - 29.5) < .2, String(await o.day()))
  await step('full', 1)
  await page.keyboard.press('Escape')
  assert.match(await fact('phase').innerText(), /Full · 100%/)
  await o.click('.events button')
  await step('full', -1)
  await step('new', -1)
  assert.ok(Math.abs(await o.day()) < .01)
  await page.keyboard.press('Escape')
  // Each press goes on to the event after it, however the clock runs.
  await o.preset('Twin arcs')
  await o.click('.events button')
  for (const orreryRate of [.0005, 0, -.0005]) for (const way of [1, -1]) {
    await o.set({ orreryRate })
    const days = []
    for (let i = 0; i < 4; i++) {
      await step('new', way)
      days.push(await o.day())
    }
    assert.ok(days.every((day, i) => !i || way * (day - days[i - 1]) > 20), `${orreryRate} ${way}: ${days}`)
  }
  await page.keyboard.press('Escape')
  // The tide is the one that lifts the pool.
  await o.preset('Spring tide')
  await o.set({ orreryTide: .5, hardFloor: false })
  assert.match(await fact('tide').innerText(), /[+−]\d+\.\d cm$/)
  await o.set({ hardFloor: true })
  assert.match(await fact('tide').innerText(), /Hard floor$/)
}

/** After 365 days the count begins again. The sky goes on under the hand. */
async function checkYearEnd(page) {
  const patch = { orreryEnabled: true, orreryDay: 364.9, orreryRate: 0, orreryMoonRadius: 5, orreryPlanetRadius: 4 }
  const sky = async o => {
    const all = []
    await o.view('orbit')
    for (const id of ['sun', 'moon', 'planet']) { await o.pick(id); all.push(...await o.place()) }
    return all
  }
  // A clock that runs there by itself shows the same sky a quarter of a day later.
  const wanted = await sky(await mount(page, { patch: { ...patch, orreryRate: .1 }, time: 2.5 }))
  // A repeated key reaches the boundary on its second step. The extra
  // settings are part of that same hand and must all release on keyup.
  const clock = await mount(page, { patch: { ...patch, orreryDay: 363.9 }, time: 0 })
  await clock.view('clock')
  await clock.dial.locator('.ring').focus()
  await page.keyboard.down('PageUp')
  assert.deepEqual(await clock.held(), ['orreryDay'])
  await page.keyboard.down('PageUp')
  const keys = [...new Set((await clock.writes()).flatMap(Object.keys))].sort()
  assert.ok(keys.includes('orrerySeason'))
  assert.deepEqual(await clock.held(), keys)
  await page.keyboard.up('PageUp')
  assert.deepEqual(await clock.held(), [])
  for (const what of ['hand', 'number']) {
    const o = await mount(page, { patch, time: 0 })
    await o.view('clock')
    const before = await o.settings(), hub = await center(o.dial), r = hub.width * .42, number = await center(o.host.locator('.hour'))
    const pull = async () => {
      const [from, to] = what === 'hand' ? [[hub.x, hub.y - r], [hub.x + r, hub.y]] : [[number.x, number.y], [number.x + 80, number.y]]
      await page.mouse.move(...from)
      await page.mouse.down()
      await page.mouse.move(...to, { steps: 16 })
    }
    await pull()
    assert.deepEqual(await o.held(), [...new Set((await o.writes()).flatMap(Object.keys))].sort())
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.deepEqual(await o.held(), [])
    assert.equal(await o.settings(), before, what + ' escape')
    await pull()
    await page.mouse.up()
    assert.ok(Math.abs(await o.day()) < .2, `day ${await o.day()}`)
    for (const [i, angle] of (await sky(o)).entries()) assert.ok(Math.abs(wrap(angle - wanted[i])) < 2, `${what}: ${angle} is not ${wanted[i]}`)
    await o.view('clock')
    await o.writes()
    await pull()
    const changed = [...new Set((await o.writes()).flatMap(Object.keys))].sort()
    assert.ok(changed.length)
    assert.deepEqual(await o.held(), changed)
    await o.host.evaluate(el => { el.scene = {} })
    assert.deepEqual(await o.held(), [])
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.deepEqual(await o.writes(), [], what + ' releases the previous scene without rolling back')
  }
}

/** Exact entry, pins, oscillators and live values. */
async function checkRouting(page) {
  const o = await mount(page, { patch: { gravity: 1.62, planetType: 'Saturn', moonType: 'Earth' } })
  const exact = async (key, value) => {
    await o.host.evaluate((el, k) => el.reveal(k), key)
    await page.keyboard.press('Enter')
    const field = o.host.locator('drag-value input')
    await field.fill(String(value))
    await field.press('Enter')
    assert.equal(await o.read(key), value)
  }
  const use = async key => {
    await o.host.evaluate((el, k) => el.reveal(k), key)
    await page.keyboard.press('Enter')
    await o.host.locator('parameter-routes').waitFor()
  }
  await o.motion()
  await exact('orreryYear', 365.256363)
  await exact('orreryMoonMean', -17.25)
  await use('orreryMoonMean')
  const row = o.host.locator('parameter-routes')
  await row.getByRole('button', { name: /^Pin / }).click()
  await row.locator('button[data-bit="1"]').click()
  await checkSidechain(row.locator('button[data-bit="16"]'), 'orreryMoonMean')
  await exact('orreryRate', -.0017)
  await use('orreryTide')
  await row.locator('button[data-bit="4"]').click()
  assert.deepEqual(await o.signals(), [
    ['pin-setting', 'orreryMoonMean'], ['map-lfo', { key: 'orreryMoonMean', bit: 1 }],
    ['map-lfo', { key: 'orreryTide', bit: 4 }],
  ])
  await o.host.evaluate(el => {
    el.settings = { ...el.settings, routes: { orreryMoonMean: 1, orreryTide: 4 } }
    el.live = { ...el.settings, orreryMoonMean: 109.3, orreryTide: .13 }
  })
  assert.equal(await o.bank.locator('output.live').textContent(), '→ 0.13 m')
  await o.host.evaluate(el => el.reveal('orreryMoonMean'))
  assert.match(await o.bank.locator('output.live').textContent(), /^→ 109\.3/)
  assert.equal(await o.read('orreryMoonMean'), -17.25)
  // The ordinary popup sets the amount. Escape closes it and leaves the row.
  await use('orreryMoonMean')
  await row.locator('button[data-bit="1"]').click({ button: 'right' })
  await row.getByRole('slider', { name: /^LFO A amount/ }).fill('40')
  assert.deepEqual(await o.signals(), [['route-amount', { key: 'orreryMoonMean', bit: 1, amount: .4 }]])
  await page.keyboard.press('Escape')
  assert.deepEqual([await row.count(), await row.locator('.amount').count()], [1, 0])
  await o.host.evaluate(el => { el.live = undefined })
  // Phases align in one step.
  await o.preset('Totality')
  const align = async name => {
    await o.host.evaluate(el => el.reveal('orreryPhaseLock'))
    await o.bank.getByRole('button', { name: 'Move Moon to' }).click()
    await o.bank.getByRole('button', { name, exact: true }).click()
  }
  for (const [name, node] of [['Half moon', 90], ['Full moon', -180], ['New moon', 0]]) {
    await align(name)
    assert.equal(await o.read('orreryMoonNode'), node)
  }
  // Orbit presets keep the hand-placed sky and the look of each body.
  const kept = () => o.host.evaluate(el => ['sun', 'elevation', 'sunRadius', 'moonX', 'longitude', 'gravity', 'planetType', 'moonType',
    ...window.model.instruments.suno.keys].map(k => el.settings[k]))
  const held = await kept()
  for (const name of ['Twin arcs', 'Totality', 'Ring of fire', 'Copper moon', 'Spring tide', 'Earth clock', 'Titan clock', 'Europa clock', 'Retrograde']) {
    await o.preset(name)
    assert.equal(await o.host.locator('.preset').evaluate(el => el.label), name)
    assert.deepEqual(await kept(), held, name)
  }
  // A pace keeps the sky where it is.
  await o.pick('planet')
  const place = await o.place()
  await o.preset('Time lapse')
  assert.equal(Math.abs(await o.read('orreryRate')), .02)
  assert.ok(Math.abs(wrap((await o.place())[0] - place[0])) < .05)
  await o.motion()
  await o.host.evaluate(el => el.reveal('sunRadius'))
  await o.bank.getByRole('button', { name: 'Placements' }).click()
  while (!await o.bank.getByRole('button', { name: 'Last rays', exact: true }).count()) await o.bank.getByRole('button', { name: 'Next page' }).click()
  await o.bank.getByRole('button', { name: 'Last rays', exact: true }).click()
  assert.deepEqual(await Promise.all(['sun', 'elevation', 'sunRadius'].map(o.read)), [21, 7, 1])
  await o.signals()
  assert.equal(await o.host.locator('.light').count(), 0, 'the Sun has no local surface bank')
  await o.pick('moon')
  await o.button('Moon surface').click()
  assert.equal(await o.host.locator('.face').getAttribute('data-page'), 'light')
  assert.equal(await o.bank.count(), 1)
  assert.deepEqual(await o.signals(), [], 'opening a surface keeps the user in Orrery')
  for (const key of ['moonLight', 'moonShafts']) {
    assert.equal(await o.host.evaluate((el, field) => el.reveal(field), key), false, key)
  }
  // On Manual a pace is kept until the orbits are switched on.
  const hand = await mount(page, { scene: 'Lunar Falls' })
  await hand.preset('Time lapse')
  assert.deepEqual(await hand.writes(), [{ orreryRate: .02 }])
  assert.equal(await hand.button('Undo').count(), 0)
  await hand.motion()
  assert.equal(await hand.read('orreryRate'), .02)
}

/** Nothing redraws at rest. The trim sways only after a gesture. */
async function checkIdle(page) {
  // Count changes to anything drawn, in every view.
  const quiet = async (o, ms = 420) => {
    await page.waitForTimeout(350)
    return o.host.evaluate(async (el, wait) => {
      let count = 0
      const watch = new MutationObserver(list => { count += list.length })
      const roots = [el.shadowRoot, ...[...el.shadowRoot.querySelectorAll('*')].map(n => n.shadowRoot).filter(Boolean)]
      for (const root of roots) watch.observe(root, { subtree: true, childList: true, attributes: true, characterData: true })
      await new Promise(done => setTimeout(done, wait))
      watch.disconnect()
      return count
    }, ms)
  }
  const o = await mount(page, { scene: 'Hidden Sanctuary', running: true, patch: { moonSpeed: 0, orbitSpeed: 0 } })
  for (const view of ['observatory', 'clock', 'orbit']) {
    await o.view(view)
    assert.equal(await quiet(o), 0, view + ' by hand')
  }
  await o.preset('Totality')
  assert.equal(await quiet(o), 0, 'held orbit')
  await o.preset('Twin arcs')
  await o.host.evaluate(el => { el.clockwork = setInterval(() => { el.moment += .1 }, 100) })
  assert.ok(await quiet(o) > 0, 'a running orbit moves')
  await o.host.evaluate(el => { el.style.display = 'none' })
  await page.waitForTimeout(250)
  const reads = await o.host.evaluate(el => el.reads)
  await page.waitForTimeout(250)
  assert.equal(await o.host.evaluate(el => el.reads), reads, 'a hidden window reads no time')
  await o.host.evaluate(el => { clearInterval(el.clockwork) })

  const sway = async () => {
    const p = await mount(page, { scene: 'Lunar Falls' })
    await p.pick('planet')
    await p.dial.evaluate(el => {
      el.swings = 0
      new MutationObserver(list => { el.swings += list.length }).observe(el.shadowRoot.querySelector('.trim'), { attributes: true })
    })
    await p.body('planet').press('ArrowRight')
    await page.waitForTimeout(100)
    const moved = await p.dial.evaluate(el => el.swings)
    await page.waitForFunction(() => !document.querySelector('#orrery-test').shadowRoot.querySelector('orrery-dial').settle.moving)
    assert.match(await p.dial.locator('.trim').getAttribute('transform') ?? 'rotate(0)', /^rotate\(-?0(\.0+)?\)$/)
    assert.equal(await quiet(p), 0, 'the trim comes to rest')
    return moved
  }
  assert.ok(await sway() > 0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await sway(), 0, 'reduced motion has no sway')
  await page.emulateMedia({ reducedMotion: null })
}

/** One picture at every size: nothing cut off, nothing over the falls. */
async function checkLayouts(page) {
  // The Sun is chosen, held in its orbit and swung by every oscillator.
  const o = await mount(page, { patch: { ...crowded, orreryEnabled: true, orreryPlanetRadius: 4, orreryMoonRadius: 5, orreryRate: 0, routes: { orreryTilt: 15 }, orrerySeason: 60 } })
  assert.deepEqual((await o.mover('altitude')).slice(-2), ['Sky held|Resume', 'LFO A+B+C+D on Axial tilt|Stop'])
  for (const [width, height] of [[1200, 800], [1024, 768], [844, 390], [768, 1024], [390, 844], [320, 640]]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(120)
    const small = width < 760
    let anchor
    for (const view of ['orbit', 'observatory', 'clock']) {
      const home = async () => { if (await o.host.locator('.presets').count()) await page.keyboard.press('Escape'); await o.view(view) }
      const steps = view === 'clock' ? ['', '.events button', '.fine button', '.speed drag-value button'] : ['', '.title button', '.fine button', '.light button', '.guide button', '.preset button', '.azimuth drag-value button']
      for (const step of steps) {
        await home()
        if (step === '.light button') await o.pick('moon')
        if (step) await o.click(step)
        const found = await o.host.evaluate(el => {
          const root = el.shadowRoot, face = root.querySelector('.face').getBoundingClientRect(), dial = root.querySelector('orrery-dial').getBoundingClientRect()
          const out = [], hub = [dial.x + dial.width / 2, dial.y + dial.height / 2], inner = dial.width * 278 / 720
          const walk = node => {
            for (const n of node.querySelectorAll('*')) {
              if (n.closest('svg') || n.closest('scene-glass, orrery-dial, .said')) continue
              const r = n.getBoundingClientRect(), text = [...n.childNodes].some(c => c.nodeType === 3 && c.data.trim())
              if (r.width && (r.right > face.right + .5 || r.left < face.left - .5 || r.bottom > face.bottom + .5)) out.push(`${n.localName}.${n.className} leaves the face`)
              // Nothing written on the falls.
              if (text && r.width) {
                const x = Math.max(r.left, Math.min(hub[0], r.right)), y = Math.max(r.top, Math.min(hub[1], r.bottom))
                if (Math.hypot(x - hub[0], y - hub[1]) < inner) out.push(`${n.localName}.${n.className} covers the falls`)
              }
              if (n.localName === 'p' && (n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1)) out.push(`${n.textContent} is cut`)
              if (n.shadowRoot) walk(n.shadowRoot)
            }
          }
          walk(root)
          if (el.compact) {
            const button = selector => root.querySelector(selector)?.shadowRoot.querySelector('button')?.getBoundingClientRect()
            for (const [upper, lower] of [['.motion', '.nav'], ['.preset', '.light'], ['.fine', '.guide']]) {
              const a = button(upper), b = button(lower)
              if (a?.height && b?.height && a.bottom > b.top + .5) out.push(`${upper} overlaps ${lower}`)
            }
          }
          return { out: out.slice(0, 6), place: [dial.x - face.x, dial.y - face.y, dial.width].map(Math.round), compact: el.compact, wide: el.scrollWidth > el.clientWidth + 1 }
        })
        if (step === '.light button') {
          await home()
          await o.pick('sun')
        }
        anchor ??= found.place
        assert.deepEqual([found.out, found.place, found.compact, found.wide], [[], anchor, small, false], `${view} ${step} at ${width}`)
      }
      if ([1200, 390].includes(width)) await o.host.screenshot({ path: `.cache/orrery-${view}-${width}.png` })
    }
  }
}
