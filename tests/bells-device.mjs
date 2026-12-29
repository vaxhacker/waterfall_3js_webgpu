import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

// Isolate the existing strip in an offline copy of the scene deck. A
// deterministic hammer position tests width without seeding the glass part.
async function renderBells(page) {
  const skip = route => route.fulfill({ status: 204 })
  await page.route('**/audio/*.wav', skip)
  try {
    // A pan change can leave the summed level unchanged. Render the same
    // audible phrase and compare every sample in each ear independently.
    const comparison = await page.evaluate(async () => {
      const { defaults, createStudio, presets, preset } = window.model
      const forge = preset(presets.findIndex(p => p.name === 'The Drowned Forge'))
      const lane = forge.chainLanes.audioHammerStrike
      const moving = { oreForge: 1, tideDrive: 15, tideWheel: 2, birds: 5, flight: 1,
        frameRadius: 30, flow: 28, diveEnabled: true, diveHeight: -1, forgeStrike: 2 }
      async function phrase(visuals, connected) {
        const ctx = new OfflineAudioContext(2, 8000, 32000)
        const event = { count: 0, age: 0, hit: 1 }
        const scene = { ...defaults, audioMixBellsSolo: 1, audioBells: 58, audioHammer: 70,
          audioBellWidth: 72, audioTapeBLevel: -60, audioTapeALevel: -60, audioLevel: 50, ...visuals,
          routes: connected ? { audioHammerStrike: 16 } : {}, chainLanes: { audioHammerStrike: lane } }
        const random = Math.random
        let seed = 911
        Math.random = () => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          return seed / 4294967296
        }
        let deck
        try {
          deck = createStudio(ctx, ctx.destination, undefined, id => id === lane ? event : undefined)
          deck.updateScene(scene, 0)
          event.count++
          deck.updateScene(scene, .01)
          await deck.ready
          for (let t = .04; t < .25; t += .04) deck.schedule(t)
          const sound = await ctx.startRendering()
          return [sound.getChannelData(0), sound.getChannelData(1)]
        } finally {
          Math.random = random
          deck?.close()
        }
      }
      const still = await phrase({}, false)
      const playing = await phrase(moving, false)
      const mapped = await phrase(moving, true)
      const repeat = await phrase(moving, true)
      const changed = await phrase({ ...moving, tideWheel: .8, frameRadius: 3, forgeStrike: 0 }, true)
      const delta = (a, b) => a.map((samples, ear) =>
        samples.reduce((peak, value, i) => Math.max(peak, Math.abs(value - b[ear][i])), 0))
      return { audible: still.map(samples => samples.some(x => Math.abs(x) > .001)),
        repeat: delta(mapped, repeat), unlinked: delta(still, playing), linked: delta(mapped, changed), response: delta(playing, mapped) }
    })
    assert.deepEqual(comparison.audible, [true, true])
    // Parallel Web Audio nodes can sum in different orders on a repeat.
    // Bound both that control and each visual change to eight float32 epsilons.
    for (const key of ['repeat', 'unlinked', 'linked'])
      assert.ok(comparison[key].every(value => value <= 8 * 2 ** -23), JSON.stringify(comparison))
    console.log('Belfry stereo peak differences', JSON.stringify(comparison))
    assert.ok(comparison.response.some(value => value > .001))
    const takes = await page.evaluate(async () => {
      const { defaults, createStudio } = window.model
      const strike = true
      const render = async (patch, mapped, seconds = .25) => {
        const hz = 32000
        const ctx = new OfflineAudioContext(2, seconds * hz, hz)
        const deck = createStudio(ctx)
        const s = {
          ...defaults, audioMixBellsSolo: 1, audioSwing: 0, audioTempo: 120, audioBellWidth: 0,
          audioTapeBLevel: -60, audioResponse: 0, audioField: 0, audioDrops: 0, ...patch,
        }
        try {
          if (mapped) s.routes = { audioHammerStrike: 1 }
          deck.update(17, 0, s, 0)
          if (mapped) deck.update(17, 0, { ...s, audioHammerStrike: 100 }, .01)
          await deck.ready
          for (let t = .04; t < seconds; t += .04) deck.schedule(t)
          deck.meterLevels('Bells')
          const sound = await ctx.startRendering()
          const left = sound.getChannelData(0), right = sound.getChannelData(1)
          let l = 0, r = 0, peal = 0
          for (let i = 0; i < left.length; i++) {
            l = Math.max(l, Math.abs(left[i]))
            r = Math.max(r, Math.abs(right[i]))
            if (i > hz * 1.62) peal = Math.max(peal, Math.abs(left[i]))
          }
          const levels = [...deck.meterLevels('Bells')]
          deck.silence()
          return { l, r, levels, peal, quiet: deck.meterLevels('Bells').every(v => v === 0) }
        } finally { deck.close() }
      }
      return {
        off: await render({}, strike),
        waiting: await render({ audioHammer: 100 }),
        soft: await render({ audioBells: 22 }),
        glass: await render({ audioBells: 74 }),
        fast: await render({ audioBells: 74 }, undefined, 1.78),
        slow: await render({ audioBells: 74, audioTempo: 88 }, undefined, 1.78),
        centre: await render({ audioHammer: 74 }, strike),
        right: await render({ audioHammer: 74, audioBellWidth: 100 }, strike),
        muted: await render({ audioBells: 100, audioHammer: 100, audioMixBellsMute: 1 }, strike),
        dryOff: await render({ audioBells: 74, audioMixBellsDry: -60 }),
      }
    })
    const { off, waiting, soft, glass, fast, slow, centre, right, muted, dryOff } = takes
    assert.ok(Object.values(takes).every(t => t.quiet && t.l < 1 && t.r < 1))
    for (const t of [off, waiting, muted, dryOff]) assert.deepEqual([t.l, t.r, ...t.levels], [0, 0, 0, 0])
    assert.ok(glass.l > soft.l * 2 && soft.l > .001 && glass.levels.every(v => v > .001))
    assert.ok(Math.abs(glass.l - glass.r) < 1e-5)
    // 13 straight sixteenths at 120 BPM take 1.625 seconds.
    assert.ok(fast.peal > 3 * slow.peal && fast.peal > .01)
    assert.ok(centre.l > .001 && Math.abs(centre.l - centre.r) < 1e-5)
    assert.ok(right.l < 1e-6 && right.r > centre.r)
    console.log('Belfry glass peaks at 0/22/74%', off.l, soft.l, glass.l, 'wide hammer L/R', right.l, right.r)
    return right.levels
  } finally { await page.unroute('**/audio/*.wav', skip) }
}

