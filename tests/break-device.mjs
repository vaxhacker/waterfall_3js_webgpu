import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'

async function checkRivetSamples() {
  const path = 'audio/rivet-kits.wav'
  const bytes = (await readFile('packages/waterfall-core/public/' + path)).toString('base64')
  const files = JSON.parse(await readFile('dist/site.json', 'utf8'))
  assert.ok(files.includes(path))
  assert.ok(!files.includes('audio/night-glass.mp3'))
  assert.ok(!files.includes('audio/marsh-radio.mp3'))
  assert.ok(!(await readFile('dist/index.html', 'utf8')).includes(path))
  assert.ok((await readFile('dist/offline.html', 'utf8')).includes('data:audio/wav;base64,' + bytes))
}

// Isolate Classic's kick on the real Drums strip. The second kick falls
// on beat 3. The first note in bar 2 must retain its original level.
async function checkSound(page, host) {
  // Keep the water on procedural fallback. Only explicit kit choices need the tape.
  const block = route => route.fulfill({ status: 204 })
  await page.route('**/audio/*.wav', block)
  const tape = '**/audio/rivet-kits.wav'
  const load = route => route.fulfill({ path: 'packages/waterfall-core/public/audio/rivet-kits.wav', contentType: 'audio/wav' })
  await page.route(tape, load)
  try {
    await host.evaluate(el => {
      el.settings = {
        ...window.model.defaults, audioTempo: 120, audioSwing: 0, audioBeat: 28,
        audioBreaks: 0, audioBreakSnare: 0, audioBreakHats: 0, audioBreakDecay: .5,
        audioMixDrumsSolo: 1, audioTapeBLevel: -60, audioResponse: 0, audioDrops: 0,
        audioField: 0, audioRoar: 0, audioSpray: 0,
      }
    })
    const render = (patch = {}, rate = 32000) => host.evaluate(async (el, { patch, rate }) => {
      const ctx = new OfflineAudioContext(2, rate * 2.4, rate)
      const studio = window.model.createStudio(ctx)
      try {
        const s = { ...el.settings, ...patch }
        studio.update(17, 0, s, 0)
        await studio.ready
        for (let t = .04; t < 2.4; t += .04) studio.schedule(t)
        const sound = await ctx.startRendering()
        const left = sound.getChannelData(0), right = sound.getChannelData(1)
        function peak(start = 0, end = 2.4) {
          let highest = 0
          for (let i = Math.floor(start * rate); i < Math.floor(end * rate); i++)
            highest = Math.max(highest, Math.abs(left[i]), Math.abs(right[i]))
          return highest
        }
        studio.silence()
        const silent = studio.readStep() < 0 && studio.meterLevels('Drums').every(level => level === 0)
        return {
          peak: peak(), third: peak(1.25, 1.45), fifth: peak(2, 2.2), silent,
          straight: peak(1.376, 1.43), swung: peak(1.44, 1.52), fast: peak(.83, 1),
        }
      } finally { studio.close() }
    }, { patch, rate })
    const velocity = host.getByRole('slider', { name: 'Beat 3 velocity' })
    const original = await render()
    assert.ok(original.peak > .04 && original.peak < .5 && original.silent)
    // Separate Web Audio renders can differ at the last few float bits.
    const samePeaks = (a, b) => {
      for (const key of ['peak', 'third', 'fifth', 'fast', 'straight', 'swung'])
        assert.ok(Math.abs(a[key] - b[key]) < 1e-5, key)
    }
    samePeaks(await render(), original)
    for (const audioBreakKit of [1, 2]) {
      const kit = { audioBreakKit }
      const sample = await render(kit)
      assert.ok(sample.third > .001 && sample.peak < 1 && sample.silent)
      assert.ok(Math.abs(sample.third - original.third) > 1e-5, 'sample replaces the synth kick')
      assert.equal((await render({ ...kit, audioBreakVelocity3: 0 })).third, 0)
      assert.equal((await render({ ...kit, audioMixDrumsMute: 1 })).peak, 0)
    }
    await velocity.focus()
    await host.getByRole('button', { name: 'Edit value · Beat 3 velocity' }).click()
    const input = host.getByLabel('Exact value · Beat 3 velocity')
    await input.fill('50')
    await input.press('Enter')
    const soft = await render()
    await velocity.press('Home')
    const silent = await render()
    assert.ok(soft.third > original.third * .42 && soft.third < original.third * .65)
    assert.equal(silent.third, 0)
    for (const take of [soft, silent]) assert.ok(Math.abs(take.fifth - original.fifth) < 1e-6)
    await velocity.press('End')
    assert.ok((await render()).third > original.third)
    const swung = await render({ audioBreakShift: 1, audioSwing: 50 })
    assert.ok(swung.straight < 1e-6 && swung.swung > .03)
    assert.ok(original.fast < 1e-6 && (await render({ audioTempo: 180 })).fast > .03)
    assert.equal((await render({ audioBeat: 0 })).peak, 0)
    assert.equal((await render({ audioMixDrumsMute: 1 })).peak, 0)
    const wood = await render({ audioBeat: 0, audioPulse: 72 })
    assert.ok(wood.peak > .01)
    samePeaks(await render({ audioBeat: 0, audioPulse: 72, audioBreakVelocity3: 0 }), wood)
    const dense = await render({
      audioBeat: 100, audioPulse: 100, audioTempo: 200, audioBreakPattern: 5,
      audioBreakKick: 120, audioBreakSnare: 120, audioBreakHats: 120,
      audioBreaks: 100, audioBreakRate: 2, audioBreakDecay: 2.2, audioBreakGhost: 100,
    }, 48000)
    assert.ok(dense.silent && dense.peak > .1 && dense.peak < 1)
    console.log('Rivet kick peaks at 0 / 50 / 100% velocity', silent.third, soft.third, original.third,
      'independent Wood peak', wood.peak, 'full kit peak', dense.peak)
  } finally {
    await page.unroute(tape, load)
    await page.unroute('**/audio/*.wav', block)
  }
}

