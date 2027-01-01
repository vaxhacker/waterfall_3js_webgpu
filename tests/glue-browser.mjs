import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'
import { litStyles } from '../build/styles.mjs'

// Exercise the exact rack and native range. In particular, changing the
// amber reference or the test signal must never look like a mixer edit.
export async function checkGlueBench(panel) {
  const trigger = panel.getByRole('button', { name: 'Compare circuits', exact: true })
  const bench = panel.locator('glue-bench')
  const button = name => bench.getByRole('button', { name, exact: true })
  const cursor = bench.getByRole('slider', { name: 'Measurement cursor' })
  const value = () => cursor.getAttribute('aria-valuetext')
  const changes = () => panel.evaluate(() => window.glue.benchPatches)
  await panel.evaluate(el => {
    const state = window.glue
    state.benchPatches = []
    state.observeBench = event => state.benchPatches.push(event.detail)
    el.addEventListener('tune', state.observeBench)
    el.track = 'TapeB'
  })
  assert.equal(await bench.count(), 0)
  await trigger.press('Enter')
  await cursor.waitFor()
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  assert.match(await value(), /^1 ms, Clean .*FET/)
  await cursor.press('Home')
  assert.match(await value(), /^0 ms, Clean 0.00 dB, FET 0.00 dB$/)
  await cursor.press('End')
  assert.match(await value(), /^20 ms,/)
  await button('Release').click()
  assert.match(await value(), /^300 ms,/)
  const held = await value()
  await button('10 ms hold').click()
  assert.notEqual(await value(), held)
  assert.equal(await button('80 Hz').count(), 0)
  await button('Waveform').click()
  await button('80 Hz').click()
  assert.match(await value(), /^3.125 ms, Clean 50 % FS/)
  await button('Harmonics').click()
  await button('Diode bridge').click()
  await cursor.press('ArrowRight')
  assert.match(await value(), /^H3, Clean < −100 dBc, Diode bridge/)
  assert.deepEqual(await changes(), [])
  await button('Use Diode bridge').click()
  assert.deepEqual(await changes(), [{ audioFxTapeBGlueModel: 6 }])
  assert.match(await value(), /^H3, Diode bridge .*Clean/)
  await button('Use Clean').click()
  assert.deepEqual(await changes(), [{ audioFxTapeBGlueModel: 6 }, { audioFxTapeBGlueModel: 0 }])
  assert.ok(await panel.evaluate(el => el.settings.audioGlueModel === 0 && el.settings.audioFxTapeBGlueMix === 0))
  // A comparison can cross banks. The private voice number belongs to
  // the preview and must never be written to either six-position dial.
  await button('1176').click()
  assert.match(await value(), /^H3, Clean .*1176/)
  assert.equal((await changes()).length, 2)
  await button('Use 1176').click()
  assert.deepEqual((await changes()).at(-1), { audioFxTapeBGlueMachine: 4 })
  assert.match(await value(), /^H3, 1176 .*Clean/)
  await button('FET').click()
  await button('Use FET').click()
  assert.deepEqual((await changes()).at(-1), { audioFxTapeBGlueModel: 2, audioFxTapeBGlueMachine: 0 })
  assert.match(await value(), /^H3, FET .*1176/)
  await button('Use 1176').click()
  assert.match(await value(), /^H3, 1176 .*FET/)
  await button('Use FET').click()
  assert.deepEqual((await changes()).at(-1), { audioFxTapeBGlueMachine: 0 })
  await button('Clean').click()
  await button('Use Clean').click()
  assert.ok(await panel.evaluate(el => el.settings.audioGlueMachine === 0 && el.settings.audioFxTapeBGlueMachine === 0))
  await button('Close comparison').click()
  assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
  assert.ok(await trigger.evaluate(el => el.getRootNode().activeElement === el))
  await trigger.click()
  // A panel can be recycled when another strip takes focus. Comparisons
  // are local to that strip, and must close even for identical dial values.
  await panel.evaluate(el => {
    el.track = 'Master'
    el.removeEventListener('tune', window.glue.observeBench)
    delete window.glue.observeBench
    delete window.glue.benchPatches
  })
  assert.equal(await bench.count(), 0)
}