async function layout(host) {
  const errors = await host.evaluate(async el => {
    const errors = []
    const ui = el.shadowRoot
    const parts = [el, ...ui.querySelectorAll('.case,header,.bank,section,.legend,.value,parameter-routes,footer')]
    for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
      el.theme(theme)
      for (const width of [940, 900, 680, 650, 605, 600, 498, 485, 390, 360, 330, 320, 270, 245]) {
        el.style.width = `${width}px`
        let previous
        for (const amount of [0, 100]) {
          el.patch({ audioBells: amount, audioHammer: amount, audioBellWidth: amount,
            audioMixFallsSolo: amount ? 1 : 0, tideDrive: amount ? 0 : 4, oreForge: 1, tideWheel: 1 })
          await el.updateComplete
          for (const part of parts) {
            if (part.scrollWidth > part.clientWidth + 1) errors.push([theme, width, part.className || part.localName])
          }
          if (width >= 650 && el.clientHeight > 620) errors.push([theme, width, 'height', el.clientHeight])
          const boxes = [...ui.querySelectorAll('input[type=range],.rail')].map(n => {
            const { x, y, width, height } = n.getBoundingClientRect()
            return [x, y, width, height]
          })
          if (previous && JSON.stringify(boxes) !== previous) errors.push([theme, width, 'moved'])
          previous = JSON.stringify(boxes)
        }
      }
    }
    return errors
  })
  assert.deepEqual(errors, [])
}