async function checkLayout(host, pictures) {
  const page = host.page()
  const viewport = page.viewportSize()
  if (pictures) await mkdir('.cache/rivet', { recursive: true })
  try {
    const problems = await host.evaluate(async el => {
      const root = el.shadowRoot
      const velocities = root.querySelector('break-velocity')
      const chart = root.querySelector('break-roll')
      const selected = velocities.shadowRoot.querySelector('input')
      const paths = [
        ...root.querySelectorAll('.case,header,footer,.clock,.brand,preset-picker,.device-choice,.bank,flow-slider,.number-entry,parameter-routes'),
        ...velocities.shadowRoot.querySelectorAll('.face,.bank,.numbers,.detail,.amount,parameter-routes'),
        ...chart.shadowRoot.querySelectorAll('.row'),
      ]
      const errors = []
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const width of [1060, 900, 800, 750, 700, 650, 634, 633, 551, 490, 390, 367, 354, 330, 320, 292, 270, 245]) {
          el.style.width = `${width}px`
          if (width >= 750 && el.clientHeight > 620) errors.push([theme, width, 'height', el.clientHeight])
          for (const target of [el, ...paths]) {
            if (target.scrollWidth > target.clientWidth + 1) errors.push([
              theme, width, target.param || target.className || target.localName,
              target.scrollWidth, target.clientWidth,
            ])
          }
          const kick = chart.shadowRoot.querySelector('.lane0 .slot')
          const a = selected.getBoundingClientRect(), b = kick.getBoundingClientRect()
          if (Math.abs(a.x - b.x) > 2) errors.push([theme, width, 'alignment', a.x, b.x])
        }
      }
      return errors
    })
    assert.deepEqual(problems, [])
    if (pictures) {
      await page.setViewportSize({ width: 1200, height: 1550 })
      for (const width of [1060, 900, 650, 390, 320, 270, 245]) {
        await host.evaluate((el, width) => {
          el.style.width = `${width}px`
          el.theme([650, 245].includes(width) ? 'Windows 3.11' : 'Lagoon')
        }, width)
        await host.screenshot({ path: `.cache/rivet/${width}.png` })
      }
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport)
    await host.evaluate(el => { el.style.width = '900px'; el.theme('Lagoon') })
  }
}

