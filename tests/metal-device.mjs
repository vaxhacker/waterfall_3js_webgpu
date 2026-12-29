import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

// Keep the wind and mixer fixed. Each take edits the running Web Audio graph
// halfway through, without opening playback or asking for an input device.
async function renderMetal(page) {
  const takes = await page.evaluate(async () => {
    const { createStudio, defaults } = window.model
    const rate = 32000
    const frames = rate * 1.5
    let seed = 9751
    const noise = Float32Array.from({ length: 3 * rate }, () => {
      seed = (1664525 * seed + 1013904223) >>> 0
      return (seed / 2 ** 32 - .5) * .6
    })
    async function render(patch) {
      const ctx = new OfflineAudioContext(2, frames, rate)
      const wind = ctx.createBuffer(2, noise.length, rate)
      wind.copyToChannel(noise, 0)
      wind.copyToChannel(noise.subarray(129), 1)
      const gorge = ctx.createBuffer(1, 512, rate)
      gorge.getChannelData(0)[0] = 1
      const studio = createStudio(ctx, ctx.destination, {
        noise: wind, start: 0, gorge, rooms: new Map(), recording: Promise.resolve(),
        fields: { request: () => ({ ready: Promise.resolve(), release() {} }) },
      })
      const s = { ...defaults, audioResponse: 0, audioTapeBLevel: -60, audioMixMetalSolo: 1,
        audioNoise: 25, audioDrops: 0, audioRoar: 0, audioField: 0, audioSpray: 0 }
      try {
        studio.update(17, 0, s, 0)
        await studio.ready
        studio.meterLevels('Metal')
        const halfway = ctx.suspend(.5)
        const rendering = ctx.startRendering()
        await halfway
        studio.update(17, 0, { ...s, ...patch }, .5)
        await ctx.resume()
        const pcm = await rendering
        const levels = [...studio.meterLevels('Metal')]
        studio.silence()
        const stopped = studio.meterLevels('Metal').every(n => !n)
        return { samples: pcm.getChannelData(0), levels, stopped }
      } finally {
        studio.close()
      }
    }
    const reference = await render({})
    const cases = {
      level: { audioNoise: 8 }, off: { audioNoise: 0 }, mute: { audioMixMetalMute: 1 },
      send: { audioMixMetalDry: -60, audioMixMetalTapeB: 0, audioTapeBLevel: 0 },
      dryOff: { audioMixMetalDry: -60 }, depth: { audioMetalDepth: 0 }, rate: { audioMetalRate: 1.8 },
      focus: { audioMetalFocus: 12 }, ratio: { audioMetalRatio: 12 },
      root: { audioRoot: 220 }, tempo: { audioTempo: 170 },
      extreme: { audioMetalFocus: 1, audioMetalDepth: 1250, audioMetalRate: 2, audioRoot: 55,
        audioMetalRatio: 2, audioNoise: 100 },
    }
    const report = {}
    for (const [name, patch] of Object.entries({ reference: {}, ...cases })) {
      const { samples, levels, stopped } = name === 'reference' ? reference : await render(patch)
      let peak = 0, before = 0, energy = 0, difference = 0
      for (let i = 0; i < frames; i++) {
        const delta = samples[i] - reference.samples[i]
        if (i < rate * .5) before = Math.max(before, Math.abs(delta))
        if (i >= rate) {
          peak = Math.max(peak, Math.abs(samples[i]))
          energy += samples[i] ** 2
          difference += delta ** 2
        }
      }
      report[name] = { peak, rms: Math.sqrt(energy / (frames - rate)), before, difference, levels, stopped }
    }
    return report
  })
  for (const [name, take] of Object.entries(takes)) {
    assert.ok(take.peak < 1 && take.stopped && take.before === 0, name)
    assert.ok(take.levels.every(Number.isFinite), name)
  }
  for (const name of ['off', 'mute', 'dryOff']) {
    assert.ok(takes[name].peak < .00001, name)
    assert.ok(takes[name].levels.every(peak => peak < .00001), name)
  }
  for (const name of ['depth', 'rate', 'focus', 'ratio', 'root']) {
    assert.ok(takes[name].difference > .1 && takes[name].rms > .0001, name)
  }
  assert.ok(takes.reference.rms > 2 * takes.level.rms)
  assert.ok(takes.reference.rms > 1.5 * takes.focus.rms)
  assert.ok(takes.extreme.rms > takes.reference.rms)
  assert.ok(takes.send.rms > .0001 && takes.send.levels.every(peak => peak < .00001))
  assert.equal(takes.tempo.difference, 0)
  return takes.reference.levels
}