export async function checkBells(page) {
  const levels = await renderBells(page)
  const host = page.locator('#bells-test')
  const reduced = await page.evaluate(levels => {
    const { defaults, applyPatch, updateWindowStyle, palette } = window.model
    const el = document.createElement('bells-studio')
    el.id = 'bells-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:900px;z-index:500'
    el.theme = theme => updateWindowStyle(el.style, { ...defaults, ...palette(theme), theme })
    el.theme('Lagoon')
    el.patch = patch => { el.base = el.settings = { ...(el.base ?? defaults), ...patch } }
    el.patch({ audioMixBellsDry: -8, audioMixBellsTapeB: -3 })
    el.pins = []
    el.signals = []
    el.writes = []
    el.polls = []
    el.beatClock = () => 17
    el.meterLevels = bus => { el.polls.push(bus); return levels }
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.base = el.settings = applyPatch(el.base, detail)
    })
    for (const type of ['map-lfo', 'pin-setting', 'instrument-note', 'toggle-audio', 'get-audio', 'open-input'])
      el.addEventListener(type, ({ detail }) => el.signals.push([type, detail]))
    document.body.append(el)
    return matchMedia('(prefers-reduced-motion: reduce)').matches
  }, levels)
  const slider = name => host.getByRole('slider', { name, exact: true })
  const button = name => host.getByRole('button', { name, exact: true })
  const glass = slider('Glass bells'), hammer = slider('Forge hammer'), width = slider('Bell spread')
  const mix = host.getByRole('combobox', { name: 'Bells mix preset' })
  const patch = data => host.evaluate((el, data) => el.patch(data), data)
  const current = key => host.evaluate((el, key) => el.base[key], key)
  const status = () => host.getByRole('status').first().textContent()
  const transform = selector => host.locator(selector).evaluate(el => getComputedStyle(el).transform)
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    assert.equal(await host.getByRole('slider').count(), 3)
    assert.match(await status(), /off or paused/)
    assert.equal(await mix.inputValue(), 'Rest')
    await mix.selectOption('Glass & iron')
    await mix.selectOption('Glass & iron')
    assert.deepEqual(await host.evaluate(el => el.writes), [{ audioBells: 36, audioHammer: 45, audioBellWidth: 68 }])
    assert.deepEqual(await host.evaluate(el => [el.settings.oreForge, el.settings.tideWheel,
      el.settings.audioMixBellsDry, el.settings.audioMixBellsTapeB]), [0, 0, -8, -3])
    const before = await transform('.swing')
    await glass.press('ArrowUp')
    assert.equal(await current('audioBells'), 37)
    assert.notEqual(await transform('.swing'), before)
    assert.equal(await mix.inputValue(), '')
    const lift = await transform('.lift')
    await hammer.press('End')
    assert.equal(await current('audioHammer'), 100)
    assert.notEqual(await transform('.lift'), lift)
    await button('Edit value · Forge hammer').click()
    const exact = host.getByLabel('Exact value · Forge hammer')
    await exact.fill('63')
    await exact.press('Enter')
    assert.equal(await current('audioHammer'), 63)

    const box = await glass.boundingBox()
    const x = box.x + box.width / 2
    await page.mouse.move(x, box.y + box.height - 22)
    await page.mouse.down()
    const n = await host.evaluate(el => el.writes.length)
    await page.mouse.move(x, box.y + 20, { steps: 8 })
    assert.ok(await current('audioBells') > 90)
    assert.ok(await host.evaluate((el, n) => el.writes.length >= n + 5 &&
      el.writes.slice(n).every(p => Object.keys(p).join() === 'audioBells'), n))
    await page.keyboard.press('Escape')
    await page.mouse.move(x + box.width * 2, box.y + 38)
    await page.mouse.up()
    assert.equal(await current('audioBells'), 37)
    assert.equal(await current('audioHammer'), 63)

    // Cancellation belongs to this stroke, never to a later mixer edit or visit.
    for (const end of ['cancel', 'blur', 'mixer', 'reload']) {
      await glass.evaluate(el => el.addEventListener('pointerdown', e => { el.finger = e.pointerId }, { once: true }))
      await page.mouse.move(x, box.y + box.height - 22)
      await page.mouse.down()
      await page.mouse.move(x, box.y + 20)
      const raised = await current('audioBells')
      assert.ok(raised > 90)
      assert.equal(await glass.evaluate(el => el.hasAttribute('data-manual-hold')), true)
      if (end === 'mixer') await patch({ audioBells: 52 })
      if (end === 'reload') await host.evaluate(el => { el.scene = {} })
      if (end === 'blur') await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      else await glass.evaluate(el => el.dispatchEvent(new PointerEvent('pointercancel', { pointerId: el.finger, bubbles: true })))
      await page.mouse.up()
      assert.equal(await current('audioBells'), end === 'reload' ? raised : end === 'mixer' ? 52 : 37)
      assert.equal(await glass.evaluate(el => el.hasAttribute('data-manual-hold')), false)
      await patch({ audioBells: 37 })
    }

    const arc = await transform('.right')
    const span = await host.locator('.spread .rail').boundingBox()
    const y = span.y - 52
    for (const fraction of [.5, .04, .5, .96]) {
      await page.mouse.click(span.x + fraction * span.width, y)
      assert.ok(fraction === .5 ? await current('audioBellWidth') < 2 : await current('audioBellWidth') > 88)
    }
    assert.notEqual(await transform('.right'), arc)
    const cap = await host.locator('.mirror').boundingBox()
    const count = await host.evaluate(el => el.writes.length)
    await page.mouse.move(cap.x + cap.width / 2, cap.y + cap.height / 2)
    await page.mouse.down()
    assert.equal(await host.evaluate(el => el.writes.length), count)
    await page.mouse.move(span.x + .35 * span.width, span.y, { steps: 4 })
    await page.mouse.up()
    assert.ok(Math.abs(await current('audioBellWidth') - 30) <= 2)
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
      // A touch on the left half should use the mirrored width scale
      // exactly once, with no extra input from the underlying range.
      const beforeTap = await host.evaluate(el => el.writes.length)
      await page.touchscreen.tap(span.x + .2 * span.width, y)
      assert.ok(Math.abs(await current('audioBellWidth') - 60) <= 2)
      assert.equal(await host.evaluate(el => el.writes.length), beforeTap + 1)
    }
    await width.dblclick()
    assert.equal(await current('audioBellWidth'), 46)
    await width.press('ArrowLeft')
    assert.equal(await current('audioBellWidth'), 45)
    await mix.selectOption('Wide peal')
    await host.evaluate(el => { el.settings = { ...el.settings, audioBellWidth: 7 } })
    assert.equal(await mix.inputValue(), 'Wide peal')
    assert.equal(await width.inputValue(), '94')
    assert.equal(await host.locator('.live').textContent(), 'Live 7%')
    await width.press('ArrowLeft')
    assert.equal(await current('audioBellWidth'), 93)
    for (const label of ['Pin Bell spread', 'LFO A · Glass bells']) await button(label).click()
    await checkSidechain(button('Sidechain · Forge hammer'), 'audioHammer')
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'audioBellWidth'], ['map-lfo', { key: 'audioBells', bit: 1 }],
    ])
    assert.deepEqual(await host.evaluate(el => el.polls), [])
    await host.evaluate(el => { el.running = true })
    const db = (20 * Math.log10(levels[1])).toFixed(1)
    await host.getByRole('meter', { name: 'Bells dry right peak' }).and(host.locator(`[aria-valuenow="${db}"]`)).waitFor()
    assert.deepEqual(await host.evaluate(el => [...new Set(el.polls)]), ['Bells'])
    assert.equal(await host.locator('.beats .now').evaluate(i => [...i.parentElement.children].indexOf(i)), 4)
    assert.equal(await host.locator('.left .glow').getAttribute('opacity'), '0.00')
    assert.ok(Number(await host.locator('.right .glow').getAttribute('opacity')) > 0)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await host.locator('.right .glow[opacity="0.00"]').waitFor({ state: 'attached' })
    for (const [data, reason] of [
      [{ audioMixBellsMute: 1 }, /muted/], [{ audioMixBellsMute: 0, audioMixFallsSolo: 1 }, /soloed/],
      [{ audioMixFallsSolo: 0, audioMixBellsDry: -60 }, /Dry off · via B/],
      [{ audioMixBellsTapeB: -60 }, /Dry and sends off/],
      [{ audioMixBellsDry: -8, audioBells: 0 }, /Raise Glass bells/],
      [{ audioHammer: 52 }, /Map Strike/], [{ oreForge: 1, tideWheel: 1, tideDrive: -4 }, /Map Strike/],
      [{ routes: { audioHammerStrike: 1 } }, /Audio running/],
      [{ audioLevel: 0 }, /Master/],
    ]) {
      await patch(data)
      assert.match(await status(), reason)
    }
    await host.evaluate(el => { el.style.display = 'none' })
    await page.waitForTimeout(110)
    const polls = await host.evaluate(el => el.polls.length)
    await page.waitForTimeout(120)
    assert.equal(await host.evaluate(el => el.polls.length), polls)
    await host.evaluate(el => { el.style.display = 'block'; el.patch({ audioLevel: 53 }) })
    await layout(host)
    await host.evaluate(el => { el.running = false })
    await host.getByRole('meter', { name: 'Bells dry right peak' }).and(host.locator('[aria-valuetext="Silent"]')).waitFor()
    console.log('Belfry gestures, strike mapping, dry meter and 245–940px layouts passed')
  } finally {
    await host.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  }
}
