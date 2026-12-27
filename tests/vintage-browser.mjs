import './background.mjs'
import './vintage-listen.mjs'
import { litStyles } from '../build/styles.mjs'
import { designerWorker } from '../build/designer-worker.mjs'
import { launchChrome } from './launch-chrome.mjs'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'audio-nodes',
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
      .map((k) => 'export * from "./src/sim/' + k + '"')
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
  const report = await page.evaluate(async () => {
    const { audioNodes, analogStage, vintagePlan, vintageUnits, makeVintage, starting, createInsert } = window.eq
    let worst = 0,
      right = 0,
      count = 0,
      wire = 0
    for (const rate of [32000, 44100, 48000, 96000])
      for (const [i, u] of vintageUnits.entries()) {
        const v = { id: u.id, on: true, values: { ...starting(u), ...u.example } }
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
    return { count, inserts, worst, right, wire, jump }
  })
  console.log('Chrome comparisons', report)
  assert.equal(report.count, 52)
  assert.equal(report.inserts, 15)
  assert.equal(report.right, 0)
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
  const trace = await page.evaluate(() => window.audition.peaks)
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
  assert.ok(+(await page.locator('[data-key="bass"] select').inputValue()) > 60)
  assert.ok(+(await page.locator('[data-key="lift"] input[type="number"]').inputValue()) < 7.9)
  await page.locator('[data-key="recover"] i').click()
  assert.equal(await page.locator('[data-key="recover"] select').inputValue(), '0')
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
      if (['program', 'master', 'tracking'].includes(id)) {
        await page.locator('dialog').evaluate((el) => (el.scrollTop = 0))
        await page.screenshot({ path: '.cache/' + id + '-' + width + '.png' })
      }
    }
  }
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
  // Mount the actual editor with a scene that owns its saved and live state.
  const studio = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
      import './src/ui/mixer'
      import { defaults } from './src/sim/settings'
      import { loadStudios } from './src/ui/studio-loader'
      import { soundPrograms } from './src/ui/mix-programs'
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
    await button('Open vintage equalizers').click({ timeout: 5000 })
    await select.selectOption(name)
    await button('Try sound').click()
    await page.keyboard.press('Escape')
  }
  await pick('Drone')
  await button('Open vintage equalizers').click()
  assert.equal(await select.inputValue(), 'mid')
  const stored = await mixer.evaluate((el) => Object.entries(el.base.vintageEQ).map(([k, v]) => [k, v.id, v.on]))
  assert.deepEqual(stored, [
    ['Drone', 'mid', true],
    ['TapeA', 'line', true],
    ['Master', 'module', true],
  ])
  await page.keyboard.press('Escape')
  assert.deepEqual(await mixer.evaluate((el) => Object.keys(window.resetMixer(el.base).vintageEQ)), ['Master'])
  await button('Vintage stage · Drive').click()
  await select.selectOption('classic')
  await button('Try sound').click()
  await page.locator('dialog[open] summary').click()
  await page.locator('dialog[open] [data-key=spread] input[type=number]').fill('43')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Escape')
  assert.deepEqual(
    await mixer.evaluate((el) => {
      const v = el.base.vintageFX.Drone.Drive
      return [v.id, v.on, v.values.spread, el.base.vintageEQ.Drone.id, window.resetMixer(el.base).vintageFX]
    }),
    ['classic', true, 43, 'mid', null],
  )
  await page.screenshot({ path: '.cache/mixer-vintage.png', fullPage: true })
  assert.deepEqual(errors, [])
  console.log('Controls checked', names.length, 'models at two widths. Audio render and echo controls passed.')
} finally {
  await browser.close()
}