async function checkLayout(host) {
  const issues = await host.evaluate(async el => {
    const errors = []
    const root = el.shadowRoot
    const dials = [...root.querySelectorAll('flow-slider')]
    const targets = [root.querySelector('.plot input'), ...dials.map(d => d.shadowRoot.querySelector('input'))]
    el.style.display = 'block'
    el.style.maxHeight = 'none'
    for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
      el.theme(theme)
      for (const width of [940, 900, 797, 710, 650, 610, 596, 536, 510, 404, 390, 366, 360, 320, 315, 270, 245]) {
        el.style.width = `${width}px`
        let before
        for (const high of [false, true]) {
          el.running = high
          el.settings = el.base = { ...window.model.defaults, audioMixMetalMute: Number(high),
            audioNoise: high ? 100 : 0, audioMetalDepth: high ? 1250 : 0, audioMetalRate: high ? 2 : .05,
            audioMetalRatio: high ? 12 : 2, audioMetalFocus: high ? 12 : 1 }
          await el.updateComplete
          await Promise.all(dials.map(d => d.updateComplete))
          for (const box of [el, ...root.querySelectorAll('article,header,footer,.meter,.scale,.depth,.knob,flow-slider')]) {
            if (box.scrollWidth > box.clientWidth + 1) errors.push([theme, width, box.className || box.localName])
          }
          const scale = root.querySelector('stereo-meter').shadowRoot.querySelectorAll('.scale span')
          const marks = [...scale].map(mark => mark.getBoundingClientRect()).filter(box => box.width)
          if (marks.some((box, i) => i && marks[i - 1].right > box.left))
            errors.push([theme, width, 'overlapping dBFS labels'])
          const now = JSON.stringify(targets.map(input => input.getBoundingClientRect()))
          if (before && before !== now) errors.push([theme, width, 'controls moved'])
          before = now
        }
      }
    }
    return errors
  })
  assert.deepEqual(issues, [])
}