async function checkPaint(host) {
  const page = host.page()
  const area = host.locator('break-velocity .bank')
  const velocity = n => host.getByRole('slider', { name: `Beat ${n} velocity`, exact: true })
  const all = () => host.locator('break-velocity input[type=range]').evaluateAll(nodes => nodes.map(n => n.valueAsNumber))
  const initial = await all()
  const undo = host.getByRole('button', { name: 'Undo velocity change' })
  const box = await area.boundingBox()
  const x = n => box.x + box.width * (n - .5) / 8
  const y = v => box.y + box.height - 8 - v * (box.height - 16) / 125
  // Grab near the top edge of the cap. A one-pixel drag should remain small.
  await page.mouse.move(x(1), y(initial[0]) - 6)
  await page.mouse.down()
  await page.mouse.move(x(1), y(initial[0]) - 5)
  await page.mouse.up()
  assert.ok(Math.abs((await all())[0] - initial[0]) <= 3)
  await undo.click()
  await host.locator('break-velocity .numbers label').nth(3).click()
  assert.deepEqual(await all(), initial)
  assert.ok(await velocity(4).evaluate(el => el.matches(':focus')))
  await page.mouse.move(x(1), y(20))
  await page.mouse.down()
  await page.mouse.move(x(8), y(118))
  const lit = area.locator('.track[data-manual-hold]')
  const moved = (await all()).filter((v, i) => v !== initial[i]).length
  assert.ok(moved >= 7)
  assert.equal(await lit.count(), moved)
  await page.mouse.up()
  assert.equal(await lit.count(), 0)
  const line = await all()
  assert.ok(line[0] <= 22 && line[7] >= 115)
  assert.ok(line.slice(1).every((v, i) => v - line[i] >= 12 && v - line[i] <= 16), line)
  await undo.click()
  assert.deepEqual(await all(), initial)
  // Simulate a coalesced swipe. Only pointerup delivers the last position.
  await page.mouse.move(x(1), y(17))
  await page.mouse.down()
  await velocity(1).evaluate(input => {
    const skip = e => e.stopImmediatePropagation()
    input.addEventListener('pointermove', skip, true)
    input.addEventListener('pointerup', () => input.removeEventListener('pointermove', skip, true), { once: true })
  })
  await page.mouse.move(x(5), y(67))
  await page.mouse.up()
  const fast = await all()
  assert.ok(Math.abs(fast[4] - 67) <= 2 && fast[2] > fast[1] && fast[3] > fast[2], fast)
  assert.deepEqual(fast.slice(5), initial.slice(5))
  assert.equal(await lit.count(), 0)
  await undo.click()
  assert.deepEqual(await all(), initial)
  await page.mouse.move(x(6), y(3))
  await page.mouse.down()
  await page.mouse.move(x(2), y(45), { steps: 8 })
  assert.notDeepEqual(await all(), initial)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.deepEqual(await all(), initial)
  await page.mouse.move(x(2), y(13))
  await page.mouse.down()
  await page.mouse.move(x(5), y(42))
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.mouse.up()
  assert.deepEqual(await all(), initial)
  await page.mouse.move(x(2), y(13))
  await page.mouse.down()
  await page.mouse.move(x(5), y(42))
  await host.evaluate(el => { el.scene = {} })
  const afterCut = await all()
  await page.mouse.move(x(8), y(110))
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.deepEqual(await all(), afterCut, 'neither stroke nor cancellation edits a new scene')
  assert.ok(await undo.isDisabled())
  const restore = () => host.evaluate((el, values) => {
    const patch = Object.fromEntries(values.map((v, i) => ['audioBreakVelocity' + (i + 1), v]))
    el.settings = { ...el.settings, ...patch }
  }, initial)
  await restore()
  // A second editor replaces one painted beat and one untouched beat.
  // A return pass through that column must leave the replacement alone.
  for (const cancel of [true, false]) {
    await page.mouse.move(x(2), y(10))
    await page.mouse.down()
    await page.mouse.move(x(5), y(35))
    const painted = await all()
    await velocity(2).evaluate(input => {
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
        input.dispatchEvent(new PointerEvent(type, { pointerId: 1234, bubbles: true, composed: true }))
    })
    await host.evaluate(el => {
      el.settings = { ...el.settings, audioBreakVelocity3: 119, audioBreakVelocity8: 13 }
    })
    await page.mouse.move(x(2), y(70))
    const continued = await all()
    assert.notEqual(continued[1], painted[1])
    assert.equal(continued[2], 119)
    if (cancel) await page.keyboard.press('Escape')
    await page.mouse.up()
    if (!cancel) await undo.click()
    const expected = [...initial]
    expected[2] = 119
    expected[7] = 13
    assert.deepEqual(await all(), expected)
    const rolled = await host.evaluate(el => Object.keys(el.writes.at(-1)))
    assert.ok(rolled.includes('audioBreakVelocity2') && !rolled.includes('audioBreakVelocity3') &&
      !rolled.includes('audioBreakVelocity8'))
    assert.equal(await host.locator('break-velocity [data-manual-hold]').count(), 0)
    await restore()
  }

  // Beat 2 drives an arm in a different editor. Keep a hand on that
  // arm during a stroke. Escape and Undo restore the old pivot only.
  await host.evaluate(el => {
    el.originalKit = el.settings
    const target = { key: 'mist', low: 0, home: 60, high: 100, at: 80, curve: 1 }
    el.settings = { ...el.settings, audioBreakVelocity2: 100, mist: 60,
      octopus: { source: 'audioBreakVelocity2', targets: [target] } }
  })
  for (const cancel of [true, false]) {
    await host.evaluate(el => { el.held = new Map([['mist', { valueIn: () => 83 }]]) })
    await page.mouse.move(x(2), y(30))
    await page.mouse.down()
    await page.mouse.move(x(5), y(35))
    assert.notEqual(await host.evaluate(el => el.settings.octopus.targets[0].at), 80)
    await host.evaluate(el => { el.held = undefined })
    if (cancel) await page.keyboard.press('Escape')
    await page.mouse.up()
    if (!cancel) await undo.click()
    assert.deepEqual(await host.evaluate(el => [el.settings.audioBreakVelocity2, el.settings.mist,
      el.settings.octopus.targets[0].at, 'mist' in el.writes.at(-1)]), [100, 60, 80, false])
  }
  // A new arm edit conflicts with beat 2, but not with beat 5.
  await page.mouse.move(x(2), y(31))
  await page.mouse.down()
  await page.mouse.move(x(5), y(35))
  await page.mouse.up()
  const drivenBeat = (await all())[1]
  await host.evaluate(el => { el.settings = window.model.applyPatch(el.settings, { mist: 27 }) })
  await undo.click()
  assert.deepEqual(await host.evaluate(el => [el.settings.audioBreakVelocity2, el.settings.audioBreakVelocity5,
    el.settings.mist, 'octopus' in el.writes.at(-1)]), [drivenBeat, initial[4], 27, false])
  await host.evaluate(el => {
    el.settings = el.originalKit
    delete el.originalKit
  })

  // A pattern swap within the visit changes ownership even if the new
  // pattern happens to have exactly the last values written by the hand.
  const oldPattern = await host.evaluate(el => el.settings.audioBreakPattern)
  await page.mouse.move(x(2), y(10))
  await page.mouse.down()
  await page.mouse.move(x(5), y(35))
  const painted = await all()
  const heldInput = await velocity(2).elementHandle()
  await host.evaluate(el => { el.settings = { ...el.settings, audioBreakPattern: 0 } })
  assert.ok(await heldInput.evaluate(input => input.isConnected && input.matches(':focus')))
  assert.equal(await lit.count(), 0)
  await heldInput.dispose()
  await page.mouse.move(x(8), y(110))
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.deepEqual(await all(), painted)
  assert.ok(await undo.isDisabled())
  await host.evaluate((el, audioBreakPattern) => { el.settings = { ...el.settings, audioBreakPattern } }, oldPattern)
  await restore()

  await velocity(4).focus()
  await page.keyboard.down('ArrowUp')
  await host.evaluate(el => { el.scene = {} })
  const stale = await velocity(4).evaluate(input => {
    const repeat = new KeyboardEvent('keydown', { key: 'ArrowUp', repeat: true, cancelable: true, bubbles: true })
    input.dispatchEvent(repeat)
    return [repeat.defaultPrevented, input.hasAttribute('data-manual-hold')]
  })
  await page.keyboard.up('ArrowUp')
  assert.deepEqual(stale, [true, false])
  await velocity(4).evaluate(input => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', repeat: true, cancelable: true }))
  })
  assert.ok(await velocity(4).evaluate(input => input.matches(':focus')))
  await restore()
  const rejected = await velocity(4).evaluate(input => {
    const bank = input.closest('.bank')
    const press = ctrlKey => {
      const event = new PointerEvent('pointerdown', { isPrimary: true, pointerId: 987, cancelable: true, ctrlKey })
      input.dispatchEvent(event)
      return event.defaultPrevented && !input.hasAttribute('data-manual-hold')
    }
    const menu = press(true)
    bank.getBoundingClientRect = () => new DOMRect(0, 0, 100, 16)
    try { return [menu, press(false)] } finally { delete bank.getBoundingClientRect }
  })
  assert.deepEqual(rejected, [true, true])
  assert.deepEqual(await all(), initial)
  const count = await host.evaluate(el => el.writes.length)
  await velocity(4).press('ArrowRight')
  assert.ok(await velocity(5).evaluate(el => el.matches(':focus')))
  assert.equal(await host.evaluate(el => el.writes.length), count)
  await page.keyboard.press('ArrowDown')
  assert.equal((await all())[4], initial[4] - 1)
  await velocity(5).press('Home')
  assert.equal((await all())[4], 0)
  await host.getByRole('button', { name: 'Reset velocity' }).click()
  assert.deepEqual(await all(), Array(8).fill(100))
  await undo.click()
  assert.equal((await all())[4], 0)
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
    await page.touchscreen.tap(x(5), y(55))
    assert.ok(Math.abs((await all())[4] - 55) < 3)
  }
}

