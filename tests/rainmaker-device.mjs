import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

async function offlineRain(page) {
  const result = await page.evaluate(async () => {
    const { defaults, audioNodes, createRainmaker } = window.model
    const rate = 48000
    const base = { ...defaults, audioRainmaker: 100 }
    async function run(patch, seconds = 2) {
      const s = { ...base, ...patch }
      const ctx = new OfflineAudioContext(2, rate * seconds, rate)
      const nodes = audioNodes(ctx)
      const voice = createRainmaker(nodes, ctx.destination)
      const start = performance.now()
      voice.update(s, 0)
      for (let time = 0; time < seconds; time += 0.04) voice.schedule(s, time, time + 0.14)
      const ms = performance.now() - start
      const rendered = await ctx.startRendering()
      voice.close()
      const l = rendered.getChannelData(0), r = rendered.getChannelData(1)
      let peak = 0, tail = 0, energy = 0, spread = 0
      for (let i = 0; i < l.length; i++) {
        peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
        energy += l[i] ** 2
        spread += (l[i] - r[i]) ** 2
        if (i > l.length - rate) tail += l[i] ** 2
      }
      return { peak, tail, spread, rms: Math.sqrt(energy / l.length), cost: ms / seconds }
    }

    // A suspended render lets us compare the first sounding frame with
    // what the listener sees, before the rest of the 140 ms lookahead.
    const ctx = new OfflineAudioContext(2, rate / 2, rate)
    const nodes = audioNodes(ctx)
    const other = nodes.track(ctx.createConstantSource())
    other.offset.value = 0.0625
    other.connect(ctx.destination)
    other.start()
    const voice = createRainmaker(nodes, ctx.destination)
    const tilted = { ...base, audioRainmakerTilt: 12 }
    voice.update(tilted, 0)
    voice.schedule(tilted, 0.008, 0.148)
    const before = voice.read()
    const freeze = ctx.suspend(0.072)
    const faded = ctx.suspend(0.133)
    const rendering = ctx.startRendering()
    await freeze
    const frame = voice.read()
    const lag = ctx.currentTime - frame.time
    const position = frame.points.reduce((sum, [x]) => sum + x, 0) / frame.points.length
    voice.update({ ...tilted, audioRainmaker: 0 }, ctx.currentTime)
    await ctx.resume()
    await faded
    voice.silence()
    const paused = voice.read()
    voice.close()
    voice.close()
    voice.update(tilted, 0)
    voice.schedule(tilted, 0.09, 0.35)
    await ctx.resume()
    const output = (await rendering).getChannelData(0)
    return {
      lag, position, early: !!before, paused: !!paused, angle: frame.phase,
      played: output.some(x => x !== 0.0625),
      faded: output.slice(rate * 0.12, rate * 0.13).every(x => Math.abs(x - 0.0625) < 0.00025),
      preserved: output.slice(rate * 0.18).every(x => x === 0.0625),
      quiet: await run({ audioRainmaker: 0 }),
      normal: await run({}, 7), repeat: await run({}, 7),
      manual: await run({ audioRainmakerTilt: -12 }, 4),
      mono: await run({ audioRainmakerWidth: 0 }),
      extreme: await run({
        audioRainmakerRock: 100, audioRainmakerCycle: 4, audioRainmakerBeads: 128,
        audioRainmakerFlow: 100, audioRainmakerRattle: 100, audioRainmakerBody: 100,
        audioRainmakerWidth: 100, audioTempo: 200,
      }),
    }
  })
  assert.ok(!result.early && !result.paused && result.played && result.faded && result.preserved)
  assert.equal(result.angle, 12)
  assert.ok(result.position < 0.5 && result.lag >= 0 && result.lag < 0.0081)
  assert.equal(result.quiet.peak, 0)
  assert.equal(result.normal.rms, result.repeat.rms)
  assert.ok(result.normal.spread > 0 && result.normal.tail > 0 && result.normal.rms > 0.01)
  assert.equal(result.mono.spread, 0)
  assert.ok(result.manual.peak > 0 && result.manual.tail === 0)
  assert.ok(result.extreme.peak > 0.1 && result.extreme.peak < 2 / 3)
  console.log(`Rainmaker at 48 kHz, RMS ${result.normal.rms.toFixed(4)}, peak ${result.extreme.peak.toFixed(3)} under stress, ${result.repeat.cost.toFixed(1)} ms of scheduling per second`)
}