export async function checkMetal(page) {
  const levels = await renderMetal(page)
  await page.evaluate(levels => {
    const { defaults, applyPatch, updateWindowStyle, palette } = window.model
    const el = document.createElement('metal-studio')
    el.id = 'metal-test'
    el.style.cssText = 'position:fixed;top:0;left:0;width:min(900px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    el.theme = theme => updateWindowStyle(el.style, { ...defaults, ...palette(theme), theme })
    el.theme('Lagoon')
    el.settings = el.base = { ...defaults, audioNoise: 20, audioMixMetalPan: 16, routes: { audioMetalRate: 16 } }
    el.pins = []
    el.writes = []
    el.signals = []
    el.reads = []
    el.meterLevels = id => { el.reads.push(id); return levels }
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = el.base = applyPatch(el.base, detail)
    })
    for (const type of ['pin-setting', 'map-lfo', 'toggle-audio', 'instrument-note', 'load-scene'])
      el.addEventListener(type, e => el.signals.push([type, e.detail]))
    document.body.append(el)
  }, levels)
  const host = page.locator('#metal-test')
  const role = (type, name) => host.getByRole(type, { name, exact: true })
  const slider = name => role('slider', name)
  const button = name => role('button', name)
  const picker = role('combobox', 'Metal tone preset')
  const status = () => host.locator('[role=status]').innerText()
  const read = key => host.evaluate((el, k) => el.settings[k], key)
  const patch = p => host.evaluate((el, p) => { el.settings = el.base = { ...el.base, ...p } }, p)
  const writes = () => host.evaluate(el => el.writes.length)
  const image = () => host.locator('canvas').evaluate(canvas => canvas.toDataURL())
  const depth = slider('Sweep depth')
  try {
    assert.equal(await writes(), 0)
    assert.equal(await host.getByRole('slider').count(), 5)
    assert.equal(await host.getByRole('button', { name: /^LFO [A-D] ·/ }).count(), 20)
    assert.equal(await host.getByRole('button', { name: /^Sidechain ·/ }).count(), 5)
    assert.equal(await picker.inputValue(), 'Cold steel')
    assert.match(await status(), /off or paused/)
    const original = await image()
    const box = await depth.boundingBox()
    const x = box.x + box.width * .5, y = box.y + box.height * .5
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + box.height * .3, { steps: 6 })
    assert.ok(await writes() >= 5)
    assert.ok(await read('audioMetalDepth') < 750)
    assert.ok(await host.evaluate(el => el.writes.every(p => Object.keys(p).join() === 'audioMetalDepth')))
    assert.ok(await image() !== original)
    await page.keyboard.press('Escape')
    await page.mouse.move(x, y + box.height * .5)
    await page.mouse.up()
    assert.equal(await read('audioMetalDepth'), 990)
    // Relative travel resumes from a second editor's depth. Escape undoes
    // only the movement since that edit.
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + box.height * .2)
    assert.ok(await read('audioMetalDepth') < 800)
    await patch({ audioMetalDepth: 347 })
    await page.mouse.move(x, y + box.height * .16)
    assert.ok(Math.abs(await read('audioMetalDepth') - 397) < 10)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('audioMetalDepth'), 347)
    await patch({ audioMetalDepth: 990 })
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
      const before = await writes()
      await page.touchscreen.tap(box.x + box.width - 12, box.y + box.height * .6)
      assert.equal(await writes(), before + 1)
      assert.ok(Math.abs(await read('audioMetalDepth') - 500) < 3)
    }
    await depth.press('Home')
    assert.equal(await read('audioMetalDepth'), 0)
    assert.match(await host.locator('.audioMetalRate').innerText(), /Raise depth/)
    await depth.dblclick()
    await depth.focus()
    await page.keyboard.down('ArrowUp')
    await page.keyboard.down('Shift')
    await page.keyboard.up('Shift')
    assert.ok(await depth.evaluate(el => el.hasAttribute('data-manual-hold')))
    await page.keyboard.up('ArrowUp')
    assert.ok(await depth.evaluate(el => !el.hasAttribute('data-manual-hold')))
    assert.equal(await read('audioMetalDepth'), 991)
    await button('Edit value · Sweep depth').click()
    const exact = role('textbox', 'Exact value · Sweep depth')
    await exact.fill('521')
    await exact.press('Enter')
    assert.equal(await read('audioMetalDepth'), 521)
    assert.match(await host.locator('.sweep .scale').innerText(), /779–1821 Hz/)
    assert.equal(await picker.inputValue(), '')
    for (const name of ['Sweep rate', 'Filter focus']) {
      const frame = await image()
      await slider(name).press('End')
      assert.ok(frame !== await image())
    }
    await slider('Ring ratio').press('End')
    assert.match(await host.locator('.audioMetalRatio').innerText(), /1320 Hz/)
    for (const name of (await picker.locator('option').allTextContents()).slice(1)) {
      const before = await writes()
      await picker.selectOption(name)
      await picker.selectOption(name)
      assert.equal(await writes(), before + 1)
      assert.deepEqual(await host.evaluate(el => Object.keys(el.writes.at(-1)).sort()),
        ['audioMetalDepth', 'audioMetalFocus', 'audioMetalRate', 'audioMetalRatio'])
    }
    assert.equal(await read('audioNoise'), 20)
    assert.equal(await read('audioMixMetalPan'), 16)
    assert.deepEqual(await read('routes'), { audioMetalRate: 16 })
    await picker.selectOption('Cold steel')
    await host.evaluate(el => {
      el.base = { ...el.base, routes: { audioMetalRate: 16, audioMetalDepth: 16 }, chainDepth: 100 }
      el.settings = window.model.modulate(el.base, 0, .5)
    })
    assert.equal(await depth.inputValue(), '990')
    assert.equal(await slider('Sweep rate').inputValue(), '0.41')
    assert.match(await host.locator('.motion').innerText(), /Live/)
    assert.match(await host.locator('.audioMetalRate').innerText(), /Live/)
    assert.equal(await picker.inputValue(), 'Cold steel')
    await patch({ routes: {} })
    for (const name of ['Pin Sweep depth', 'LFO B · Filter focus']) await button(name).click()
    await checkSidechain(button('Sidechain · Sweep depth'), 'audioMetalDepth')
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'audioMetalDepth'], ['map-lfo', { key: 'audioMetalFocus', bit: 2 }],
    ])
    assert.deepEqual(await host.evaluate(el => el.reads), [])
    await patch({ audioNoise: 0 })
    await host.evaluate(el => { el.running = true })
    assert.match(await status(), /Raise Metal level/)
    await slider('Metal level').press('ArrowRight')
    assert.equal(await read('audioNoise'), 1)
    for (const [i, level] of levels.entries()) {
      const db = (20 * Math.log10(level)).toFixed(1)
      await role('meter', `Metal dry ${i ? 'right' : 'left'} peak`).and(host.locator(`[aria-valuenow="${db}"]`)).waitFor()
    }
    assert.deepEqual(await host.evaluate(el => [...new Set(el.reads)]), ['Metal'])
    await patch({ audioMixMetalMute: 1 })
    assert.match(await status(), /muted/)
    await patch({ audioMixMetalMute: 0, audioMixFallsSolo: 1 })
    assert.match(await status(), /soloed/)
    await patch({ audioMixFallsSolo: 0, audioMixMetalDry: -60 })
    assert.match(await status(), /Dry off · via B/)
    await patch({ audioMixMetalTapeB: -60 })
    assert.match(await status(), /Dry and sends off/)
    await patch({ audioLevel: 0 })
    assert.match(await status(), /Master/)
    await host.evaluate(el => { el.style.display = 'none' })
    await page.waitForTimeout(100)
    const polls = await host.evaluate(el => el.reads.length)
    const folded = await image()
    await patch({ audioMetalDepth: 400 })
    await page.waitForTimeout(125)
    assert.equal(await host.evaluate(el => el.reads.length), polls)
    assert.ok(folded === await image())
    await host.evaluate(el => { el.style.display = 'block' })
    await page.waitForTimeout(100)
    assert.ok(folded !== await image())
    await checkLayout(host)
    console.log('Metal sweep, controls, dry peaks, modulation and 245–940 px layouts passed')
  } finally {
    await host.evaluate(el => el.remove())
  }
}