async function checkRouting(host) {
  const velocity = host.locator('break-velocity')
  const button = name => velocity.getByRole('button', { name, exact: true })
  for (let n = 1; n <= 8; n++) {
    const key = `audioBreakVelocity${n}`
    const input = velocity.locator(`input[data-setting="${key}"]`)
    await input.focus()
    const row = velocity.locator('parameter-routes')
    assert.equal(await row.evaluate(el => el.param), key)
    assert.equal(await row.locator('[data-bit]').count(), 5)
    assert.equal(await button(`Pin Beat ${n} velocity`).count(), 1)
  }
  const name = 'Beat 8 velocity'
  for (const action of ['Pin ', 'LFO A · ']) await button(action + name).click()
  await checkSidechain(button('Sidechain · ' + name), 'audioBreakVelocity8')
  await button(`LFO B · ${name}`).press('ArrowDown')
  const field = velocity.getByLabel(`LFO B amount · ${name}`, { exact: true })
  await field.press('Home')
  await field.press('Escape')
  assert.equal(await host.evaluate(el => el.settings.routeAmounts.audioBreakVelocity8[2]), -1)
  await button(`Edit value · ${name}`).click()
  const exact = velocity.getByLabel(`Exact value · ${name}`)
  await exact.fill('94')
  await exact.press('Escape')
  assert.equal(await host.evaluate(el => el.settings.audioBreakVelocity8), 100)
  await button(`Edit value · ${name}`).click()
  await exact.fill('94')
  await exact.press('Enter')
  assert.equal(await host.evaluate(el => el.settings.audioBreakVelocity8), 94)
  await button('Undo velocity change').click()
  assert.equal(await host.evaluate(el => el.settings.audioBreakVelocity8), 100)
  // Live modulation may cross zero without replacing the authored range,
  // its route destinations or the next dial under a pointer.
  const offsets = await host.evaluate(async el => {
    const root = el.shadowRoot
    const bank = root.querySelector('break-velocity')
    const input = bank.shadowRoot.querySelector('input[data-setting="audioBreakVelocity8"]')
    const route = bank.shadowRoot.querySelector('parameter-routes')
    const next = root.querySelector('flow-slider')
    el.base = el.settings
    const issues = []
    for (const w of [900, 650, 500, 390, 320, 245]) {
      el.style.width = `${w}px`
      let rect
      for (const live of [100, 0, 125]) {
        el.settings = { ...el.base, audioBreakVelocity8: live }
        await el.updateComplete
        await bank.updateComplete
        const { x, y } = route.getBoundingClientRect()
        const top = next.getBoundingClientRect().y
        if (rect && (rect.x !== x || rect.y !== y || rect.top !== top)) issues.push([w, live, rect, x, y, top])
        if (input.valueAsNumber !== 100 || !input.isConnected || el.clientWidth < el.scrollWidth)
          issues.push([w, live, 'unstable range'])
        rect = { x, y, top }
      }
    }
    el.style.width = '900px'
    el.settings = el.base
    el.base = undefined
    return issues
  })
  assert.deepEqual(offsets, [])
}

