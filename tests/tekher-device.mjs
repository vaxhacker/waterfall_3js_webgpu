import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

// Nothing is sent to the speaker. Exercise the exact browser graph, its
// shared-clock callback and both channels, including a live suspend point.
async function checkSound(page) {
  const stats = await page.evaluate(async () => {
    const { createTekher, defaults, audioNodes } = window.model
    const time = performance.now()
    let scheduled = 0
    let seconds = 0
    const render = async (patch = {}, rate = 48000, beats = 16, stop = '') => {
      const s = { ...defaults, audioTekher: 78, ...patch }
      const tick = 15 / s.audioTempo
      const length = Math.round(rate * (0.3 + beats * tick))
      const ctx = new OfflineAudioContext(2, length, rate)
      seconds += length / rate
      const nodes = audioNodes(ctx)
      const voice = createTekher(nodes, ctx.destination)
      const begin = performance.now()
      voice.update(s, 0)
      for (let i = 0; i < beats; i++) {
        const due = 0.02 + i * tick + (i % 2 ? tick * s.audioSwing / 100 : 0)
        voice.pulse(s, i, due, tick)
      }
      scheduled += performance.now() - begin
      if (voice.read()?.points.length) throw Error('Announced an event before it fired')
      const suspended = stop ? ctx.suspend(0.21) : undefined
      const rendered = ctx.startRendering()
      if (suspended) {
        await suspended
        if (voice.read()?.points.length !== 2) throw Error('Scheduled ticks appeared too soon')
        if (stop === 'silence') voice.silence()
        if (stop === 'zero') voice.update({ ...s, audioTekher: 0 }, 0.21)
        if (stop === 'close') voice.close()
        await ctx.resume()
      }
      const audio = await rendered
      const points = voice.read()?.points
      voice.close()
      voice.close()
      if (voice.read()) throw Error('Meter survived close')
      const left = audio.getChannelData(0), right = audio.getChannelData(1)
      let peak = 0, energy = 0, width = 0, late = 0
      for (let i = 0; i < length; i++) {
        const p = Math.max(Math.abs(left[i]), Math.abs(right[i]))
        peak = Math.max(peak, p)
        if (i > rate * 0.31) late = Math.max(late, p)
        energy += left[i] ** 2 + right[i] ** 2
        width += (left[i] - right[i]) ** 2
      }
      return {
        peak, rms: Math.sqrt(energy / (2 * length)), stereo: Math.sqrt(width / length), late, left, right,
        steps: points?.length, first: left.findIndex(x => Math.abs(x) > 0.00001) / rate,
      }
    }
    function difference(a, b) {
      let energy = 0
      const n = Math.min(a.left.length, b.left.length)
      for (let i = 0; i < n; i++) energy += (a.left[i] - b.left[i]) ** 2 + (a.right[i] - b.right[i]) ** 2
      return Math.sqrt(energy / (2 * n))
    }
    const dryHit = {
      audioTempo: 120, audioTekherRoll: 0, audioTekherDecay: 40,
      audioTekherGate: 100, audioTekherFeedback: 64,
    }
    const ping = await render(dryHit, 48000, 1)
    const echo = ping.left.findIndex((x, i) => i > 0.16 * 48000 && Math.abs(x) > 0.01) / 48000
    const balance = (at) => {
      let sum = 0
      for (let i = Math.floor(at * 48000); i < Math.floor((at + 0.04) * 48000); i++)
        sum += ping.left[i] ** 2 - ping.right[i] ** 2
      return sum
    }
    const crossed = balance(0.02) * balance(echo) < 0

    // Mute and re-arm before a pending repeat. A closed voice must leave
    // the other sources owned by this same deck alone.
    const ctx = new OfflineAudioContext(2, 24000, 48000)
    const nodes = audioNodes(ctx)
    const pilot = nodes.track(ctx.createConstantSource())
    pilot.offset.value = 0.05
    pilot.connect(ctx.destination)
    pilot.start(0.35)
    pilot.stop(0.45)
    const restarting = createTekher(nodes, ctx.destination)
    const patch = { ...defaults, ...dryHit, audioTekher: 75 }
    restarting.update(patch, 0)
    restarting.pulse(patch, 0, 0.02, 0.125)
    const cut = ctx.suspend(0.1), arm = ctx.suspend(0.15), dispose = ctx.suspend(0.3)
    const output = ctx.startRendering()
    await cut
    restarting.update({ ...patch, audioTekher: 0 }, 0.1)
    await ctx.resume()
    await arm
    const rest = { ...patch, audioTekherGate: 0 }
    restarting.update(rest, 0.15)
    restarting.pulse(rest, 1, 0.17, 0.125)
    await ctx.resume()
    await dispose
    restarting.close()
    await ctx.resume()
    const channel = (await output).getChannelData(0)
    const leak = channel.slice(9600, 13200).some(x => Math.abs(x) > 0.0001)
    const sibling = channel[19200]
    const ordinary = await render()
    const again = difference(ordinary, await render())
    const changes = {}
    for (const [key, value] of Object.entries({
      audioTekher: 40, audioTekherA: 3, audioTekherB: 4, audioTekherShift: 1, audioTekherFills: 0,
      audioTekherSeed: 17, audioTekherRoute: 2, audioTekherDepth: -80, audioTekherGate: 51,
      audioTekherRoll: 0, audioTekherSnap: 1, audioTekherBend: 20, audioTekherFM: 80,
      audioTekherDecay: 100, audioTekherFeedback: 0, audioSwing: 42, audioRoot: 137, audioTempo: 120,
    })) changes[key] = difference(ordinary, await render({ [key]: value }))
    const stress = {
      audioTempo: 200, audioSwing: 50, audioRoot: 330, audioTekher: 100, audioTekherFeedback: 82,
      audioTekherA: 1, audioTekherB: 1, audioTekherGate: 100, audioTekherRoll: 100, audioTekherFM: 100,
      audioTekherBend: 100, audioTekherDecay: 640, audioTekherSnap: 100, audioTekherRoute: 2, audioTekherDepth: 100,
    }
    const rates = []
    for (const rate of [32000, 44100, 48000, 96000]) {
      const { peak, rms, stereo, first, steps } = await render({}, rate)
      const extreme = await render(stress, rate, 32)
      rates.push({ rate, peak, rms, stereo, first, steps, high: extreme.peak, highRms: extreme.rms })
    }
    const capped = difference(await render(stress), await render({ ...stress, audioTekherFeedback: 999 }))
    const off = (await render({ audioTekher: 0 })).peak
    const gate = (await render({ audioTekherGate: 0 })).peak
    const stopped = []
    for (const type of ['zero', 'silence', 'close']) {
      const { peak, late } = await render({}, 48000, 12, type)
      stopped.push({ type, peak, late })
    }
    return { rates, stopped, echo, crossed, leak, sibling, changes, capped, off, gate, again, scheduled, seconds, total: performance.now() - time }
  })
  console.log('Tekher offline DSP', stats.rates, 'scheduling ms per audio second', stats.scheduled / stats.seconds)
  assert.ok(Math.abs(stats.echo - (0.02 + 22.5 / 120)) < 0.01, `Echo onset ${stats.echo}`)
  assert.equal(stats.crossed, true)
  assert.equal(stats.leak, false)
  assert.ok(Math.abs(stats.sibling - 0.05) < 0.0001)
  // The pure PCM checks are exact. Browser summation of simultaneous
  // Web Audio sources can differ slightly between offline contexts.
  assert.ok(stats.again < 0.00005)
  assert.ok(stats.capped < 0.0002)
  assert.equal(stats.off, 0)
  assert.equal(stats.gate, 0)
  for (const { type, peak, late } of stats.stopped) {
    assert.ok(peak > 0.05 && late < 1e-6, `${type} left a tail of ${late}`)
  }
  for (const [key, change] of Object.entries(stats.changes))
    assert.ok(change > 0.0001, `${key} produced a difference of ${change}`)
  for (const { rate, peak, rms, stereo, first, steps, high, highRms } of stats.rates) {
    assert.ok(peak > 0.1 && peak < 0.66 && high > 0.1 && high < 0.66, `Unbounded peak at ${rate}`)
    assert.ok(rms > 0.015 && stereo > 0.001 && highRms < 0.5)
    assert.ok(Math.abs(first - 0.02) < 0.001)
    assert.equal(steps, 16)
  }
}