// Build the real module with production minification. Use a local secure
// document so AudioWorklet is available without a hardware audio device.
export async function checkGlue() {
  const { outputFiles } = await build({
    plugins: [litStyles],
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import './packages/waterfall-core/src/ui/master-compressor'
        import { mixTiming } from './packages/waterfall-core/src/sim/audio-timing'
        import { createMixer } from './packages/waterfall-core/src/sim/mixer'
        import { audioNodes } from './packages/waterfall-core/src/sim/audio-nodes'
        import { tapeRack } from './packages/waterfall-core/src/sim/tape'
        import { busGlue, glueInsert } from './packages/waterfall-core/src/sim/bus-glue'
        import { glue, gluePresets } from './packages/waterfall-core/src/sim/glue-design'
        import { defaults } from './packages/waterfall-core/src/sim/settings'
        import { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
        import { Sidechain } from './packages/waterfall-core/src/sim/sidechain'
        import { detectorLanes } from './packages/waterfall-core/src/sim/scene-signals'
        import { mosaicHeight, mosaicWidth } from './packages/waterfall-core/src/sim/picture-signals'
        import { editMapping, modulate } from './packages/waterfall-core/src/sim/modulation'
        import { Simulation } from './packages/waterfall-core/src/sim/dynamics'
        const state = window.glue = { busGlue, glueInsert, mixTiming, createMixer, audioNodes, tapeRack, glue, gluePresets, defaults, SoundMixer, Sidechain, modulate, Simulation }
        state.hueKey = detectorLanes.indexOf(42)
        state.picture = new Uint8Array(4 * mosaicHeight * mosaicWidth)
        const panel = document.createElement('master-compressor')
        const c = state.chain = new Sidechain(() => undefined, () => panel.settings)
        const audio = state.audio = {}
        panel.style.width = '242px'
        panel.settings = defaults
        panel.pins = []
        panel.compactSliders = true
        panel.addEventListener('get-chain', e => e.detail(c))
        panel.addEventListener('get-audio', e => e.detail(audio))
        panel.addEventListener('open-input', e => state.open = e.detail)
        panel.addEventListener('tune', e => panel.settings = { ...panel.settings, ...e.detail })
        panel.addEventListener('route-amount', e => {
          panel.settings = { ...panel.settings, ...editMapping(panel.settings, e.detail) }
        })
        document.body.append(panel)
      `,
    },
    bundle: true, minify: true, target: 'es2022', write: false,
  })
  const browser = await launchChrome({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 480, height: 800 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(6000)
    await page.route('**/*', (route) => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><body style="background:#142630;color:#fff;--aqua:#63ead6;--ui-text:#ddefee">',
    }))
    await page.goto('https://cascade.test/')
    await page.addScriptTag({ content: outputFiles[0].text })
    const panel = page.locator('master-compressor')
    await checkGlueBench(panel)
    const preset = async name => {
      const before = await panel.evaluate(el=>el.settings)
      await panel.locator('preset-picker select').selectOption({label:name})
      assert.notDeepEqual(await panel.evaluate(el=>el.settings),before)
      assert.equal(await panel.locator('preset-picker button').count(),0)
    }
    const read = (key) => panel.evaluate(({ settings }, field) => settings[field], key)
    const look = panel.getByLabel('Lookahead',{exact:true})
    const power = panel.getByRole('switch',{name:'Glue',exact:true})
    assert.equal(await look.inputValue(),'0')
    // Browsing must be silent and reversible. Committing the choice
    // changes only this strip, even if its program was already recalled.
    const circuit = panel.getByRole('combobox', { name: 'Circuit', exact: true })
    assert.match(await panel.locator('.color-stage[data-idle]').innerText(), /Clean skips Color/)
    const color = await read('audioGlueColor')
    await circuit.click()
    assert.equal(await panel.locator('face-picker [role=option]').count(), 7)
    await circuit.press('End')
    await circuit.press('Escape')
    assert.equal(await read('audioGlueModel'), 0)
    await circuit.click()
    await panel.getByRole('option', { name: 'FET', exact: true }).click()
    assert.equal(await read('audioGlueModel'), 2)
    assert.equal(await read('audioGlueColor'), color)
    assert.equal(await panel.locator('.color-stage[data-idle]').count(), 0)
    assert.match(await panel.locator('.voice small').textContent(), /µs/)
    assert.equal(await read('audioGlueMix'), 0)
    await preset('Opto · Float')
    assert.equal(await read('audioGlueModel'), 1)
    await panel.evaluate(el => { el.track = 'TapeB' })
    await circuit.press('End')
    await circuit.press('Enter')
    assert.equal(await read('audioFxTapeBGlueModel'), 6)
    assert.equal(await read('audioGlueModel'), 1)
    await panel.evaluate(el => { el.track = 'Master' })
    await preset('Light touch')
    assert.equal(await read('audioGlueModel'), 0)
    assert.equal(await read('audioGlueMix'),100)
    assert.equal(await read('audioGlueRange'),2)
    await preset('Parallel lift')
    await look.selectOption({label:'10 ms'})
    await power.click()
    assert.equal(await read('audioGlueBypass'),1)
    assert.equal(await read('audioGlueMix'),34)
    assert.equal(await read('audioGlueLookahead'),2)
    await power.click()
    assert.equal(await read('audioGlueBypass'),0)
    assert.equal(await read('audioGlueMix'),34)
    await look.selectOption({label:'1 ms'})
    assert.equal(await read('audioGlueLookahead'),1)
    await preset('Duck test')
    assert.equal(await read('audioGlueLookahead'),0)
    assert.equal(await read('audioGlueRatio'),10)
    assert.equal(await read('audioGlueSource'),1)
    await page.evaluate(() => window.glue.chain.connect('Water'))
    const key = panel.getByRole('combobox', { name: 'Bus glue key' })
    await key.selectOption({label:'Spray'})
    assert.equal(await read('audioGlueSource'),4)
    await key.selectOption({label:'Impact trigger'})
    assert.equal(await read('audioGlueSource'),13)
    await key.selectOption({label:'Hue level'})
    assert.equal(await read('audioGlueSource'), await page.evaluate(() => window.glue.hueKey))
    assert.equal(await panel.locator('.open-input').count(), 0)
    assert.equal(await page.evaluate(() => window.glue.open), undefined)
    await key.selectOption({label:'Self'})
    assert.equal(await key.inputValue(),'-1')
    assert.match(await panel.locator('.legend').innerText(), /Self listens/)
    const routesBefore = await read('routes')
    await checkSidechain(panel.getByRole('button', { name:'Sidechain · Threshold',exact:true }), 'audioGlueThreshold', 'ArrowDown')
    assert.deepEqual(await read('routes'), routesBefore)
    assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    await mkdir('.cache', { recursive: true })
    await panel.screenshot({ path: '.cache/bus-glue.png' })
    await (await import('./audio-timing.mjs')).checkAudioTiming(page)
    const result = await page.evaluate(async () => {
      const { busGlue, defaults, SoundMixer, Sidechain, Simulation, hueKey, picture } = window.glue
      const rate = 48000
      const amp = (buffer, from, to) => {
        const l = buffer.getChannelData(0), r = buffer.getChannelData(1)
        let power = 0, cancellation = 0
        const start = Math.round(rate * from), end = Math.round(rate * to)
        for (let i = start; i < end; i++) {
          power += l[i] * l[i]
          cancellation = Math.max(cancellation, Math.abs(l[i] + r[i]))
        }
        if (cancellation > 0.00001) throw Error('Unequal stereo gain')
        return +Math.sqrt(2 * power / (end - start)).toFixed(5)
      }
      const tone = (ctx, target, hz, level) => {
        const source = ctx.createBufferSource()
        const buffer = ctx.createBuffer(2, ctx.length, rate)
        const l = buffer.getChannelData(0), r = buffer.getChannelData(1)
        for (let i = 0; i < l.length; i++) {
          l[i] = level * Math.sin(i * 2 * Math.PI * hz / rate)
          r[i] = -l[i]
        }
        source.buffer = buffer
        source.connect(target)
        source.start()
      }
      const patch = {
        ...defaults, audioGlueMix: 100, audioGlueRatio: 4, audioGlueAttack: 3, audioGlueKnee: 0,
        audioGlueRange: 30, audioGlueThreshold: -30, audioGlueHPF: 0, audioGlueAuto: 0,
      }
      async function render(hz, level, settings, key) {
        const ctx = new OfflineAudioContext(2, rate, rate)
        const input = ctx.createGain(), master = ctx.createGain()
        input.connect(master).connect(ctx.destination)
        tone(ctx, input, hz, level)
        const insert = busGlue(input, master, () => key)
        insert.update({ ...patch, ...settings })
        await insert.ready
        const state = insert.meter?.state
        if (state === 'unavailable') throw Error('Worklet unavailable')
        const pcm = await ctx.startRendering()
        const early = amp(pcm, 0.22, 0.36), late = amp(pcm, 0.82, 0.96)
        insert.close()
        return { early, late, state }
      }
      // Exercise the real, minified AudioWorklet. Keep color off for the
      // polarity null above. The harmonic tests cover the nonlinear stages.
      const voices = []
      for (let audioGlueModel = 0; audioGlueModel < 7; audioGlueModel++) {
        const { early } = await render(1000, .5, { audioGlueModel, audioGlueColor: 0 })
        voices.push(early)
      }
      const dry = await render(1000, 0.5, { audioGlueMix: 0 })
      const compressed = await render(1000, 0.5, {})
      const cut = await render(50, 0.25, { audioGlueHPF: 550 })
      const external = await render(1000, 0.25, { audioGlueSource: 1 }, 1)
      const missing = await render(1000, 0.25, { audioGlueSource: 1, audioGlueMakeup: 8 })
      const silent = await render(1000, 0, { audioGlueSource: 1, audioGlueMakeup: 12 }, 1)
      // Hold a constant test signal. A patch of green alone must compress
      // the bus, then release it when blue returns, with no shared input.
      async function colorKey() {
        const ctx = new OfflineAudioContext(2, rate, rate)
        const input = ctx.createGain()
        input.connect(ctx.destination)
        tone(ctx, input, 1000, 0.25)
        const sim = new Simulation()
        const s = { ...patch, audioGlueSource: hueKey, audioGlueRelease: 30, audioGlueAuto: 0,
          sceneAttack: 1, sceneRelease: 5, pictureHue: 120, sceneDepth: 0 }
        const chain = new Sidechain(() => { throw Error('Unexpected sound request') }, () => s)
        chain.syncWater(sim, s)
        const insert = busGlue(input, ctx.destination, id => chain.keyLevel(id))
        const feed = green => {
          for (let i = 0; i < picture.length; i += 4) picture.set(green ? [0,255,0,255] : [0,0,255,255], i)
          chain.scene.picture.receive(picture, s)
          for (let i = 0; i < 12; i++) sim.tick(s)
          insert.update(s)
        }
        feed(false)
        await insert.ready
        const changes = Array.from({ length: 9 }, (_, i) => ctx.suspend((i + 1) / 10).then(() => {
          feed(i >= 2 && i < 5)
          return ctx.resume()
        }))
        const [pcm] = await Promise.all([ctx.startRendering(), ...changes])
        insert.close()
        return [amp(pcm, .1, .25), amp(pcm, .42, .55), amp(pcm, .85, .95)]
      }
      const color = await colorKey()
      async function cycle() {
        const ctx = new OfflineAudioContext(2, rate * 2, rate)
        const input = ctx.createGain()
        input.connect(ctx.destination)
        tone(ctx, input, 1000, 0.25)
        const connect = input.connect.bind(input), disconnect = input.disconnect.bind(input)
        let opened = 0, detached = 0, active = 0, max = 0, level = 1
        input.connect = (node) => {
          opened++
          max = Math.max(max, ++active)
          return connect(node)
        }
        input.disconnect = (node) => {
          if (!node) throw Error('Dry signal would be disconnected')
          detached++
          active--
          return disconnect(node)
        }
        // Deliberately reuse the same live modulation frame.
        const s = { ...patch, audioGlueSource: 3, audioGlueRange: 12 }
        const insert = busGlue(input, ctx.destination, () => level)
        insert.update(s)
        await insert.ready
        const events = [
          [0.22, 0, 1], [0.34, 100, 1], [0.49, 0, 1], [0.7, 0, 1],
          [0.88, 100, 1], [1.08, 100, undefined], [1.25, 100, 1], [1.45, 100, 1],
        ].map(([at, mix, key]) => ctx.suspend(at).then(async () => {
          level = key
          s.audioGlueMix = mix
          insert.update(s)
          await insert.ready
          if (at === 1.45) insert.close()
          return ctx.resume()
        }))
        const [pcm] = await Promise.all([ctx.startRendering(), ...events])
        return {
          opened, detached, max, active,
          wet: [0.12, 0.44, 0.98, 1.34].map((t) => amp(pcm, t, t + 0.03)),
          dry: [0.30, 0.81, 1.18, 1.78].map((t) => amp(pcm, t, t + 0.03)),
        }
      }
      const lifecycle = await cycle()
      const ctx = new OfflineAudioContext(2, rate, rate)
      const chain = new Sidechain(() => engine.keyTap, () => patch)
      const engine = new SoundMixer(ctx, undefined, (id) => chain.keyLevel(id))
      const s = {
        ...patch, audioGlueSource: 1, audioGlueRange: 12, audioGlueThreshold: -45,
        chainGain: 0, chainAttack: 2, chainDepth: 0, audioLevel: 0,
      }
      tone(ctx, engine.keyTap, 1000, 0.25)
      await chain.connect('Mix')
      engine.update(1, 1, s, 0)
      await engine.ready
      const values = []
      const events = Array.from({ length: 23 }, (_, i) => ctx.suspend((i + 1) / 24).then(async () => {
        chain.tick(s, 1 / 24)
        engine.update(1, 1, s, ctx.currentTime)
        values.push(chain.level)
        return ctx.resume()
      }))
      const [pcm] = await Promise.all([ctx.startRendering(), ...events])
      const listened = amp(pcm, 0.6, 0.92)
      const keyed = Math.min(...values.slice(4))
      const meter = { ...engine.glue }
      chain.disconnect()
      engine.close()
      return { voices, dry, compressed, cut, external, missing, silent, color, listened, keyed, meter, lifecycle }
    })
    const info = JSON.stringify(result)
    assert.ok(result.voices.every(v => v > .04 && v < .16), info)
    assert.ok(new Set(result.voices).size >= 5, info)
    assert.equal(result.dry.early, 0.5)
    assert.ok(Math.abs(result.compressed.early - 0.06306) < 0.003, info)
    assert.ok(result.cut.early > 0.245, info)
    assert.ok(result.external.early < 0.025 && result.external.late > 0.24, info)
    assert.equal(result.missing.early, 0.25)
    assert.equal(result.missing.state, 'waiting')
    assert.equal(result.silent.early, 0)
    assert.ok(result.color[0] > .24 && result.color[1] < .025 && result.color[2] > .24, info)
    assert.ok(result.keyed > 0.15 && Math.abs(result.listened - 0.0628) < 0.003, info)
    assert.ok(result.meter.reduction >= 11.8, info)
    const { wet, dry, ...nodes } = result.lifecycle
    assert.deepEqual(nodes, { opened: 2, detached: 2, max: 1, active: 0 })
    assert.ok(wet.every((amp) => Math.abs(amp - 0.0628) < 0.002), info)
    assert.ok(dry.every((amp) => Math.abs(amp - 0.25) < 0.002), info)
    await checkSceneKeys(page)
    assert.deepEqual(errors, [])
    console.log('Bus glue browser measurements', info)
  } finally {
    await browser.close()
  }
}

// Run the actual studio with a simultaneous stereo music key and two
// off-grid water impacts. Only the generated Synth strip reaches output.
async function checkSceneKeys(page) {
  const result = await page.evaluate(async () => {
    const { SoundMixer, Sidechain, defaults, Simulation, modulate } = window.glue
    const rate = 48000
    const ctx = new OfflineAudioContext(2, 1.5 * rate, rate)
    const sim = new Simulation()
    const s = {
      ...defaults, flow: 0, sensePlunge: 0, senseReflections: 0, sceneDecay: 180,
      routes: { audioSynth: 16, bloom: 16 }, chainLanes: { audioSynth: 12, bloom: 1 },
      routeAmounts: { audioSynth: { 16: 0.72 } }, audioLevel: 44, audioResponse: 0,
      audioMixSynthSolo: 1, audioTapeBLevel: -60, audioSynthLength: 0.35, chainDepth: 100,
    }
    const source = ctx.createOscillator()
    source.frequency.value = 62
    source.start()
    const chain = new Sidechain(() => source, () => s)
    await chain.connect('Mix')
    chain.syncWater(sim, s)
    const engine = new SoundMixer(ctx, undefined, (id) => chain.keyLevel(id), (id) => chain.scene?.trigger(id))
    engine.update(0, 1, s, 0)
    await engine.ready
    const events = Array.from({ length: 89 }, (_, i) => ctx.suspend((i + 1) / 60).then(() => {
      chain.tick(s, 1 / 60)
      if (i === 11 || i === 46) chain.impact(s, 'senseSplash', 1, 0, 0)
      sim.tick(s)
      sim.tick(s)
      engine.update(0, 1, modulate(s, sim.time, chain), sim.time)
      engine.schedule(ctx.currentTime)
      return ctx.resume()
    }))
    const [pcm] = await Promise.all([ctx.startRendering(), ...events])
    const max = (a, b) => pcm.getChannelData(0).slice(rate * a, rate * b)
      .reduce((peak, x) => Math.max(peak, Math.abs(x)), 0)
    const out = {
      bass: chain.lane(1), treble: chain.lane(3), hits: chain.scene.trigger(12).count,
      before: max(0.03, 0.19), first: max(0.21, 0.39), gap: max(0.65, 0.76),
      second: max(0.8, 0.96), rest: max(1.22, 1.43),
    }
    chain.disconnect()
    engine.close()
    return out
  })
  const info = JSON.stringify(result)
  console.log('Concurrent music and scene keys', info)
  assert.ok(result.bass > 0.7 && result.treble < 0.02, info)
  assert.equal(result.hits, 2)
  assert.ok(result.first > 0.003 && result.second > 0.003, info)
  assert.ok(Math.max(result.before, result.gap, result.rest) < 0.0001, info)
}