async function checkClock(host) {
  const cursor = host.locator('break-roll .cursor')
  await host.evaluate(el => { el.step = 48 })
  await host.getByText('Pass 2/4').waitFor()
  assert.equal(await cursor.evaluate(node => node.style.transform), 'translateX(1600%)')
  assert.equal(await host.locator('.lane0 .meter').evaluate(node => node.style.transform), 'scaleX(1)')
  await host.evaluate(el => { el.style.display = 'none' })
  const idle = await host.evaluate(async el => {
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
    await frame()
    await frame()
    const reads = el.reads
    await new Promise(resolve => setTimeout(resolve, 125))
    return el.reads - reads
  })
  assert.equal(idle, 0)
  await host.evaluate(el => { el.style.display = ''; el.running = false })
  await cursor.waitFor({ state: 'hidden' })
}

async function checkAutomation(host) {
  const timing = await host.evaluate(async el => {
    const root = el.shadowRoot
    const bank = root.querySelector('break-velocity')
    const chart = root.querySelector('break-roll')
    const knob = root.querySelector('flow-slider')
    const cursor = chart.shadowRoot.querySelector('.cursor')
    const active = bank.shadowRoot.querySelector('input')
    const s = el.settings
    const times = []
    for (let i = 0; i < 96; i++) {
      const next = {
        ...s, audioBreakPattern: 5, audioBreakShift: (i % 32) - 16,
        audioBreaks: 100, audioBreakVelocity3: i, audioBreakGhost: 100,
      }
      const start = performance.now()
      el.settings = next
      await el.updateComplete
      await chart.updateComplete
      await bank.updateComplete
      times.push(performance.now() - start)
    }
    const stable = active.isConnected && knob.isConnected && cursor.isConnected
    el.settings = s
    times.sort((a,b) => a - b)
    return { stable, median: times[48], p95: times[91] }
  })
  assert.ok(timing.stable)
  console.log('Rivet, 96 dense pattern updates in ms, median', timing.median, 'p95', timing.p95)
}

