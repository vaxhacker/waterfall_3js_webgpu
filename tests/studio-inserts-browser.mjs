import assert from 'node:assert/strict'

/** Real Lit controls on a dry strip. Worklets are exercised with no output
 * device using the same insert graph as an instrument, return or Master. */
export async function checkStudioInserts(page, capture) {
  const previous = page.viewportSize()
  await page.setViewportSize({ width: 1040, height: 980 })
  await page.evaluate(() => {
    const { defaults, updateWindowStyle } = window.model
    const host = document.createElement('main')
    host.id = 'studio-test'
    host.style.cssText = 'position:fixed;top:0;left:0;z-index:1200;background:#111a21;overflow:auto;max-height:100vh;width:930px'
    updateWindowStyle(host.style, defaults)
    host.show = async effect => {
      const face = document.createElement(effect.toLowerCase() + '-device')
      const s = { ...defaults, effectChains: { Falls: [effect] }, audioTempo: 120 }
      Object.assign(face, { settings: s, base: s, track: 'Falls', pins: [] })
      face.addEventListener('tune', e => { face.settings = face.base = { ...face.settings, ...e.detail } })
      host.replaceChildren(face)
      await face.updateComplete
    }
    document.body.append(host)
  })
  const host = page.locator('#studio-test')
  try {
    for (const id of ['RIPTIDE', 'MISTBANK', 'UNDERTOW']) {
      await host.evaluate((el, id) => el.show(id), id)
      const face = host.locator(id.toLowerCase() + '-device')
      const pick = host.getByRole('combobox', { name: id + ' preset', exact: true })
      const get = k => face.evaluate((el, k) => el.settings['audioFxFalls' + k], k)
      const menu = async (label, index, count) => {
        const trigger = face.getByRole('combobox', { name: label, exact: true })
        await trigger.click()
        const choices = face.getByRole('listbox', { name: label, exact: true }).getByRole('option')
        assert.equal(await choices.locator('svg').count(), count ?? await choices.count())
        await choices.nth(index).click()
        return trigger
      }
      if (id === 'RIPTIDE') {
        for (const field of ['Limiter', 'Makeup']) {
          const key = face.getByRole('button', { name: field, exact: true })
          const before = await get('Rip' + field)
          await key.click()
          assert.equal(await get('Rip' + field), 1 - before)
          assert.equal(await key.getAttribute('aria-pressed'), String(!before))
          await key.press('Space')
          assert.equal(await get('Rip' + field), before)
        }
        const routes = await menu('Route', 8, 9)
        assert.equal(await get('RipRoute'), 8)
        await routes.click()
        await routes.press('Home')
        await routes.press('Enter')
        assert.equal(await get('RipRoute'), 0)
        await pick.selectOption({ label: 'Furnace spray' })
        assert.equal(await get('RipValve'), 1)
        assert.equal(await get('RipRoute'), 2)
        await menu('B filter', 4, 5)
        assert.equal(await get('RipBMode'), 4)
        await menu('Circuit', 2, 5)
        assert.equal(await get('RipCircuit'), 2)
        await menu('Curve', 4, 6)
        assert.equal(await get('RipCurve'), 4)
      } else if (id === 'UNDERTOW') {
        const key = name => face.getByRole('button', { name, exact: true })
        const hints = await face.evaluate(el => [...el.shadowRoot.querySelectorAll('button[data-setting]')]
          .map(key => [key.dataset.tip, key.ariaDescription]))
        assert.equal(hints.length, 13)
        assert.ok(hints.every(([tip, spoken]) => tip && spoken === tip))
        assert.ok(await face.getByText('Playback stopped', { exact: true }).isVisible())
        const pads = face.locator('.pad')
        assert.equal(await pads.count(), 12)
        const sharp = pads.nth(1)
        const surface = async el => {
          await Promise.all(el.getAnimations().map(animation => animation.finished))
          return getComputedStyle(el).background
        }
        const resting = await sharp.evaluate(surface)
        await pads.first().press('Tab')
        assert.ok(await sharp.evaluate(el => el.matches(':focus-visible')))
        assert.notEqual(await sharp.evaluate(surface), resting)
        await sharp.press('Tab')
        assert.equal(await sharp.evaluate(surface), resting)
        await key('G · Glass canyon').click()
        assert.equal(await get('Tow3Feedback'), 58)
        await menu('Band 2 type', 5)
        assert.equal(await get('Tow2Type'), 5)
        await key('Store').click()
        await key('C · Shore break').click()
        await pick.selectOption({ label: 'Clear water' })
        assert.equal(await get('Tow2Type'), 0)
        await key('C · Stored sound 1').click()
        assert.equal(await get('Tow2Type'), 5)
        await key('Factory').click()
        await key('C · Shore break').click()
        assert.equal(await get('Tow2Type'), 1)
        const scope = face.locator('undertow-scope')
        const first = scope.locator('.split').first()
        const tag = first.locator('b')
        const beforeFocus = await tag.evaluate(surface)
        await first.press('ArrowRight')
        assert.notEqual(await tag.evaluate(surface), beforeFocus)
        assert.equal(await get('TowLow'), 141)
        const handle = scope.getByRole('slider', { name: 'Band 2 Level', exact: true })
        const number = handle.locator('b')
        const beforeLevel = await number.evaluate(surface)
        await handle.press('ArrowDown')
        assert.equal(await tag.evaluate(surface), beforeFocus)
        assert.notEqual(await number.evaluate(surface), beforeLevel)
        assert.equal(await get('Tow2Level'), -.1)
        const drag = async (x, y, dx, dy) => {
          await page.mouse.move(x, y)
          await page.mouse.down()
          await page.mouse.move(x + dx, y + dy, { steps: 4 })
          await page.mouse.up()
        }
        const point = await first.boundingBox()
        await drag(point.x + point.width / 2, point.y + point.height / 2, 40, 0)
        assert.ok(await get('TowLow') > 200)
        await first.press('End')
        assert.equal(await scope.locator('.handle:not(.split)').count(), 1)
        assert.equal(await get('TowMid'), 820)
        await first.dblclick()
        assert.equal(await get('TowLow'), 140)
        assert.equal(await scope.locator('.handle:not(.split)').count(), 4)
        // Start on each band edge in the plot, well below the frequency tags.
        const plot = await scope.locator('svg').boundingBox()
        const at = hz => plot.x + plot.width * Math.log10(hz / 20) / 3
        const shift = Math.round(plot.width * Math.log10(2) / 3)
        await drag(at(140), plot.y + 63, shift, 0)
        await drag(at(820), plot.y + 97, -shift, 0)
        await drag(at(4600), plot.y + 40, shift, 0)
        const ratio = 1000 ** (shift / plot.width)
        assert.equal(await get('TowLow'), Math.round(140 * ratio))
        assert.equal(await get('TowMid'), Math.round(820 / ratio))
        assert.equal(await get('TowHigh'), Math.round(4600 * ratio))
        assert.equal(await get('Tow2Level'), -.1)
        await key('C · Shore break').click()
        const levelBox = await handle.boundingBox()
        await drag(levelBox.x + levelBox.width / 2, levelBox.y + levelBox.height / 2, 0, -9)
        assert.equal(await get('Tow2Level'), 6)
        assert.equal(await get('TowMid'), 820)
        await key('Tone').click()
        await menu('Band 2 detector', 3, 4)
        assert.equal(await get('Tow2Detector'), 3)
        await pick.selectOption({ label: 'Strike' })
        assert.equal(await get('Tow2Strike'), 12)
        await key('Store').click()
        await key('C · Shore break').click()
        await pick.selectOption({ label: 'Clear water' })
        await key('C · Stored sound 1').click()
        assert.equal(await get('Tow2Strike'), 12)
        await key('Factory').click()
        assert.equal(await scope.locator('.handle').count(), 5)
        await key('C · Shore break').click()
        assert.equal(await get('Tow2Strike'), 0)
        assert.equal(await get('TowLow'), 140)
        await key('Band 4 Solo').click()
        assert.equal(await get('Tow4Solo'), 1)
        await key('Routes').click()
        await face.locator('.patch').waitFor()
        const settle = () => face.locator('.chassis').evaluate(async panel => {
          await Promise.all(panel.getAnimations().map(a => a.finished))
        })
        await settle()
        const destinations = new Set()
        for (const group of ['Main', 'Band 1', 'Band 2', 'Band 3', 'Band 4']) {
          await key(group).click()
          const keys = await face.locator('.destination parameter-routes').evaluateAll(rows => rows.map(el => el.param))
          assert.equal(keys.length, group === 'Main' ? 12 : 26)
          for (const k of keys) destinations.add(k)
        }
        assert.equal(destinations.size, 116)
        await key('Routes').click()
        await face.locator('.front').waitFor()
        await settle()
        for (const tab of ['Tone', 'Shape', 'Gate', 'Feedback', 'Drive']) {
          await key(tab).click()
          assert.equal(await key(tab).getAttribute('aria-pressed'), 'true')
        }
      } else {
        const choose = async (button, name) => {
          await button.click()
          const item = face.getByRole('option', { name, exact: true })
          assert.equal(await item.locator('svg').count(), 1)
          await item.click()
        }
        const mix = await get('MistMix')
        const lock = face.getByRole('button', { name: 'Lock mix' })
        await lock.click()
        await choose(pick, 'Dotted spill')
        assert.equal(await get('MistMix'), mix)
        assert.equal(await lock.textContent(), `Lock mix · ${mix}%`)
        assert.match(await face.locator('.times').innerText(), /375 ms/)
        const clock = face.getByRole('slider', { name: 'Pre-delay clock' })
        const feel = face.getByRole('radiogroup', { name: 'Note timing' })
        assert.equal(await clock.getAttribute('aria-valuetext'), '2 per beat · 375 ms')
        await feel.getByRole('radio', { name: 'Straight' }).click()
        assert.equal(await clock.getAttribute('aria-valuetext'), '2 per beat · 250 ms')
        await page.keyboard.press('ArrowRight')
        assert.equal(await get('MistFeel'), 1)
        assert.equal(await clock.getAttribute('aria-valuetext'), '2 per beat · 167 ms')
        await clock.press('Home')
        assert.equal(await get('MistClock'), 0)
        await clock.press('ArrowRight')
        assert.equal(await get('MistClock'), 7)
        await clock.press('End')
        assert.equal(await get('MistClock'), 1)
        assert.equal(await get('MistMix'), mix)
        await lock.click()
        await choose(pick, 'Candle vault')
        assert.equal(await get('MistMix'), 36)
        assert.equal(await get('MistValve'), 1)
        // The synced clock uses a beat strip and the three feels have their own pulse pictures.
        assert.equal(await face.locator('beat-strip svg[viewBox="0 0 180 24"]').count(), 1)
        assert.equal(await feel.getByRole('radio').locator('svg').count(), 3)
        await clock.press('End')
        await feel.getByRole('radio', { name: 'Triplet' }).click()
        assert.equal(await get('MistClock'), 1)
        assert.equal(await get('MistFeel'), 1)
        assert.equal(await clock.getAttribute('aria-valuetext'), '1 bar · 1333 ms')
        for (const [label, key, option, index] of [
          ['Balance mode', 'Mode', 'Mid / side', 1], ['Early EQ', 'EarlyShape', 'Low shelf', 0],
          ['Late EQ', 'LateShape', 'High shelf', 2],
        ]) {
          await choose(face.getByRole('combobox', { name: label, exact: true }), option)
          assert.equal(await get(`Mist${key}`), index)
        }
        const tube = face.locator('valve-tube button')
        await tube.press('Enter')
        const valve = face.getByRole('combobox', { name: 'Valve', exact: true })
        await valve.press('End')
        await valve.press('Escape')
        assert.equal(await get('MistValve'), 1)
        await choose(tube, '12AU7')
        assert.equal(await get('MistValve'), 2)
        await choose(tube, 'Original')
        assert.equal(await get('MistValve'), 0)
        assert.equal(await face.locator('.socket[data-hot]').count(), 0)
        await choose(pick, 'Candle vault')
      }
      for (const width of [960, 750, 620, 485, 390, 320, 270, 242]) {
        const overflow = await host.evaluate(async (el, w) => {
          el.style.width = w + 'px'
          await new Promise(requestAnimationFrame)
          const face = el.firstElementChild
          return [face, ...face.shadowRoot.querySelectorAll('section, .dials, .display, .device-choice, picture-choice, .screen, .valve-bank')]
            .filter(x => x.scrollWidth > x.clientWidth + 1)
            .map(x => [w, x.className || x.localName, x.clientWidth, x.scrollWidth])
        }, width)
        assert.deepEqual(overflow, [], id + ' ' + JSON.stringify(overflow))
        if (id === 'RIPTIDE') {
          // The adjacent pin shares the switch's shadow root. Styling it
          // as a full-width switch can collapse all five routing sockets.
          const sizes = await face.locator('.five .latch parameter-routes button[data-bit]')
            .evaluateAll(keys => keys.map(key => key.getBoundingClientRect().width))
          assert.equal(sizes.length, 10)
          assert.ok(sizes.every(size => size >= 12), JSON.stringify({ width, sizes }))
        }
        if (capture && [960, 390].includes(width)) await capture(face, id, width)
      }
      await face.getByRole('switch', { name: id }).click()
      assert.equal(await get(id === 'UNDERTOW' ? 'TowBypass' : id === 'RIPTIDE' ? 'RipBypass' : 'MistBypass'), 1)
      if (id === 'UNDERTOW') assert.ok(await face.getByText('Bypassed', { exact: true }).isVisible())
    }
    const runs = await page.evaluate(async () => {
      const { createInsert, defaults, deviceKeys } = window.model
      const results = []
      for (const id of ['Falls', 'TapeA', 'TapeB', 'Master']) {
        const rate = 48000, ctx = new OfflineAudioContext(2, rate * .6, rate)
        const keys = deviceKeys(id), src = ctx.createBufferSource()
        src.buffer = ctx.createBuffer(2, rate / 8, rate)
        for (const c of [0, 1]) {
          const data = src.buffer.getChannelData(c)
          for (let i = 0; i < data.length; i++) data[i] = .3 * Math.sin(2 * Math.PI * (381 + 152 * c) * i / rate)
        }
        const rack = createInsert(id, src, ctx.destination)
        const order = ['UNDERTOW', 'RIPTIDE', 'MISTBANK']
        const s = { ...defaults, effectChains: { [id]: order },
          [keys.audioTow2Strike]: 12, [keys.audioTow2Detector]: 1, [keys.audioTow2Mid]: 4,
          [keys.audioRipValve]: 1, [keys.audioMistValve]: 2, [keys.audioMistMix]: 100 }
        if (id === 'Master') rack.updateMaster(s, order)
        else rack.update(s, 0)
        await rack.ready
        const units = order.map(name => rack.studioEffect(name))
        src.start()
        const read = ctx.suspend(.1).then(() => { for (const u of units) u.read(); return ctx.resume() })
        const [pcm] = await Promise.all([ctx.startRendering(), read])
        const left = pcm.getChannelData(0)
        const peak = a => a.reduce((p, x) => Math.max(p, Math.abs(x)), 0)
        results.push({ id, start: peak(left.slice(0, 384)), tail: peak(left.slice(rate / 4)),
          modules: units.map(u => { const m = u.read(); return [m.state, m.valves?.[0]] }) })
        rack.close()
      }
      return results
    })
    for (const row of runs) {
      assert.equal(row.start, 0, JSON.stringify(row))
      assert.ok(row.tail > .00001 && row.tail < 2, JSON.stringify(row))
      assert.deepEqual(row.modules, [['active', undefined], ['active', 1], ['active', 2]], row.id)
    }
    console.log('UNDERTOW, RIPTIDE and MISTBANK panels, locked mix and stereo valve paths', JSON.stringify(runs))
  } finally {
    await host.evaluate(el => el.remove())
    if (previous) await page.setViewportSize(previous)
  }
}
