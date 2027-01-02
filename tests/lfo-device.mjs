import { checkRouteDisplay } from './route-display.mjs'
import assert from 'node:assert/strict'

/** Use the production signal clock and mapping functions. No generator,
 * camera, audio graph, or graphics adapter is needed to exercise the rack. */
export async function checkLfoStudio(page) {
  const viewport = page.viewportSize()
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const shell = page.locator('studio-window#lfo')
  const view = shell.locator('instrument-view')
  const rack = view.locator('lfo-rack')
  const button = (name, host = rack) => host.getByRole('button', { name, exact: true })
  const slider = (name, host = rack) => host.getByRole('slider', { name, exact: true })
  // One LFO is open at a time. Its tile in the top row brings it up.
  const voice = id => rack.locator(`.voice[aria-label="LFO ${id}"]`)
  const open = id => button('Edit LFO ' + id).click()
  const state = key => view.evaluate((el, key) => el.base[key], key)
  const trace = voice('A').locator('.scope .trace')
  const screen = () => trace.getAttribute('d')
  await page.setViewportSize({ width: 1240, height: 820 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => {
    const { defaults, modulate, applyPatch, retune, editMapping, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    Object.assign(shell, { id: 'lfo', className: 'instrument', heading: 'LFO Studio' })
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    Object.assign(view, {
      standalone: true, app: 'lfo', owner: {}, seconds: 1.625,
      readTime: () => view.seconds, playing: false, audible: false, edits: [],
    })
    view.renderAt = (time, base = view.base) => {
      view.seconds = time
      view.base = base
      view.settings = modulate(base, time)
    }
    const apply = patch => {
      view.edits.push(patch)
      view.renderAt(view.seconds, retune(view.base, applyPatch(view.base, patch), view.seconds))
    }
    view.addEventListener('tune', e => apply(e.detail))
    view.addEventListener('map-lfo', ({ detail: { key, bit } }) => {
      const routes = { ...view.base.routes }
      const mask = (routes[key] ?? 0) ^ bit
      if (mask) routes[key] = mask
      else delete routes[key]
      apply({ routes })
    })
    view.addEventListener('route-amount', e => apply(editMapping(view.base, e.detail)))
    view.renderAt(view.seconds, { ...defaults })
    shell.append(view)
    document.body.append(shell)
  })
  try {
    await rack.waitFor()
    assert.deepEqual(await rack.locator('[data-voice]').evaluateAll(all => all.map(node => node.dataset.voice)), [...'ABCDEFGH'])
    assert.equal(await rack.locator('.scope:visible').count(), 1)
    assert.equal(await view.evaluate(el => el.edits.length), 0)
    const checkRate = async (id, text) => {
      await open(id)
      const lane = voice(id)
      assert.equal(await lane.locator('.scope .readout b').innerText(), text)
      assert.equal(await lane.locator('.rate precise-value output').innerText(), text)
      assert.equal(await slider('Rate', lane).getAttribute('aria-valuetext'), text)
    }
    await checkRate('D', '0.075 Hz')
    await checkRate('A', '0.25 Hz')
    const layout = async () => rack.evaluate(el => {
      const root = el.shadowRoot
      const patch = root.querySelector('lfo-patch').shadowRoot
      const items = [el, ...root.querySelectorAll('.voices, .voices button, .voice, .pace, .wave, .from, .aims, .stages, .rate, .env, .env-head, header, .readout, .knob'),
        ...patch.querySelectorAll('.route, .values, .jacks, .patch')]
      return {
        overflow: items.filter(node => node.clientWidth + 1 < node.scrollWidth)
          .map(node => (node.className || node.localName) + ' ' + node.clientWidth + '/' + node.scrollWidth),
        width: el.clientWidth, height: el.clientHeight,
      }
    })
    const bounds = await layout()
    // With its title bar the window has to fit a laptop.
    assert.ok(bounds.height <= 700, JSON.stringify(bounds))
    assert.deepEqual(bounds.overflow, [])
    await shell.screenshot({ path: '.cache/lfo-desktop.png' })

    // Reloading a visit can reuse the exact same settings and pin arrays.
    // Even a cached row must retire the old key before another step.
    const visitChange = await view.evaluate(async el => {
      const rack = el.shadowRoot.querySelector('lfo-rack')
      const depth = [...rack.shadowRoot.querySelectorAll('flow-slider')].find(node => node.param === 'depthA')
      const input = depth.shadowRoot.querySelector('input[type=range]')
      let signal
      el.addEventListener('hold-setting', ({ detail }) => { signal = detail.hold.signal }, { once: true })
      const key = { key: 'ArrowRight', bubbles: true, composed: true }
      input.dispatchEvent(new KeyboardEvent('keydown', key))
      const taken = !!signal && !signal.aborted
      el.owner = {}
      await el.updateComplete
      await rack.updateComplete
      await depth.updateComplete
      const released = signal?.aborted
      input.dispatchEvent(new KeyboardEvent('keyup', key))
      return [taken, released, depth.isConnected, depth.scene === el.owner]
    })
    assert.deepEqual(visitChange, [true, true, true, true])

    // Navigation can reveal a hidden envelope stage but cannot power it.
    const focused = await rack.evaluate(async el => {
      const found = await el.reveal('attackC')
      const jump = window.model.instrumentEntry('divisionD', el.settings)
      return [found, el.shadowRoot.activeElement?.param, jump.focus]
    })
    assert.deepEqual(focused, [true, 'attackC', 'syncD'])
    assert.equal(await state('envelopeC'), false)
    assert.equal(await view.evaluate(el => el.edits.length), 0)
    await button('LFO C · ADSR envelope').click()
    await button('LFO C · Loop envelope').click()
    await view.evaluate(el => { el.seconds = 3 })
    await button('Retrigger LFO C').click()
    assert.equal((await state('lfoClock')).triggers[2], 3)
    await slider('Attack').press('ArrowUp')
    assert.equal(await state('attackC'), 0.41)
    await open('A')
    await button('LFO A · Sync to tempo').click()
    const clock = slider('Beats per cycle')
    await clock.press('Home')
    assert.match(await clock.getAttribute('aria-valuetext'), /^4 per beat/)
    for (const beats of [.25, .5, 1, 2, 4, 8, 16, 32]) {
      assert.equal(await state('divisionA'), beats)
      await clock.press('ArrowUp')
    }
    assert.equal(await state('divisionA'), 32)
    assert.match(await clock.getAttribute('aria-valuetext'), /^8 bars/)
    const period = voice('A').locator('.scope .scale span').last()
    const savedTempo = await state('tempo')
    await view.evaluate(el => el.renderAt(el.seconds, { ...el.base, tempo: 120 }))
    assert.equal(await period.innerText(), '16 s')
    assert.match(await voice('A').locator('.scope').getAttribute('aria-description'), /8 bars · 16 s per cycle/)
    await view.evaluate(el => el.renderAt(el.seconds, { ...el.base, tempo: 90 }))
    await voice('A').locator('.rate precise-value output').click()
    const beats = voice('A').locator('.rate precise-value input')
    await beats.fill('1.5')
    await beats.press('Enter')
    assert.equal(await state('divisionA'), 1.5)
    assert.equal(await period.innerText(), '1000 ms')
    assert.match(await voice('A').locator('.scope').getAttribute('aria-description'), /1 beat \+ 2 steps · 1000 ms/)
    await view.evaluate((el, tempo) => el.renderAt(el.seconds, { ...el.base, tempo }), savedTempo)
    await clock.press('ArrowRight')
    assert.equal(await state('divisionA'), 2)
    await button('LFO A · Sync to tempo').click()
    assert.equal(await state('rateA'), 0.25)
    const dial = slider('Rate', voice('A'))
    const rect = await dial.boundingBox()
    await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2)
    await page.mouse.down()
    await page.mouse.move(rect.x + rect.width / 2, rect.y, { steps: 4 })
    await page.mouse.up()
    assert.ok(await state('rateA') > 1)
    await button('Edit value · Rate', voice('A')).click()
    await rack.getByLabel('Exact value · Rate').fill('0.625')
    await rack.getByLabel('Exact value · Rate').press('Enter')
    assert.equal(await state('rateA'), 0.625)
    await checkRate('A', '0.625 Hz')
    await button('Pin Rate', voice('A')).click()
    assert.ok(await view.evaluate(el => el.pins.includes('rateA')))
    await button('Unpin Rate', voice('A')).click()
    for (const [id, shape] of Object.entries({ A: 'Square', B: 'Clock pulse', C: 'Hold', D: 'Saw' })) {
      await open(id)
      const picker = voice(id).getByRole('combobox', { name: 'LFO ' + id + ' · Waveform' })
      const location = await picker.boundingBox()
      const edits = await view.evaluate(el => el.edits.length)
      await picker.click()
      const list = voice(id).getByRole('listbox')
      const curves = await list.locator('.curve').evaluateAll(paths => paths.map(p => p.getAttribute('d')))
      assert.equal(new Set(curves).size, 12)
      const option = list.getByRole('option', { name: shape, exact: true })
      await option.hover()
      const curve = await option.locator('.curve').getAttribute('d')
      if (id === 'A') await shell.screenshot({ path: '.cache/lfo-waves.png' })
      await picker.press('Escape')
      assert.equal(await view.evaluate(el => el.edits.length), edits)
      assert.equal(await picker.getAttribute('aria-expanded'), 'false')
      if (id === 'B') {
        await picker.press('End')
        await picker.press('Enter')
      } else {
        await picker.click()
        await option.click()
      }
      assert.equal(await state('shape' + id), shape)
      assert.equal(await picker.locator('.curve').getAttribute('d'), curve)
      assert.deepEqual(await picker.boundingBox(), location)
      assert.equal(await view.evaluate(el => el.edits.length), edits + 1)
    }
    await open('A')
    const jack = button('LFO A · Attack')
    await jack.hover()
    await page.mouse.down()
    await slider('LFO A amount · Attack').waitFor()
    await page.mouse.up()
    assert.deepEqual(await state('routes'), {})
    await shell.screenshot({ path: '.cache/lfo-hold.png' })
    await button('Close amount').click()
    await open('B')
    await slider('LFO A amount · Attack').waitFor({ state: 'detached' })
    const patch = rack.locator('lfo-patch .patch')
    assert.equal(await patch.locator('parameter-routes, input, .clear').count(), 0)
    const rate = button('LFO A · Rate', voice('B'))
    await rate.click()
    assert.equal((await state('routes')).rateB, 1)
    const b = voice('B')
    assert.equal(await b.locator('.rate .live').innerText(), (await b.locator('.scope .readout b').innerText()).replace(' ', ''))
    await open('A')
    await button('LFO C · Phase', voice('A')).click()
    assert.equal((await state('routes')).phaseA, 4)
    await open('B')
    const rectA = await rate.boundingBox()
    await page.mouse.move(rectA.x + 8, rectA.y + 8)
    await page.mouse.down()
    await page.mouse.move(rectA.x - 42, rectA.y + 8, { steps: 6 })
    await page.mouse.up()
    assert.equal((await state('routeAmounts')).rateB[1], .5)
    assert.equal(await rack.locator('.amount').count(), 0)
    // Esc rolls back a drag without disconnecting or reopening on pointerup.
    await page.mouse.move(rectA.x + 8, rectA.y + 8)
    await page.mouse.down()
    await page.mouse.move(rectA.x + 45, rectA.y + 8)
    assert.equal((await state('routeAmounts')).rateB[1], .87)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal((await state('routeAmounts')).rateB[1], .5)
    assert.equal(await rack.locator('.amount').count(), 0)
    await rate.click()
    const amount = slider('LFO A amount · Rate')
    await rack.getByRole('button', {name:/Type LFO A amount/}).click()
    const exact = rack.getByLabel('Amount %', {exact:true})
    await exact.fill('101')
    await exact.press('Enter')
    assert.equal((await state('routeAmounts')).rateB[1], .5)
    await exact.fill('-12.75')
    await exact.press('Enter')
    assert.equal((await state('routeAmounts')).rateB[1], -.1275)
    await amount.press('Home')
    await rack.locator('route-range').getByRole('checkbox').check()
    const lower = slider('Min endpoint')
    await lower.press('End')
    assert.equal((await state('routeRanges')).rateB[1].min,12)
    await lower.press('Home')
    assert.equal((await state('routeRanges')).rateB[1].min,.01)
    await checkRouteDisplay(rack.locator('.amount'), '-100%')
    await shell.screenshot({ path: '.cache/lfo-range.png' })
    await amount.press('Escape')
    assert.equal((await state('routeAmounts')).rateB[1], -1)
    assert.ok((await state('routeRanges')).rateB[1])
    assert.equal(await patch.locator('.route').count(), 2)
    await shell.screenshot({ path: '.cache/lfo-connected.png' })
    const edits = await view.evaluate(el => el.edits.length)
    await view.evaluate(el => el.addEventListener('open-apps', e => { el.destination = e.detail }))
    await button('Go to LFO B · Rate · LFO A -100%').click()
    assert.equal(await view.evaluate(el => el.destination), 'rateB')
    assert.equal(await view.evaluate(el => el.edits.length), edits)
    await rate.click()
    await button('Disconnect').click()
    assert.deepEqual(await state('routes'), { phaseA:4 })

    await open('A')
    const before = await screen()
    await view.evaluate(el => el.renderAt(3.4))
    assert.notEqual(before, await screen())
    const expected = await view.evaluate(el => [...'ABCDEFGH'].map(id =>
      window.model.oscillator(el.settings, id, el.seconds) * el.settings['depth' + id]))
    const output = []
    for (const id of 'ABCDEFGH') {
      await open(id)
      output.push(await voice(id).locator('.readout span').textContent())
    }
    assert.deepEqual(output.map(parseFloat), expected.map(value => Number(value.toFixed(1))))

    await open('F')
    assert.equal(await button('Edit LFO F').getAttribute('aria-pressed'), 'true')
    // A letter starts FM at 25 % and the same letter stops it.
    const plain = await voice('F').locator('.scope .trace').getAttribute('d')
    await button('LFO F · FM from C').click()
    assert.deepEqual([await state('fmFromF'), await state('fmF')], ['C', 25])
    assert.notEqual(await voice('F').locator('.scope .trace').getAttribute('d'), plain)
    await button('LFO F · FM from C').click()
    assert.deepEqual([await state('fmFromF'), await state('fmF')], ['C', 0])
    await slider('Fold').press('End')
    await slider('Squish').press('Home')
    assert.deepEqual([await state('foldF'), await state('squishF')], [100, -100])
    await shell.screenshot({ path: '.cache/lfo-wave.png' })
    await slider('Fold').press('Home')
    // The arrow under a dial turns A–D to E–H. It lights for a hidden cable.
    await button('LFO E–H · Squish').click()
    await button('LFO G · Squish').click()
    assert.equal((await state('routes')).squishF, 128)
    await button('LFO A–D · Squish').click()
    assert.ok(await button('LFO E–H · Squish').evaluate(el => el.hasAttribute('data-lit')))
    await button('LFO E–H · Squish').click()
    await button('LFO G · Squish').click()
    await button('Disconnect').click()

    // The graph shapes the same envelope as the dials and switches it on.
    await open('G')
    const pad = rack.locator('envelope-pad')
    const handle = name => button(name + ' handle', pad)
    const pull = async (name, across, down) => {
      const box = await handle(name).boundingBox()
      const x = box.x + box.width / 2, y = box.y + box.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + across, y + down, { steps: 5 })
      await page.mouse.up()
    }
    const plot = await pad.locator('.plot').boundingBox()
    assert.equal(await state('envelopeG'), false)
    const was = { attack: await state('attackG'), sustain: await state('sustainG') }
    // The graph is four seconds wide, so this is half a second.
    await pull('Attack', plot.width / 8, 0)
    assert.equal(await state('envelopeG'), true)
    assert.ok(Math.abs(await state('attackG') - was.attack - .5) < .02)
    await pull('Decay', 0, plot.height / 5)
    // One pixel is a little more than 1 % here.
    assert.ok(Math.abs(await state('sustainG') - was.sustain + 20) <= 1.5)
    assert.equal(await state('decayG'), .6)
    // Up is a fast start for the attack and a late fall for the decay. The
    // handle stays under the pointer, so each bend can be told from its place.
    await pull('Attack bend', 0, -plot.height / 4)
    assert.ok(Math.abs(await state('attackCurveG') - 27) <= 3, String(await state('attackCurveG')))
    await pull('Decay bend', 0, -plot.height / 8)
    assert.ok(await state('decayCurveG') < -15)
    await shell.screenshot({ path: '.cache/lfo-envelope.png' })
    await handle('Attack bend').dblclick()
    assert.equal(await state('attackCurveG'), 0)
    // Esc puts a drag back.
    const held = await handle('Release').boundingBox(), release = await state('releaseG')
    await page.mouse.move(held.x + 12, held.y + 12)
    await page.mouse.down()
    await page.mouse.move(held.x - 60, held.y + 12, { steps: 3 })
    assert.ok(await state('releaseG') < release)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await state('releaseG'), release)
    await handle('Delay').press('ArrowRight')
    assert.equal(await state('delayG'), .1)
    await slider('Delay').press('Home')
    assert.equal(await state('delayG'), 0)
    // Pointing it at something that is off turns that on as well.
    await button('LFO G · Envelope moves Fold').click()
    assert.deepEqual([await state('envelopeToG'), await state('foldG')], ['Fold', 50])
    await open('A')

    for (const width of [810, 660, 500, 390, 320, 278]) {
      await page.setViewportSize({ width, height: 760 })
      await shell.evaluate(el => {
        const { defaults, palette, updateWindowStyle } = window.model
        updateWindowStyle(el.style, { ...defaults, ...palette('Amiga Workbench') })
      })
      const result = await layout()
      assert.deepEqual(result.overflow, [], JSON.stringify(result))
      assert.equal(await rack.locator('.scope:visible').count(), 1)
      if (width === 390) {
        const readVoice = id => Promise.all(['shape', 'rate', 'depth'].map(key => state(key + id)))
        const expectedVoices = { A: await readVoice('A'), C: await readVoice('C') }
        for (const id of ['A', 'C', 'A']) {
          await open(id)
          const lane = voice(id)
          assert.ok(await lane.getByRole('combobox', { name: 'LFO ' + id + ' · Waveform' }).isVisible())
          assert.ok(await slider('Depth', lane).isVisible())
          assert.deepEqual(await readVoice(id), expectedVoices[id])
        }
        await open('D')
        assert.ok(await slider('Depth', voice('D')).isVisible())
        await shell.screenshot({ path: '.cache/lfo-phone.png' })
        await open('B')
        await rate.click()
        await rate.click()
        await checkRouteDisplay(rack.locator('.amount'), '-100%')
        await button('Disconnect').click()
      }
    }
    // A visible unpatched rack reads the supplied clock. Pausing, reducing
    // motion, and hiding the window must not leave a free-running animation.
    await page.setViewportSize({ width: 1240, height: 820 })
    await open('A')
    await view.evaluate(el => {
      el.renderAt(4, { ...window.model.defaults })
      el.playing = true
    })
    const start = await screen()
    await view.evaluate(el => { el.seconds = 4.8 })
    await page.waitForFunction(previous => document.querySelector('#lfo instrument-view').shadowRoot
      .querySelector('lfo-rack').shadowRoot.querySelector('.scope .trace').getAttribute('d') !== previous, start)
    // The desk pushes audio frames between visible meter ticks. An unpatched
    // rack paints only the last frame in the burst on its next tick.
    const pending = await rack.evaluate(async el => {
      const read = () => el.shadowRoot.querySelector('.scope .readout b').textContent
      const initial = read()
      for (const rateA of [0.55, 0.75]) {
        el.live = { ...el.live, rateA }
        await el.updateComplete
      }
      return [initial, read()]
    })
    assert.deepEqual(pending, ['0.25 Hz', '0.25 Hz'])
    await voice('A').locator('.scope').getByText('0.75 Hz', { exact: true }).waitFor()
    await view.evaluate(el => {
      el.renderAt(el.seconds)
      el.playing = false
    })
    const paused = await screen()
    await view.evaluate(el => { el.seconds = 5.1 })
    await page.waitForTimeout(120)
    assert.equal(await screen(), paused)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await view.evaluate(el => { el.playing = true })
    await rack.locator('.scope circle').first().waitFor({ state: 'detached' })
    const still = await screen()
    await view.evaluate(el => { el.seconds = 5.5 })
    await page.waitForTimeout(120)
    assert.equal(await screen(), still)
    // The authored edit precedes its single new playback snapshot. A stable
    // desk will reuse that snapshot, so there is no later frame to unblock it.
    const reading = await rack.evaluate(async el => {
      const read = () => el.shadowRoot.querySelector('.scope .readout b').textContent
      el.settings = { ...el.settings, rateA: 0.45 }
      await el.updateComplete
      const before = read()
      el.live = el.settings
      await el.updateComplete
      return [before, read()]
    })
    assert.notEqual(reading[0], '0.45 Hz')
    assert.equal(reading[1], reading[0])
    await voice('A').locator('.scope').getByText('0.45 Hz', { exact: true }).waitFor()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await rack.locator('.scope circle').first().waitFor({ state: 'attached' })
    await profileDestinations(rack, false)
    await button('Fold LFO Studio', shell).click()
    await page.waitForTimeout(100)
    const hidden = await screen()
    await view.evaluate(el => { el.seconds = 6 })
    await page.waitForTimeout(120)
    assert.equal(await screen(), hidden)
    await profileDestinations(rack, true)
    // A live frame and a new settings object can arrive together. The
    // folded rack should skip both and pick up the latest route on reveal.
    const updates = await rack.evaluate(async el => {
      let count = 0
      const hook = { hostUpdated() { count++ } }
      el.addController(hook)
      try {
        for (const routes of [{ mist: 1 }, { mist: 2 }]) {
          el.settings = { ...el.settings, routes }
          el.live = { ...el.settings, mist: 21 }
          await el.updateComplete
        }
        return count
      } finally {
        el.removeController(hook)
      }
    })
    assert.equal(updates, 0)
    assert.equal(await rack.locator('.route').count(), 0)
    await rack.evaluate(el => {
      const patch = el.shadowRoot.querySelector('lfo-patch')
      const first = { hostUpdated() {
        patch.removeController(first)
        el.firstRows = [...patch.shadowRoot.querySelectorAll('.route')].map(button => button.ariaLabel)
      } }
      patch.addController(first)
    })
    await shell.evaluate(el => el.expand())
    await rack.getByRole('button', { name: /Go to Mist density · LFO B/ }).waitFor()
    assert.deepEqual(await rack.evaluate(el => el.firstRows), ['Go to Mist density · LFO B +100%'])
    assert.equal(await rack.locator('.route').count(), 1)
    console.log('LFO Studio · eight LFOs, FM, Fold, Squish, scopes, knobs, the envelope graph, pinning, routing, clock and narrow layouts passed')
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(viewport)
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  }
}