export async function checkRainmaker(page) {
  await checkMixerTilt(page)
  await offlineRain(page)
  await page.evaluate(() => {
    const { defaults, updateWindowStyle, palette } = window.model
    const el = document.createElement('rainmaker-studio')
    el.id = 'rain-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:900px;max-height:100dvh;overflow:auto;z-index:500'
    el.theme = name => updateWindowStyle(el.style, { ...defaults, ...palette(name), theme: name })
    el.theme('Lagoon')
    el.pins = []
    el.settings = { ...defaults, audioTempo: 120, audioLevel: 23, audioMixRainmakerMute: 1 }
    el.writes = []
    el.signals = []
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = { ...el.settings, ...detail }
    })
    for (const type of ['map-lfo', 'pin-setting', 'toggle-audio', 'get-audio', 'instrument-note'])
      el.addEventListener(type, ({ detail }) => el.signals.push([type, detail]))
    document.body.append(el)
  })
  const host = page.locator('#rain-test')
  const button = name => host.getByRole('button', { name, exact: true })
  const dial = name => host.getByRole('slider', { name, exact: true })
  const get = key => host.evaluate((el, field) => el.settings[field], key)
  const writes = () => host.evaluate(el => el.writes.length)
  const tilt = dial('Tilt')
  const picker = host.getByRole('combobox', { name: 'Rainmaker preset' })
  assert.equal(await button('Apply Rainmaker preset').count(),0)
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    assert.equal(await get('audioRainmaker'), 0)
    assert.equal(await host.getByRole('slider').count(), 9)
    for (const label of ['Hand pour', 'Glass seeds', 'River stones', 'Monsoon', 'Tree mist', 'Fern canopy']) {
      const count = await writes()
      await picker.selectOption({ label })
      assert.equal(await writes(), count + 1)
      assert.ok(await get('audioRainmaker') > 0, 'a chosen sound can be heard')
      assert.equal(await picker.inputValue(), label)
    }
    await host.evaluate(el => { el.settings = { ...el.settings, audioRainmaker: 0 } })
    await tilt.press('End')
    assert.equal(await get('audioRainmakerTilt'), 12)
    await host.locator('.activity').filter({ hasText: /rolling/ }).waitFor()
    const image = () => host.locator('.tube').evaluate(el => el.toDataURL())
    const initial = await image()
    await page.waitForFunction(() => document.querySelector('#rain-test').shadowRoot.querySelector('.activity').textContent.includes('Drag'))
    assert.ok((await image()) !== initial)
    await button('Center Tilt').click()
    assert.equal(await get('audioRainmakerTilt'), 0)
    await tilt.press('End')
    await tilt.press('Enter')
    assert.equal(await get('audioRainmakerTilt'), 0)
    const box = await tilt.boundingBox()
    const x = box.x + box.width * 0.1, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    const n = await writes()
    await page.mouse.move(x, y + 42, { steps: 5 })
    await page.mouse.up()
    assert.ok(await writes() >= n + 3)
    assert.ok(await get('audioRainmakerTilt') < 0)
    await page.mouse.move(x, y)
    await page.mouse.down()
    try {
      await page.mouse.move(x + 90, y)
      assert.notEqual(await get('audioRainmakerTilt'), 7)
      await host.evaluate(el => { el.settings = { ...el.settings, audioRainmakerTilt: 7 } })
      await page.keyboard.press('Escape')
    } finally { await page.mouse.up() }
    assert.equal(await get('audioRainmakerTilt'), 7, 'another editor superseded the tilt')
    await tilt.dblclick()
    assert.equal(await get('audioRainmakerTilt'), 0)
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
      await page.touchscreen.tap(x + box.width * 0.8, y)
      assert.ok(await get('audioRainmakerTilt') > 0)
    }
    await button('Edit value · Tilt').click()
    const exact = host.getByLabel('Exact value · Tilt')
    await exact.fill('-3.25')
    await exact.press('Enter')
    assert.equal(await get('audioRainmakerTilt'), -3.25)
    await button('Pin Tilt').click()
    await checkSidechain(button('Sidechain · Tilt'), 'audioRainmakerTilt')
    await button('LFO C · Rock').click()
    await dial('Level').press('ArrowUp')
    assert.equal(await get('audioRainmaker'), 1)
    await host.evaluate(el => { el.running = true })
    assert.equal(await host.locator('.status').innerText(), 'Strip muted')
    await host.evaluate(el => {
      el.reads = 0
      el.readVoice = () => {
        el.reads++
        return { time: 0, phase: -6, moving: 1, points: [[0.4, 0.5]] }
      }
    })
    await host.locator('.activity').filter({ hasText: /1 rolling/ }).waitFor()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await host.locator('.activity').filter({ hasText: /Reduced motion/ }).waitFor()
    const frozen = await host.evaluate(el => el.reads)
    await dial('Body').press('ArrowRight')
    assert.equal(await host.evaluate(el => el.reads), frozen)
    assert.equal(await get('audioTempo'), 120)
    assert.equal(await get('audioLevel'), 23)
    assert.equal(await get('audioMixRainmakerMute'), 1)
    assert.ok(await host.evaluate(el => el.writes.every(patch => Object.keys(patch).every(k => k.startsWith('audioRainmaker')))))
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'audioRainmakerTilt'],
      ['map-lfo', { key: 'audioRainmakerRock', bit: 4 }],
    ])
    const overflow = await host.evaluate(el => {
      const issues = []
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const width of [940, 900, 820, 750, 685, 650, 560, 490, 422, 390, 378, 320, 270, 245]) {
          el.style.width = `${width}px`
          for (const node of [el, ...el.shadowRoot.querySelectorAll('header, .case, .rail, .bank, flow-slider, preset-picker')]) {
            if (node.scrollWidth > node.clientWidth + 1) issues.push([theme, width, node.param ?? node.localName])
          }
        }
      }
      return issues
    })
    assert.deepEqual(overflow, [])
  } finally {
    await host.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  }
}