export async function checkBreakDevice(page, pictures = false) {
  await page.evaluate(() => {
    const { defaults, palette, applyPatch, updateWindowStyle } = window.model
    const el = document.createElement('break-editor')
    el.id = 'rivet-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;z-index:500;width:900px'
    el.settings = {
      ...defaults, audioBeat: 48, audioPulse: 36, audioSwing: 17, audioTempo: 137,
      audioEuclid: 23, audioMixDrumsMute: 1, audioMixDrumsTapeA: -19, audioLevel: 51,
    }
    el.pins = []
    el.running = false
    el.step = 7
    el.reads = 0
    el.beatClock = () => { el.reads++; return el.step }
    el.readTick = () => el.step + (el.step % 2 ? el.settings.audioSwing / 100 : 0)
    el.theme = theme => updateWindowStyle(el.style, { ...defaults, ...palette(theme), theme })
    el.theme('Lagoon')
    el.writes = []
    el.signals = []
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = applyPatch(el.settings, detail, el.held)
    })
    el.addEventListener('route-amount', ({ detail }) => {
      el.settings = { ...el.settings, ...window.model.editMapping(el.settings, detail) }
    })
    for (const type of ['pin-setting', 'map-lfo', 'get-audio', 'toggle-audio', 'instrument-note'])
      el.addEventListener(type, ({ detail }) => el.signals.push([type, detail]))
    document.body.append(el)
  })
  const host = page.locator('#rivet-test')
  const select = host.getByRole('combobox', { name: 'Drum kit preset' })
  const pattern = host.getByRole('combobox', { name: 'Pattern', exact: true })
  const knob = name => host.getByRole('slider', { name, exact: true })
  const button = name => host.getByRole('button', { name, exact: true })
  const status = () => host.locator('.status').textContent()
  const read = key => host.evaluate((el, key) => el.settings[key], key)
  const patch = fields => host.evaluate((el, fields) => { el.settings = { ...el.settings, ...fields } }, fields)
  try {
    assert.equal(await host.evaluate(el => el.writes.length), 0)
    assert.equal(await host.locator('flow-slider').count(), 11)
    assert.equal(await host.getByRole('slider').count(), 19)
    assert.equal(await host.getByRole('textbox', { name: 'Fill seed' }).inputValue(),
      await host.evaluate(el => String(el.settings.audioBreakSeed)))
    assert.equal(await host.locator('[data-bit="16"]').count(), 15)
    assert.equal(await button('Apply Drum kit preset').count(), 0)
    assert.match(await status(), /off or paused/)
    await select.selectOption('Counterweight')
    await select.selectOption('Counterweight')
    assert.equal(await host.evaluate(el => el.writes.length), 1)
    assert.deepEqual(await Promise.all(['audioBeat','audioPulse','audioSwing','audioTempo','audioEuclid',
      'audioMixDrumsMute','audioMixDrumsTapeA','audioLevel'].map(read)), [48, 36, 17, 137, 23, 1, -19, 51])
    assert.equal(await pattern.inputValue(), '5')
    await host.getByRole('img', { name: /Backspin/ }).waitFor()
    assert.equal(await host.evaluate(el => el.reads), 0)
    await host.evaluate(el => { el.running = true })
    assert.match(await status(), /Drums muted/)
    await patch({ audioMixDrumsMute: 0 })
    assert.match(await status(), /Clock running/)
    await host.locator('.cursor').waitFor()
    await checkLayout(host, pictures)
    await checkPaint(host)
    assert.equal(await select.inputValue(), '')
    const sound = host.getByRole('combobox', { name: 'Drum sound', exact: true })
    await sound.selectOption('1')
    assert.equal(await read('audioBreakKit'), 1)
    await sound.selectOption('2')
    assert.equal(await read('audioBreakKit'), 2)
    await pattern.selectOption('1')
    await knob('Ghost notes').press('Home')
    await host.locator('.ghost i[data-quiet]').first().waitFor()
    await select.selectOption('Factory kit')
    assert.equal(await read('audioBreakKit'), 2, 'grooves preserve the drum sound')
    await sound.selectOption('0')
    assert.ok(await host.locator('.slot[data-fill]').count())
    await checkRouting(host)
    await checkClock(host)
    await checkAutomation(host)
    await patch({ audioBeat: 0, audioPulse: 0 })
    await host.evaluate(el => { el.running = true })
    assert.match(await status(), /Raise Drum level/)
    await knob('Wood pulses').press('ArrowRight')
    assert.equal(await read('audioPulse'), 1)
    assert.match(await status(), /Wood only/)
    await patch({ audioMixBellsSolo: 1 })
    assert.match(await status(), /Another strip/)
    await patch({ audioMixBellsSolo: 0, audioMixDrumsDry: -60, audioMixDrumsTapeA: -60, audioMixDrumsTapeB: -60 })
    assert.match(await status(), /Dry and sends off/)
    await host.evaluate(el => { el.running = false })
    await checkRivetSamples()
    await checkSound(page, host)
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'audioBreakVelocity8'],
      ['map-lfo', { key: 'audioBreakVelocity8', bit: 1 }],
    ])
  } finally { await host.evaluate(el => el.remove()) }
}