// A reused button alone cannot prove that its destination was not rebuilt.
// Count reads of one mapping alongside actual rack renders, without timing gates.
async function profileDestinations(rack, folded) {
  const rows = await rack.evaluate(async el => {
    const patch = el.shadowRoot.querySelector('lfo-patch')
    const before = { settings: el.settings, live: el.live }
    const others = window.mappable.filter(k => k !== 'flow').slice(0, 47)
    let reads = 0, renders = 0
    const hook = { hostUpdated() { renders++ } }
    const routeRanges = new Proxy({}, { get(_, key) { if (key === 'flow') reads++ } })
    const update = async (settings, n) => {
      el.settings = settings
      el.live = { ...settings, flow: n }
      await el.updateComplete
      await patch.updateComplete
    }
    const rows = []
    el.addController(hook)
    try {
      for (const count of [0, 48]) {
        const routes = count ? { flow: 1, ...Object.fromEntries(others.map(k => [k, 2])) } : {}
        let settings = { ...window.model.defaults, routes, routeRanges }
        await update(settings, 0)
        for (const type of ['live', 'unrelated', 'routing']) {
          reads = renders = 0
          const start = performance.now()
          for (let n = 1; n <= 4; n++) {
            if (type === 'unrelated') settings = { ...settings, audioPad: n }
            if (type === 'routing') settings = { ...settings, routes: n % 2 ? { ...routes, flow: 4 } : routes }
            await update(settings, n)
          }
          rows.push({ count, type, reads, renders, ms: performance.now() - start,
            shown: patch.shadowRoot.querySelectorAll('.route').length })
        }
      }
      return rows
    } finally {
      el.removeController(hook)
      Object.assign(el, before)
      await el.updateComplete
      await patch.updateComplete
    }
  })
  for (const row of rows) {
    const reason = JSON.stringify({ folded, ...row })
    const polled = row.type === 'live' && row.count === 0
    assert.equal(row.renders, folded || polled ? 0 : 4, reason)
    assert.equal(row.reads, folded || row.type !== 'routing' ? 0 : row.count ? 4 : 2, reason)
    assert.equal(row.shown, folded ? 0 : row.count, reason)
  }
  console.log('LFO', folded ? 'folded' : 'visible',
    rows.map(r => r.type + '/' + r.count + ' ' + r.ms.toFixed(1) + 'ms').join(' · '))
}