export async function checkTekher(page) {
  await checkSound(page)
  await page.evaluate(() => {
    const { defaults, updateWindowStyle, palette, applyPatch } = window.model
    const el = document.createElement('tekher-studio')
    el.id = 'tekher-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:min(900px,100vw);max-height:100dvh;overflow:auto;z-index:1000'
    el.theme = name => updateWindowStyle(el.style, { ...defaults, ...palette(name), theme: name })
    el.theme('Lagoon')
    el.settings = { ...defaults, audioRoot: 98, audioLevel: 27, audioTempo: 124, audioMixFallsSolo: 1 }
    el.pins = []
    el.writes = []
    el.signals = []
    el.reads = 0
    el.readVoice = () => {
      el.reads++
      return { time: 1, note: 2, points: [[0, -1], [1, 0], [2, 3]], level: 0.5 }
    }
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = applyPatch(el.settings, detail)
    })
    for (const type of ['pin-setting', 'map-lfo', 'toggle-audio', 'instrument-note', 'get-audio'])
      el.addEventListener(type, ({ detail }) => el.signals.push([type, detail]))
    document.body.append(el)
  })
  const host = page.locator('#tekher-test')
  const button = name => host.getByRole('button', { name, exact: true })
  const dial = name => host.getByRole('slider', { name, exact: true })
  const field = name => host.getByRole('combobox', { name, exact: true })
  const read = key => host.evaluate((el, k) => el.settings[k], key)
  const writes = () => host.evaluate(el => el.writes.length)
  const preset = field('BAD MATH preset')
  const apply = button('Apply BAD MATH preset')
  const phase = host.locator('.phase')
  const drag = async (control, dx, dy) => {
    await control.scrollIntoViewIfNeeded()
    const box = await control.boundingBox()
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    const before = await writes()
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 6 })
    await page.mouse.up()
    assert.ok(await writes() >= before + 2)
  }
  try {
    assert.equal(await writes(), 0)
    assert.equal(await host.evaluate(el => el.reads), 0)
    assert.match(await phase.innerText(), /A\+B in 35/)
    await preset.focus()
    await preset.press('Escape')
    assert.equal(await writes(), 0)
    for (const name of ['Iron teeth', 'Glass shaft', 'Fault line', 'Undertow', 'Split axle']) {
      const start = await writes()
      await preset.selectOption({ label: name })
      assert.equal(await writes(), start + 1)
      assert.equal(await preset.inputValue(), name)
      assert.equal(await apply.count(),0)
      assert.ok(await read('audioTekher') > 0, 'a chosen sound can be heard')
      assert.equal(await read('audioTempo'), 124)
      assert.equal(await read('audioLevel'), 27)
      assert.equal(await read('audioMixFallsSolo'), 1)
      if (name === 'Fault line') assert.match(await phase.innerText(), /No overlap/)
    }
    await host.evaluate(el => { el.settings = { ...el.settings, audioTekher: 0 } })
    assert.equal(await host.locator('.route h3 small').innerText(), '78%')
    await dial('B offset').press('ArrowRight')
    assert.equal(await read('audioTekherShift'), 1)
    assert.match(await phase.innerText(), /A\+B in 15/)
    await dial('Clock B period').press('ArrowRight')
    assert.equal(await read('audioTekherB'), 8)
    await drag(dial('Clock A period'), 54, 0)
    assert.ok((await read('audioTekherA')) >= 10)
    await button('Edit value · Clock A period').click()
    const exact = host.getByLabel('Exact value · Clock A period')
    await exact.fill('13')
    await exact.press('Enter')
    assert.equal(await read('audioTekherA'), 13)
    await field('Clock B destination').selectOption({ label: 'Decay' })
    assert.equal(await read('audioTekherRoute'), 2)
    assert.equal(await host.locator('.destination').textContent(), 'B → Decay')
    assert.equal(await read('audioTekherA'), 13)
    const pad = host.getByRole('group', { name: 'FM depth and decay' })
    await drag(pad, 55, -33)
    assert.ok(await read('audioTekherFM') > 60)
    const length = await read('audioTekherDecay')
    assert.ok(length > 380)
    await pad.press('Shift+ArrowDown')
    assert.equal(await read('audioTekherDecay'), length - 10)
    assert.equal(await dial('Decay').inputValue(), String(length - 10))
    const surface = await pad.boundingBox()
    await page.mouse.move(surface.x + 40, surface.y + 40)
    await page.mouse.down()
    const afterCut = await host.evaluate(async el => {
      el.scene = {}
      el.settings = { ...el.settings, audioTekherFM: 30, audioTekherDecay: 420 }
      await el.updateComplete
      return el.writes.length
    })
    await page.mouse.move(surface.x + 80, surface.y + 80)
    await page.mouse.up()
    assert.equal(await writes(), afterCut, 'a held pad cannot retune the next scene')
    await button('Cut feedback').click()
    assert.equal(await read('audioTekherFeedback'), 0)
    await button('Pin Clock B period').click()
    await button('LFO A · Clock B destination').click()
    await checkSidechain(button('Sidechain · Feedback'), 'audioTekherFeedback')
    await host.evaluate(el => { el.running = true })
    assert.match(await host.getByRole('status').first().innerText(), /Raise Level/)
    await drag(dial('Level'), 0, -40)
    assert.ok(await read('audioTekher') > 0)
    assert.match(await host.getByRole('status').first().innerText(), /Another strip soloed/)
    await host.getByRole('img', { name: 'Live gate events' }).waitFor({ timeout: 2000 })
    assert.match(await phase.innerText(), /Step 3/)
    assert.equal(await host.locator('.events .skip').count(), 1)
    assert.equal(await host.locator('.events .hit').count(), 1)
    assert.equal(await host.getByRole('meter').getAttribute('aria-valuenow'), '-6.0')
    await dial('Loop length').press('Home')
    await dial('Memory').press('End')
    await button('Freeze pattern').click()
    assert.equal((await read('audioTekherLoop')).split(',').length, 1)
    assert.equal(await button('Freeze pattern').getAttribute('aria-pressed'), 'true')
    await dial('Loop length').press('End')
    assert.match(await host.locator('.legend b').innerText(), /Held 1$/im)
    await button('Freeze pattern').click()
    assert.equal(await read('audioTekherLoop'), '')
    assert.match(await host.locator('.legend b').innerText(), /Loop 32/i)
    await dial('Memory').press('Home')
    await dial('Chance').press('Home')
    assert.match(await host.locator('.timing').innerText(), /Gate closed/)
    await host.evaluate(el => { el.running = false })
    await host.getByRole('img', { name: 'Preview of gate events' }).waitFor()
    const overflow = await host.evaluate(el => {
      const issues = []
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const w of [900, 850, 800, 785, 650, 556, 445, 390, 365, 270, 245]) {
          el.style.width = `${w}px`
          for (const node of [el, ...el.shadowRoot.querySelectorAll('section, flow-slider, tekher-pad, preset-picker, tekher-monitor')]) {
            if (node.scrollWidth > node.clientWidth + 1)
              issues.push([theme, w, node.param ?? node.localName, node.scrollWidth, node.clientWidth])
          }
        }
      }
      return issues
    })
    assert.deepEqual(overflow, [])
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'audioTekherB'],
      ['map-lfo', { key: 'audioTekherRoute', bit: 1 }],
    ])
    assert.ok(await host.evaluate(el => el.writes.every(p => Object.keys(p).every(k => k.startsWith('audioTekher')))))
  } finally {
    await host.evaluate(el => el.remove())
  }
}