// The window handoff lives in handoffs.mjs. Change the Mixer's selected
// visit without destroying its source editor or changing tracks.
async function checkMixerTilt(page) {
  await page.evaluate(() => {
    const el = document.createElement('sound-studio')
    el.id = 'rain-strip'
    el.style.cssText = 'display:block;position:fixed;inset:0 auto auto 0;width:900px;z-index:500'
    el.track = 'Rainmaker'
    el.scene = {}
    el.pins = []
    el.base = el.settings = { ...window.model.defaults, audioRainmakerTilt: -3 }
    el.addEventListener('tune', ({ detail }) => { el.base = el.settings = { ...el.base, ...detail } })
    document.body.append(el)
  })
  const face = page.locator('#rain-strip')
  try {
    const tilt = face.getByRole('slider', { name: 'Tilt', exact: true })
    await tilt.scrollIntoViewIfNeeded()
    const { x, y, width, height } = await tilt.boundingBox()
    await page.mouse.move(x + width * .2, y + height / 2)
    await page.mouse.down()
    try {
      await page.mouse.move(x + width * .44, y + height / 2)
      assert.notEqual(await face.evaluate(el => el.base.audioRainmakerTilt), -3)
      await face.evaluate(el => {
        el.scene = {}
        el.base = el.settings = { ...el.base, audioRainmakerTilt: 7 }
      })
      await page.mouse.move(x + width * .8, y + height / 2)
    } finally { await page.mouse.up() }
    assert.equal(await face.evaluate(el => el.base.audioRainmakerTilt), 7)
    await tilt.press('Home')
    assert.equal(await face.evaluate(el => el.base.audioRainmakerTilt), -12)
  } finally { await face.evaluate(el => el.remove()) }
}
