import './background.mjs'
import './vintage-listen.mjs'
import { addEffect } from './rack-ui.mjs'
import { eqPlusOrder, eqPlusGeometry } from './eq-plus.mjs'
import { litStyles } from '../build/styles.mjs'
import { designerWorker } from '../build/designer-worker.mjs'
import { launchChrome } from './launch-chrome.mjs'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
async function setStop(container, key, id) {
  const picker = container.locator('[data-key="' + key + '"] dial-picker')
  await picker.getByRole('combobox').click()
  await picker.locator('[role=option][data-id="' + id + '"]').click()
}

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'audio-nodes',
      'multitap',
      'multitap-design',
      'return-design',
      'audio-design',
      'analog',
      'analog-design',
      'vintage-design',
      'vintage-filter',
      'vintage-effects',
      'vintage-kernel',
      'insert-design',
      'insert',
      'effect-chains',
    ]
      .map((k) => 'export * from "./packages/waterfall-core/src/sim/' + k + '"')
      .join('\n'),
  },
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  globalName: 'eq',
  target: 'es2022',
})
const browser = await launchChrome({ channel: 'chrome', args: ['--mute-audio', '--disable-gpu'] })
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 878 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 250))
  })
  await page.goto(pathToFileURL('.cache/Vintage.html').href)
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  console.log('EQ+ order', await page.evaluate(eqPlusOrder))
  console.log('EQ+ layout', await page.evaluate(eqPlusGeometry))
  // Keep sending audio after the pads go dark. With a short impulse a
  // disconnected mute control can pass simply because the echoes died.
  const taps = await page.evaluate(async () => {
    const { returnEcho, multitap, tapKey, tapNumbers, createMultitap } = window.eq
    const rate = 48000
    const ctx = new OfflineAudioContext(2, 2 * rate, rate)
    const src = ctx.createBufferSource()
    src.buffer = ctx.createBuffer(2, ctx.length, rate)
    for (const ear of [0, 1]) {
      const x = src.buffer.getChannelData(ear)
      for (let i = 0; i < x.length; i++) x[i] = 0.3 * Math.sin(2 * Math.PI * (317 + 42 * ear) * i / rate)
    }
    const frame = { ...returnEcho.defaults, ...multitap.defaults, audioReturnEchoMode: 1,
      audioTempo: 200, audioReturnEchoGrid: 0, audioReturnEchoRegen: 85 }
    for (const n of tapNumbers) frame[tapKey(n, 'Level')] = 100
    const bank = createMultitap(src, ctx.destination, frame)
    await bank.ready
    try {
      src.start()
      const edit = ctx.suspend(.33), mute = ctx.suspend(.75)
      const rendering = ctx.startRendering()
      async function change(next) {
        bank.update(next)
        // Offline rendering can finish before a posted control arrives.
        // A meter read goes through the same port, in order. Wait for its
        // reply with the audio clock stopped before we count samples.
        const previous = bank.read().peaks
        const end = performance.now() + 5000
        while (bank.read().peaks === previous) {
          if (performance.now() > end) throw Error('Return A did not answer')
          await new Promise(requestAnimationFrame)
        }
        await ctx.resume()
      }
      await edit
      const changed = { ...frame, audioTempo: 92, audioReturnEchoGrid: 1 }
      await change(changed)
      await mute
      const off = { ...changed, audioReturnEchoRegen: 0 }
      for (const n of tapNumbers) off[tapKey(n, 'Level')] = 0
      await change(off)
      const result = await rendering
      return [0, 1].map(ear => {
        const x = result.getChannelData(ear)
        const peak = a => a.reduce((p, y) => Math.max(p, Math.abs(y)), 0)
        return [peak(x.subarray(0, rate * .3)), peak(x.subarray(rate * .6, rate * .74)),
          peak(x.subarray(rate * 1.5)), peak(x)]
      })
    } finally {
      bank.close()
    }
  })
  for (const [before, after, muted, peak] of taps) {
    assert.ok(before > .001 && after > .001, 'both ears must play through a grid edit')
    assert.ok(muted < 1e-7 && peak <= 1, 'the wet return must fall silent with all sixteen pads down')
  }
  const report = await page.evaluate(async () => {
    const { audioNodes, analogStage, vintagePlan, vintageUnits, makeVintage, starting, createInsert } = window.eq
    let worst = 0,
      right = 0,
      count = 0,
      wire = 0
    for (const oversample of [2, 4])
      for (const rate of [32000, 44100, 48000, 96000])
        for (const [i, u] of vintageUnits.entries()) {
          const v = { id: u.id, on: true, values: { ...starting(u), ...u.example, oversample } }
          const n = 6144,
            ctx = new OfflineAudioContext(2, n, rate),
            source = ctx.createBufferSource()
          const x = ctx.createBuffer(2, n, rate)
          source.buffer = x
          const l = x.getChannelData(0),
            r = x.getChannelData(1)
          l[0] = 0.25
          for (let j = 128; j < n; j++) l[j] = 0.08 * Math.sin(j * 0.23) + 0.11 * Math.cos(j * 0.05)
          const id = ['Master', 'Field', 'TapeA', 'TapeB'][i % 4]
          const path =
            id === 'Master' ? analogStage(audioNodes(ctx), id, source) : createInsert(id, source, ctx.destination)
          if (id === 'Master') path.output.connect(ctx.destination)
          path.update({ vintageEQ: { [id]: v }, effectChains: { [id]: [] } })
          await path.ready
          if (!path.processing) throw Error('Inactive ' + u.name + ' ' + id)
          source.start()
          const wanted = new Float32Array(n),
            off = new Float32Array(n)
          makeVintage(rate, vintagePlan(v, rate)).process(0, l, r, wanted, off)
          const buf = await ctx.startRendering(),
            a = buf.getChannelData(0),
            b = buf.getChannelData(1)
          for (let j = 0; j < n; j++) {
            worst = Math.max(worst, Math.abs(wanted[j] - a[j]))
            right = Math.max(right, Math.abs(b[j]))
          }
          if (worst > 0.00001) throw Error(u.name + ' ' + id + ' ' + worst)
          path.close()
          count++
        }
    // Verify the destination after a real insert. A neutral host EQ
    // makes an independently run stage an exact sample oracle.
    let inserts = 0
    for (const track of ['Field', 'TapeA', 'Master']) {
      for (const scenario of ['in', 'device bypass', 'zero mix', 'removed', 'stage bypass']) {
        const ctx = new OfflineAudioContext(2, 4096, 48000)
        const input = ctx.createBufferSource()
        input.buffer = ctx.createBuffer(2, ctx.length, ctx.sampleRate)
        const pcm = input.buffer.getChannelData(0)
        for (let i = 0; i < pcm.length; i++) pcm[i] = 0.21 * Math.sin(i * 0.12)
        const insert = createInsert(track, input, ctx.destination)
        const u = vintageUnits[0],
          v = { id: u.id, on: scenario !== 'stage bypass', values: { ...starting(u), ...u.example, drive: 14 } }
        const k = window.eq.deviceKeys(track)
        const order = scenario === 'removed' ? [] : ['EQ']
        const s = {
          vintageFX: { [track]: { EQ: v } },
          effectChains: { [track]: order },
          [k.audioEqBypass]: +(scenario === 'device bypass'),
          [k.audioEqMix]: scenario === 'zero mix' ? 0 : 100,
        }
        if (track === 'Master') insert.updateMaster(s, order)
        else insert.update(s)
        await insert.ready
        const wanted = pcm.slice()
        if (scenario === 'in')
          makeVintage(48000, vintagePlan(v, 48000)).process(0, pcm, undefined, wanted, new Float32Array(ctx.length))
        input.start()
        const out = (await ctx.startRendering()).getChannelData(0)
        const error = Math.max(...out.map((x, i) => Math.abs(x - wanted[i])))
        if (!(error < 2e-5)) throw Error('Vintage ' + track + ' ' + scenario + ' error ' + error)
        insert.close()
        inserts++
      }
    }
    // At the instant the Master fader moves, the input has stopped. A
    // ringing low shelf must decay with the volume ramp, never start over
    // with empty capacitors. Keep both paths in the real Master rack.
    const tail = async (move, copy = false) => {
      const rate = 48000,
        hit = 4096
      const ctx = new OfflineAudioContext(2, hit + 3072, rate)
      const src = ctx.createBufferSource()
      src.buffer = ctx.createBuffer(2, ctx.length, rate)
      const data = src.buffer.getChannelData(0)
      for (let i = 0; i < hit; i++) data[i] = 0.12 * Math.sin((i * 2 * Math.PI * 22) / rate)
      const rack = createInsert('Master', src, ctx.destination)
      const u = vintageUnits[0]
      const eq = { id: u.id, on: true, values: { ...starting(u), color: 5, lift: 10, bass: 20 } }
      const s = { vintageFX: { Master: { EQ: eq } }, audioEqBypass: 0, audioEqMix: 100 }
      const update = (level) => rack.updateMaster(s, ['EQ'], false, undefined, level)
      update(1)
      await rack.ready
      src.start()
      const change = ctx.suspend(hit / rate).then(() => {
        if (copy) s.vintageFX = structuredClone(s.vintageFX)
        update(move ? 0.5 : 1)
        return ctx.resume()
      })
      const [output] = await Promise.all([ctx.startRendering(), change])
      rack.close()
      return output.getChannelData(0).slice(hit)
    }
    const reference = await tail(false),
      faded = await tail(true),
      freshlyLoaded = await tail(true, true)
    if (freshlyLoaded.some((sample, i) => sample !== faded[i]))
      throw Error('Restoring identical knobs during a fade changed the tail')
    let energy = 0,
      after = 0
    for (let i = 1024; i < faded.length; i++) {
      energy += reference[i] ** 2
      after += faded[i] ** 2
    }
    const decayRatio = Math.sqrt(after / energy)
    const ctx = new OfflineAudioContext(2, 48000, 48000),
      osc = ctx.createBufferSource()
    osc.buffer = ctx.createBuffer(2, ctx.length, 48000)
    const data = osc.buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = 0.03 * Math.sin(i * 0.06)
    const original = data.slice()
    const t = analogStage(audioNodes(ctx), 'Field', osc)
    t.output.connect(ctx.destination)
    const use = (i, on, stock = 0) => {
      const u = vintageUnits[i]
      t.update({
        audioToneFieldModel: stock,
        vintageEQ: { Field: { id: u.id, on, values: { ...starting(u), ...u.example } } },
      })
    }
    use(0, true)
    await t.ready
    osc.start()
    const jobs = [
      [0.08, 1, true, 4],
      [0.2, 7, true, 0],
      [0.24, 0, false],
      [0.27, 2, true],
      [0.4, 0, false],
    ].map(([at, ...args]) =>
      ctx.suspend(at).then(() => {
        use(...args)
        return ctx.resume()
      }),
    )
    const [out] = await Promise.all([ctx.startRendering(), ...jobs])
    const pcm = out.getChannelData(0)
    let jump = 0
    for (let i = 1; i < pcm.length; i++) {
      if (i > 37000) wire = Math.max(wire, Math.abs(original[i] - pcm[i]))
      jump = Math.max(jump, Math.abs(pcm[i] - pcm[i - 1]))
    }
    t.close()
    return { count, inserts, worst, right, wire, jump, energy, decayRatio }
  })
  console.log('Chrome comparisons', report)
  assert.equal(report.count, 120)
  assert.equal(report.inserts, 15)
  assert.equal(report.right, 0)
  assert.ok(report.energy > 0.001, 'the low shelf must still be ringing')
  assert.ok(report.decayRatio > 0.49 && report.decayRatio < 0.75, 'the Master ramp must preserve stored sound')
  assert.ok(report.worst < 0.00001 && report.wire < 1e-6 && report.jump < 0.02)
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.evaluate(() => {
    const connect = AudioNode.prototype.connect
    window.audition = { peaks: [], graphs: 0, offline: 0 }
    window.OfflineAudioContext = new Proxy(OfflineAudioContext, {
      construct(target, args) {
        window.audition.offline++
        return Reflect.construct(target, args)
      },
    })
    AudioNode.prototype.connect = function (dest, ...args) {
      if (dest === this.context.destination) {
        const meter = this.context.createAnalyser()
        meter.fftSize = 1024
        connect.call(this, meter)
        window.audition.graphs++
        const pcm = new Float32Array(1024)
        setInterval(() => {
          meter.getFloatTimeDomainData(pcm)
          window.audition.peaks.push([this.context.currentTime, Math.max(...pcm)])
        }, 10)
      }
      return connect.call(this, dest, ...args)
    }
  })
  await button('Hear echoes').click()
  await page.waitForFunction(() => window.audition.peaks.some(([, p]) => p > 0.045))
  await page.waitForFunction(() => {
    const v = window.audition.peaks,
      first = v.find(([, p]) => p > 0.045)[0]
    return v.at(-1)[0] > first + 0.95
  })
  let trace = await page.evaluate(() => window.audition.peaks)
  const initial = trace.find(([, p]) => p > 0.045)[0]
  const peakAt = (start, end) =>
    Math.max(...trace.filter(([t]) => t - initial >= start && t - initial < end).map(([, p]) => p))
  const peaks = [
    [0, 0.1],
    [0.22, 0.33],
    [0.35, 0.5],
    [0.72, 0.85],
    [0.86, 0.99],
  ].map((pair) => peakAt(...pair))
  console.log('Destination peaks · dry / gap / first / second / feedback', peaks)
  assert.ok(peaks[0] > 0.08 && peaks[1] < 0.01 && peaks.slice(2).every((p) => p > 0.02))
  await page.locator('#solo').check()
  await page.locator('#amount').evaluate((input) => {
    for (let i = 1; i <= 100; i++) {
      input.value = String(i)
      input.dispatchEvent(new Event('input'))
    }
  })
  assert.deepEqual(await page.evaluate(() => [window.audition.graphs, window.audition.offline]), [1, 0])
  // The next dry strike is at three seconds. Solo must leave that
  // window quiet while preserving its delayed answer and the graph.
  await page.waitForFunction((t) => window.audition.peaks.at(-1)[0] >= t + 3.55, initial)
  trace = await page.evaluate(() => window.audition.peaks)
  const gap = peakAt(2.99, 3.15),
    reply = peakAt(3.35, 3.5)
  console.log('Echoes only · dry window / first echo', gap, reply)
  assert.ok(gap >= 0 && gap < 0.02 && reply > 0.08)
  await page.locator('#solo').uncheck()
  await page.locator('#delay').uncheck()
  await page.locator('#clip').selectOption('0')
  const ready = async () =>
    page.waitForFunction(() => document.getElementById('stats').textContent.startsWith('Output trim'), null, {
      timeout: 7000,
    })
  await ready()
  await button('Open vintage equalizers').click()
  const select = page.getByLabel('Vintage equalizer', { exact: true })
  await button('Store A').click()
  await select.selectOption('mid')
  await button('Swap A/B').click()
  assert.equal(await select.inputValue(), 'program')
  await page.locator('[data-key="lift"] input[type="range"]').press('ArrowLeft')
  assert.equal(await page.locator('[data-key="lift"] input[type="number"]').inputValue(), '7.9')
  const dot = page.locator('circle[data-band=bass]')
  const box = await dot.boundingBox()
  const centerX = box.x + box.width / 2,
    centerY = box.y + box.height / 2
  await page.mouse.move(centerX, centerY)
  await page.mouse.down()
  await page.mouse.move(centerX + 85, centerY + 40, { steps: 8 })
  await page.mouse.up()
  assert.ok(+(await page.locator('[data-key="bass"] dial-picker').evaluate(el => el.value)) > 60)
  assert.ok(+(await page.locator('[data-key="lift"] input[type="number"]').inputValue()) < 7.9)
  await page.locator('[data-key="recover"] i').click()
  assert.equal(await page.locator('[data-key="recover"] dial-picker').evaluate(el => el.value), '0')
  const sweep = await page.locator('[data-key=lift] input[type=range]').evaluate(async (dial) => {
    const times = []
    for (let i = 0; i < 48; i++) {
      await new Promise(requestAnimationFrame)
      const start = performance.now()
      dial.value = String((i % 24) * 0.4)
      dial.dispatchEvent(new Event('input'))
      await new Promise((resolve) => queueMicrotask(() => queueMicrotask(() => queueMicrotask(resolve))))
      dial.getBoundingClientRect()
      times.push(performance.now() - start)
    }
    times.sort((a, b) => a - b)
    return { median: times[24], p95: times[45], graphs: window.audition.graphs, offline: window.audition.offline }
  })
  console.log('EQ knob dispatch through layout, ms', sweep)
  assert.equal(sweep.offline, 0)
  assert.equal(sweep.graphs, 1)
  const names = await select.locator('option').evaluateAll((rows) => rows.map((o) => o.value))
  for (const width of [1120, 360]) {
    await page.setViewportSize({ width, height: width > 400 ? 878 : 740 })
    for (const id of names) {
      await select.selectOption(id)
      await button('Try sound').click()
      const dims = await page
        .locator('dialog')
        .evaluate((el) => [el.clientWidth, el.scrollWidth, el.querySelectorAll('.control').length])
      assert.ok(dims[1] <= dims[0] + 1 && dims[2] >= 9, id + ' ' + dims)
      assert.equal(await page.locator('dialog details, dialog summary').count(), 0, id)
      if (id === 'master' && width > 1000) {
        const rows = await page.locator('dialog fieldset').evaluateAll((groups) =>
          groups.map((group) => [...group.querySelectorAll('.control')].map((dial) => dial.offsetTop)),
        )
        assert.ok(rows.every((row) => new Set(row).size === 1), 'Keep each Cutting Room group on one row')
        assert.equal(new Set(rows.slice(2, 5).map(([top]) => top)).size, 1, 'Align the three mid bands')
      }
      if (id === 'programEx' || id === 'classicEx') {
        assert.ok(await page.locator('dialog .electronics [data-key=oversample] dial-picker').isVisible(), id)
      }
      if (id === 'program') {
        const air = page.locator('[data-key=air] dial-picker')
        assert.equal(await air.getByRole('combobox').innerText(), '10kHz')
        assert.equal(await air.evaluate(el => el.value), '10000')
      }
      if (id === 'programEx') {
        assert.match(await page.locator('.socket').textContent(), /12AU7.*Idle/s)
        await setStop(page, 'tube', '1')
        assert.match(await page.locator('.socket').textContent(), /12AX7.*Idle/s)
        await setStop(page, 'peakMode', '0')
        assert.equal(await page.locator('[data-band=air]').count(), 0)
        await button('Try sound').click()
      }
      if (id === 'classicEx') {
        await setStop(page, 'eq', '0')
        assert.equal(await page.locator('dialog [data-band]').count(), 0)
        await setStop(page, 'eq', '1')
        assert.equal(await page.locator('dialog [data-band]').count(), 5)
      }
      if (['program', 'master', 'tracking', 'programEx', 'classicEx'].includes(id)) {
        await page.locator('dialog').evaluate((el) => (el.scrollTop = 0))
        await page.screenshot({ path: '.cache/' + id + '-' + width + '.png' })
      }
    }
  }
  // At this Q the peak can sit entirely between two points of the
  // logarithmic plot. Check both the line itself and the pointer reading
  // at the grip. A screen pixel is wider than this peak on the phone.
  await select.selectOption('master')
  const panel = page.locator('vintage-panel')
  for (const width of [1120, 360]) for (const c of [24, -24]) {
    await page.setViewportSize({ width, height: width > 400 ? 878 : 740 })
    const reading = await panel.evaluate(async (el, c) => {
      const model = window.eq.vintageUnits.find(u => u.id === 'master')
      const values = { ...window.eq.starting(model), color: 0, cHz: 14900, cQ: 20, c }
      el.rack = { [el.track]: { id: 'master', on: true, values } }
      await el.updateComplete
      const root = el.shadowRoot
      const grip = root.querySelector('[data-band=cHz]')
      const graph = grip.ownerSVGElement
      const { e: x, f: y } = grip.parentNode.transform.baseVal.getItem(0).matrix
      const box = graph.getBoundingClientRect()
      graph.dispatchEvent(new PointerEvent('pointermove', { clientX: box.left + box.width * x / 780 }))
      const path = graph.querySelector('polyline').points
      let distance = Infinity
      for (const point of path) distance = Math.min(distance, Math.hypot(point.x - x, point.y - y))
      return { distance, label: root.querySelector('output').textContent }
    }, c)
    assert.ok(reading.distance < .01, JSON.stringify(reading))
    assert.ok(reading.label.includes('14900 Hz') && reading.label.includes(c.toFixed(2) + ' dB'), reading.label)
    await page.locator('dialog').evaluate(el => { el.scrollTop = 0 })
    await page.screenshot({ path: `.cache/bell-${c}-${width}.png` })
  }
  await touchEQ(page)
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 890, height: 945 })
  for (const i of ['1', '2', '3']) {
    await page.locator('#clip').selectOption(i)
    await ready()
    assert.doesNotMatch(await page.locator('#stats').textContent(), /NaN|Infinity/)
  }
  await page.locator('#delay').check()
  await button('Tape').click()
  assert.equal(await page.locator('#ruler').evaluate((el) => el.live.audioReturnEchoLoopTone), 2)
  await button('Tape').click()
  await button('Keep').click()
  await button('Echo 3').click()
  assert.equal(await button('Echo 3').getAttribute('aria-pressed'), 'false')
  await button('Swap').click()
  assert.equal(await button('Echo 3').getAttribute('aria-pressed'), 'true')
  await button('Edit taps').click()
  await button('All repeats').click()
  await page.locator('button.row').first().click()
  await page.waitForFunction(() => document.getElementById('ruler').selected === 3)
  await ready().catch(async (e) => {
    console.error(errors, await page.locator('#stats').textContent())
    throw e
  })
  await page.screenshot({ path: '.cache/roll.png', fullPage: true })
  const tempo = await page.locator('#ruler').evaluate((el) => {
    const button = Array.from(el.shadowRoot.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Tap 3 spacing'),
    )
    const before = el.settings.audioTempo
    for (const time of [200, 450]) {
      const e = new MouseEvent('click')
      Object.defineProperty(e, 'timeStamp', { value: time })
      button.dispatchEvent(e)
    }
    return [before, el.settings.audioTempo, el.settings.audioReturnEchoTap3Spacing]
  })
  assert.deepEqual(tempo, [120, 120, 2])
  await page.locator('#recipe').selectOption('1')
  await page.getByLabel('Tap tone', { exact: true }).selectOption('1')
  await ready()
  assert.equal(await page.locator('#ruler').evaluate((el) => el.live.audioReturnEchoLoopTone), 1)
  await button('Stop feedback').click()
  await button('Stop').click()
  await checkBlind(page)
  // Mount the actual editor with a scene that owns its saved and live state.
  const studio = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
      import './packages/waterfall-core/src/ui/mixer'
      import { defaults } from './packages/waterfall-core/src/sim/settings'
      import { loadStudios } from './packages/waterfall-core/src/ui/studio-loader'
      import { soundPrograms } from './packages/waterfall-core/src/ui/mix-programs'
      window.resetMixer=settings=>soundPrograms.find(p=>p.name==='Reset strips and returns').resolve(settings)
      window.mount=async()=>{
        await loadStudios()
        const mixer=document.createElement('sound-mixer')
        mixer.showAll=true
        const apply=patch=>mixer.settings=mixer.base={...mixer.base,...patch}
        mixer.addEventListener('tune',e=>apply(e.detail))
        apply({...defaults,effectChains:{Drone:['EQ','Drive']}})
        document.body.append(mixer)
      }
    `,
    },
    plugins: [litStyles],
    define: await designerWorker(),
    loader: { '.webp': 'dataurl', '.wgsl': 'text', '.bin': 'empty' },
    bundle: true,
    write: false,
    target: 'es2022',
  })
  await page.goto('about:blank')
  await page.addScriptTag({ content: studio.outputFiles[0].text })
  await page.evaluate(() => window.mount())
  const mixer = page.locator('sound-mixer')
  const pick = (id) => mixer.locator('.console mix-strip[track="' + id + '"] .owner').click({ timeout: 5000 })
  for (const [track, name] of [
    ['Drone', 'mid'],
    ['TapeA', 'line'],
    ['Master', 'module'],
  ]) {
    await pick(track)
    assert.equal(await mixer.locator('strip-tone vintage-panel').count(), 0)
    await addEffect(mixer, 'EQ+')
    const panel = mixer.locator('rack-device[data-device="EQ+"] vintage-panel')
    assert.equal(await panel.count(), 1)
    await panel.getByRole('combobox', { name: 'EQ+ model' }).click()
    assert.equal(await panel.locator('[role=option] svg polyline').count(), names.length)
    await panel.locator('[role=option][data-id="' + name + '"]').click()
    assert.equal(await panel.locator('face-picker.model').evaluate(el => el.value), name)
    assert.deepEqual(errors, [], 'Switching the inline EQ+ model on ' + track)
    assert.ok(await panel.getByRole('button', { name: 'Store A' }).isVisible())
    assert.equal(await panel.locator('[data-key=pre] button').count(), 2)
    assert.equal(await panel.locator('[data-key=color] button').count(), 6)
    const amplifier = panel.locator('fieldset:has([data-key=pre])')
    const tops = await amplifier.locator('[data-key=drive], [data-key=trim]')
      .evaluateAll(controls => controls.map(node => node.getBoundingClientRect().top))
    assert.equal(tops.length, 2)
    assert.ok(Math.abs(tops[0] - tops[1]) < 1, name + ' keeps Drive beside Output')
    await panel.getByRole('button', { name: 'Try sound' }).click()
  }
  await pick('Drone')
  const inline = mixer.locator('rack-device[data-device="EQ+"]')
  assert.equal(await inline.locator('face-picker.model').evaluate(el => el.value), 'mid')
  const shunt = inline.locator('[data-key=hollow] dial-picker')
  const popup = shunt.getByRole('combobox')
  const frequency = () => mixer.evaluate(el => el.base.vintageFX.Drone['EQ+'].values.hollow)
  const initialFrequency = await frequency()
  await popup.click()
  await popup.press('End')
  assert.equal(await frequency(), initialFrequency)
  await popup.press('Escape')
  assert.equal(await frequency(), initialFrequency)
  assert.equal(await popup.getAttribute('aria-expanded'), 'false')
  await popup.press('Home')
  await popup.press('Enter')
  assert.equal(await frequency(), 200)
  await popup.click()
  await shunt.locator('[role=option][data-id="5000"]').click()
  assert.equal(await frequency(), 5000)
  await inline.getByRole('slider', { name: 'Position of EQ+' }).press('Home')
  assert.deepEqual(await mixer.evaluate(el => el.base.effectChains.Drone), ['EQ+', 'EQ', 'Drive'])
  const stored = await mixer.evaluate((el) => Object.entries(el.base.vintageFX)
    .map(([k, row]) => [k, row['EQ+'].id, row['EQ+'].on]))
  assert.deepEqual(stored, [
    ['Drone', 'mid', true],
    ['TapeA', 'line', true],
    ['Master', 'module', true],
  ])
  assert.deepEqual(await mixer.evaluate((el) => Object.keys(window.resetMixer(el.base).vintageFX)), ['Master'])
  await button('Vintage stage · Drive').click()
  await select.selectOption('classic')
  const dialog = page.locator('dialog[open]')
  await dialog.getByRole('button', { name: 'Try sound', exact: true }).click()
  // A non-linear stage must reach the audio without recomputing the
  // nominal linear trace. A filter range switch must update both dials.
  const changed = await dialog.evaluate(async (el) => {
    const host = el.getRootNode().host
    const draw = host.drawDial,
      plot = host.plot
    const edits = []
    let plots = 0
    host.drawDial = function (...args) {
      edits.push(args[2].key)
      return draw.apply(this, args)
    }
    host.plot = function (...args) {
      plots++
      return plot.apply(this, args)
    }
    try {
      const drive = el.querySelector('[data-key=drive] input[type=range]')
      for (let i = 1; i <= 8; i++) {
        drive.value = String(i + 1)
        drive.dispatchEvent(new Event('input'))
        await new Promise(requestAnimationFrame)
        await host.updateComplete
      }
      return { edits, plots, drive: drive.getAttribute('aria-valuetext') }
    } finally {
      delete host.drawDial
      delete host.plot
    }
  })
  assert.deepEqual(changed, { edits: Array(8).fill('drive'), plots: 0, drive: '9 dB' })
  const center = dialog.locator('[data-key=cHz] input[type=number]')
  await setStop(dialog, 'ten', '1')
  const high = Number(await center.inputValue())
  await setStop(dialog, 'ten', '0')
  assert.equal(Number(await center.inputValue()), high / 10)
  await setStop(dialog, 'ten', '1')
  assert.equal(Number(await center.inputValue()), high)
  await setStop(dialog, 'oversample', '4')
  await page.locator('dialog[open] [data-key=spread] input[type=number]').fill('43')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Escape')
  assert.deepEqual(
    await mixer.evaluate((el) => {
      const v = el.base.vintageFX.Drone.Drive
      return [
        v.id,
        v.on,
        v.values.spread,
        v.values.drive,
        v.values.oversample,
        el.base.vintageFX.Drone['EQ+'].id,
        window.resetMixer(el.base).vintageFX.Drone,
      ]
    }),
    ['classic', true, 43, 9, 4, 'mid', undefined],
  )
  await page.screenshot({ path: '.cache/mixer-vintage.png', fullPage: true })
  // The return stays open when both banks show the same rack. Give A
  // a recognisable level and let B start empty. Neither the stored swap
  // nor the level behind a mute should get through the bank change.
  await pick('TapeA')
  const visit = level => mixer.evaluate(async (el, level) => {
    el.scene = {}
    el.settings = el.base = { ...el.base, audioReturnEchoMode: 1, audioReturnEchoBypass: 0, audioReturnEchoTap1Level: level }
    await el.updateComplete
  }, level)
  await visit(95)
  const pads = mixer.locator('echo-device tap-play')
  const pad = name => pads.getByRole('button', { name, exact: true })
  await pad('Keep').click()
  assert.ok(await pad('Swap').isEnabled())
  await pad('Echo 1').click()
  assert.equal(await mixer.evaluate(el => el.base.audioReturnEchoTap1Level), 0)
  await visit(0)
  assert.ok(await pad('Swap').isDisabled())
  await pad('Echo 1').click()
  assert.equal(await mixer.evaluate(el => el.base.audioReturnEchoTap1Level), 61)

  // Keep the many offline rack contexts out of the live drag measurement.
  await page.goto(pathToFileURL('.cache/Vintage.html').href)
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  await checkAllHosts(page)
  assert.deepEqual(errors, [])
  console.log('Controls checked', names.length, 'models at two widths. Audio render and echo controls passed.')
} finally {
  await browser.close()
}

async function touchEQ(page) {
  const editor = page.locator('dialog[open]')
  await page.setViewportSize({ width: 360, height: 650 })
  await page.getByLabel('Vintage equalizer', { exact: true }).selectOption('program')
  await editor.getByRole('button', { name: 'Try sound' }).click()
  await setStop(editor, 'oversample', '4')
  await editor.evaluate((el) => {
    el.scrollTop = 0
  })
  assert.ok(
    await editor.evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight > el.clientHeight + 100),
  )
  const grip = editor.locator('circle[data-band=bass]')
  // Start a full ten CSS pixels to the right of the small visible dot.
  // Its transparent edge must participate in SVG hit testing.
  assert.ok(
    await grip.evaluate((el) => {
      const r = el.getBoundingClientRect()
      return r.width < 18 && el.getRootNode().elementFromPoint(r.x + r.width / 2 + 10, r.y + r.height / 2) === el
    }),
  )
  const client = await page.context().newCDPSession(page)
  async function drag(locator, dx, dy, offset = 0) {
    const box = await locator.boundingBox()
    assert.ok(box && box.y > 0 && box.y + box.height < 650)
    const x = box.x + box.width / 2 + offset
    const y = box.y + box.height / 2
    for (let i = 0; i <= 6; i++)
      await client.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{ x: x + (i * dx) / 6, y: y + (i * dy) / 6 }],
      })
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  }
  try {
    await drag(grip, 34, 0, 10)
    assert.ok(Number(await editor.locator('[data-key=bass] dial-picker').evaluate(el => el.value)) > 60)
    const lift = editor.locator('[data-key=lift] input[type=range]')
    assert.equal(await lift.inputValue(), '8')
    await drag(lift, -42, 0)
    const moved = Number(await lift.inputValue())
    assert.ok(moved > 0 && moved < 8)
    const before = await editor.evaluate((el) => el.scrollTop)
    await drag(lift, 0, -94)
    assert.equal(Number(await lift.inputValue()), moved)
    assert.ok((await editor.evaluate((el) => el.scrollTop)) > before)
    console.log('360 px touch · EQ grip, sideways adjustment and scroll on the same dial passed')
  } finally {
    await client.detach()
  }
}

async function checkBlind(page) {
  // Check the actual audio buffers submitted for A, B and X. Do not
  // expose the answer in the UI or make the test depend on a coin toss.
  const before = page.viewportSize()
  await page.evaluate(() => {
    const launch = AudioBufferSourceNode.prototype.start
    const refs = []
    window.samples = []
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (!refs.includes(this.buffer)) refs.push(this.buffer)
      window.samples.push(refs.indexOf(this.buffer))
      return launch.apply(this, args)
    }
    window.unhook = () => {
      AudioBufferSourceNode.prototype.start = launch
    }
  })
  const key = (name) => page.getByRole('button', { name, exact: true })
  const current = () => page.evaluate(() => window.samples.at(-1))
  const test = page.getByRole('dialog', { name: 'Does X sound like A or B?' })
  try {
    await key('Blind comparison').click()
    await test.getByText(/Trial 1 of 8/).waitFor({ timeout: 15000 })
    for (const width of [900, 360]) {
      await page.setViewportSize({ width, height: 760 })
      assert.ok(await test.evaluate((el) => el.clientWidth >= el.scrollWidth))
      await test.screenshot({ path: `.cache/blind-${width}.png` })
    }
    assert.ok(await key('X is A').isDisabled())
    await key('A · Clean').click()
    assert.equal(await current(), 0)
    await key('B · Circuit').click()
    assert.equal(await current(), 1)
    for (let i = 0; i < 8; i++) {
      await key('Play X').click()
      const x = await current()
      assert.ok(x === 0 || x === 1)
      await key('Play X').click()
      assert.equal(await current(), x)
      await key(x === 0 ? 'X is A' : 'X is B').click()
      assert.ok(await key('X is B').isDisabled())
    }
    await test.getByText(/8 of 8 correct/).waitFor()
    await key('Close test').click()
    await test.waitFor({ state: 'detached' })
    await key('Blind comparison').click()
    await page.keyboard.press('Escape')
    await test.waitFor({ state: 'detached' })
    assert.deepEqual(await page.evaluate(() => [window.audition.graphs, window.audition.offline]), [1, 0])
    console.log('Blind reference identity, replay, scoring and cancellation passed on the live graph')
  } finally {
    await page.evaluate(() => window.unhook())
    await page.setViewportSize(before)
  }
}

async function checkAllHosts(page) {
  // Every host uses its own bypass address. Put the fitted and empty
  // versions in one context so even the fallback room uses the same IR.
  const hosts = await page.evaluate(async () => {
    const {
      availableEffects,
      createInsert,
      deviceKeys,
      deviceControls,
      vintageUnits,
      starting,
      makeVintage,
      vintagePlan,
      audioDefaults,
      insertDefaults,
    } = window.eq
    const rate = 48000,
      length = 8192
    const u = vintageUnits[0]
    const v = { id: u.id, on: true, values: { ...starting(u), ...u.example, color: 5, drive: 12, spread: 50 } }
    const process = (input) => {
      const l = new Float32Array(length),
        r = new Float32Array(length)
      makeVintage(rate, vintagePlan(v, rate)).process(0, input[0], input[1], l, r)
      return [l, r]
    }
    const signal = [113, 277].map((hz) =>
      Float32Array.from(
        { length },
        (_, i) => 0.34 * Math.sin((i * 2 * Math.PI * hz) / rate) + 0.12 * Math.cos(i * 0.271),
      ),
    )
    const peak = (x) => x.reduce((p, sample) => Math.max(p, Math.abs(sample)), 0)
    const error = (a, b) => Math.max(...a.map((wave, i) => peak(wave.map((x, n) => x - b[i][n]))))
    let effects = 0,
      pairs = 0,
      maxError = 0,
      minChange = Infinity
    for (const track of ['Field', 'TapeA', 'Master'])
      for (const name of availableEffects(track)) {
        effects++
        const k = deviceKeys(track)
        const [power, wet] = deviceControls(name)
        const head = track === 'TapeA' && name === 'Tape'
        const bypass = head ? 'audioTapeAHeadBypass' : power && k[power]
        const mix = wet && !head && k[wet]
        const base = {
          ...audioDefaults,
          ...insertDefaults,
          ...(bypass ? { [bypass]: 0 } : {}),
          [k.audioPeakCeiling]: -18,
          effectChains: { [track]: [name] },
        }
        if (mix) base[mix] = 55
        const cases = [{}, bypass ? { [bypass]: 1 } : {}]
        if (mix) cases.push({ [mix]: 0 })
        const limiter = name === 'Peak'
        const channels = 4 * cases.length + (limiter ? 2 : 0)
        const ctx = new OfflineAudioContext(channels, length, rate)
        const collect = ctx.createChannelMerger(channels)
        collect.connect(ctx.destination)
        const racks = []
        function path(input, settings, fitted, on = true) {
          const src = ctx.createBufferSource()
          src.buffer = ctx.createBuffer(2, length, rate)
          for (const [i, wave] of input.entries()) src.buffer.getChannelData(i).set(wave)
          const split = ctx.createChannelSplitter(2)
          for (let i = 0; i < 2; i++) split.connect(collect, i, 2 * racks.length + i)
          const rack = createInsert(track, src, split)
          const circuit = on ? v : { ...v, on: false }
          const s = { ...base, ...settings, vintageFX: fitted ? { [track]: { [name]: circuit } } : null }
          if (track === 'Master') rack.updateMaster(s, [name])
          else rack.update(s)
          racks.push(rack)
          src.start()
        }
        for (const [i, patch] of cases.entries()) {
          path(signal, patch, false)
          path(signal, patch, true, name !== 'EQ+' || i === 0)
        }
        // Peak must see the board's output so its ceiling still holds.
        if (limiter) path(process(signal), {}, false)
        await Promise.all(racks.map((r) => r.ready))
        const out = await ctx.startRendering()
        const pair = (n) => [out.getChannelData(2 * n), out.getChannelData(2 * n + 1)]
        for (let i = 0; i < cases.length; i++) {
          const plain = pair(2 * i),
            fitted = pair(2 * i + 1)
          const expected = i ? plain : limiter ? pair(racks.length - 1) : process(plain)
          const miss = error(fitted, expected)
          if (!(miss < 2e-5)) throw Error(track + ' ' + name + ' case ' + i + ' error ' + miss)
          maxError = Math.max(maxError, miss)
          if (!i) {
            const change = error(fitted, plain)
            if (!(change > 1e-4)) throw Error('Silent board on ' + track + ' ' + name)
            if (limiter && fitted.some((wave) => peak(wave) > 10 ** (-18 / 20) + 1e-5))
              throw Error(track + ' Peak ceiling')
            minChange = Math.min(minChange, change)
          }
          pairs++
        }
        for (const rack of racks) rack.close()
      }
    return { effects, pairs, maxError, minChange }
  })
  console.log('Rack comparisons', hosts)
  assert.ok(hosts.effects >= 51 && hosts.pairs >= 146, 'cover all 17 devices on three strips')
}
