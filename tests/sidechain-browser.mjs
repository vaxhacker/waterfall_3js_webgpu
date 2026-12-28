import assert from 'node:assert/strict'

// Inspect the real detector filters at exact audio-clock positions. The
// oscillators and input buffers must be inaudible, even with the gate open.
export async function checkDetector(page) {
  const result = await page.evaluate(async () => {
    const { Sidechain, defaults, chainPresets, addChainRoutes, liveSettings } = window.detector
    async function render(ctx, times, read) {
      const pauses = times.map((time, i) =>
        ctx.suspend(time).then(async () => {
          try {
            read(i)
          } finally {
            await ctx.resume()
          }
        }),
      )
      const [buffer] = await Promise.all([ctx.startRendering(), ...pauses])
      for (const ear of [0, 1])
        if (!buffer.getChannelData(ear).every((x) => x === 0)) throw Error('Audible detector input')
    }

    // In phase, opposite polarity, right only, then a five-millisecond
    // burst one frame before the read. The final read should find silence.
    const rates = []
    for (const rate of [32000, 44100, 48000, 96000, 192000]) {
      const ctx = new OfflineAudioContext(2, rate, rate)
      const src = ctx.createBufferSource()
      src.buffer = ctx.createBuffer(2, ctx.length, rate)
      for (const ear of [0, 1]) {
        const data = src.buffer.getChannelData(ear)
        for (let i = 0; i < data.length; i++) {
          const t = i / rate
          const gain =
            t < 0.15 ? 1 : t < 0.3 ? (ear ? -1 : 1) : t < 0.45 ? ear : Number(t >= 0.5 && t < 0.505)
          data[i] = gain * 0.5 * Math.sin(2 * Math.PI * 1000 * t)
        }
      }
      const settings = { ...defaults, chainGain: 0, chainPeak: 0 }
      const chain = new Sidechain(
        () => src,
        () => settings,
      )
      await chain.connect('Mix')
      src.start()
      const inputs = []
      await render(ctx, [0.14, 0.29, 0.44, 0.533, 0.65], () => {
        chain.tick(settings, 1 / 30)
        inputs.push(chain.input)
      })
      rates.push({ rate, inputs })
      chain.disconnect()
    }

    // A separate mono tone centred inside each preset's passband should
    // move every suggested route, including negative-depth ducking.
    const ctx = new OfflineAudioContext(2, 24000, 48000)
    const probes = []
    for (const preset of chainPresets) {
      const s = { ...defaults, ...preset.patch, ...addChainRoutes(defaults, preset), audioPad: 56 }
      const tone = ctx.createOscillator()
      tone.frequency.value = Math.sqrt(s.chainLow * s.chainHigh)
      const chain = new Sidechain(
        () => tone,
        () => s,
      )
      await chain.connect('Mix')
      tone.start()
      tone.stop(0.2)
      probes.push({ chain, preset, s })
    }
    await render(ctx, [0.12, 0.42], (i) => {
      for (const { chain, s, preset } of probes) {
        chain.tick(s, i ? 30 : 0.12)
        if (i) {
          if (!(Math.abs(chain.value) < 0.0001)) throw Error(`Stuck detector ${preset.name}`)
          chain.disconnect()
          continue
        }
        const live = liveSettings(s, { time: 0, signalTime: 0 }, chain.value)
        for (const [key, amount] of Object.entries(preset.suggestions))
          if (!((live[key] - s[key]) * amount * s.chainDepth > 0)) throw Error(`${preset.name} ${key}`)
      }
    })
    return { rates, presets: probes.length }
  })
  for (const { rate, inputs } of result.rates) {
    const expected = [Math.SQRT1_2 * 0.5, Math.SQRT1_2 * 0.5, 0.25, 0.121, 0]
    inputs.forEach((value, i) => {
      assert.ok(Math.abs(value - expected[i]) < 0.002, `${rate} Hz stage ${i}: ${value}`)
    })
  }
  console.log(
    'Sidechain',
    result.presets,
    'presets, stereo phase and short bursts at',
    result.rates.map((r) => r.rate),
  )
}

// A 100 ms mono loop with a peak of 0.5 and RMS of sqrt(1/8). This goes
// through the same File, decodeAudioData and looping source as a user WAV.
export function toneFile() {
  const rate = 48000
  const pcm = Buffer.alloc(rate / 5)
  for (let i = 0; i < pcm.length / 2; i++)
    pcm.writeInt16LE(Math.round(16384 * Math.sin((2 * Math.PI * 1000 * i) / rate)), 2 * i)
  const header = Buffer.alloc(44)
  header.write('RIFF')
  header.writeUInt32LE(36 + pcm.length, 4)
  header.write('WAVEfmt ', 8)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(1, 22)
  header.writeUInt32LE(rate, 24)
  header.writeUInt32LE(rate * 2, 28)
  header.writeUInt16LE(2, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36)
  header.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([header, pcm])
}

export async function checkFile(page, side) {
  // An earlier preview can leave the native picker in test mode. Exercise
  // the same explicit Choose file gesture a player uses for a live source.
  const chooseFile = async file => {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'),
      side.getByRole('button', { name:'Choose file', exact:true }).click()])
    await picker.setFiles(file)
  }
  const tune = (patch) =>
    side.evaluate((panel, detail) => panel.dispatchEvent(new CustomEvent('tune', { detail })), patch)
  await tune(
    await page.evaluate(() => ({
      ...window.detector.defaults,
      chainGain: 0,
      chainAdsr: 100,
      chainThreshold: -12,
      chainEqCHz: 1000,
      chainCompThreshold: -18,
      chainCompRatio: 12,
      chainCompKnee: 0,
      chainCompAttack: 1,
      chainCompTrim: -18,
    })),
  )
  await chooseFile({ name: 'tone.wav', mimeType: 'audio/wav', buffer: toneFile() })
  await page.waitForFunction(() => window.source.mode === 'File' && window.source.stage === 'Sustain')
  const rms = () => page.waitForFunction(() => Math.abs(window.source.input - Math.sqrt(1 / 8)) < 0.005)
  await rms()
  await tune({ chainEqCGain: -18 })
  await page.waitForFunction(
    () => window.source.stage === 'Idle' && Math.abs(window.source.input - 0.0445) < 0.002,
  )
  // Move the same cut from EQ to the detector filter. Only the latter
  // should leave a loud signal at the compressor's input.
  await tune({ chainCompress: true })
  await page.waitForFunction(
    () => window.source.input > 0.008 && window.source.input < 0.025 && window.source.reduction < 0.1,
  )
  await tune({ chainEqCGain: 0, chainHigh: 100 })
  await page.waitForFunction(() => window.source.input < 0.01 && window.source.reduction > 7)
  await tune({ chainCompress: false, chainLow: 3000, chainHigh: 200 })
  await page.waitForFunction(() => window.source.input > 0.34 && window.source.reduction === 0)
  await tune({ chainLow: 35, chainHigh: 9000, chainPeak: 100 })
  await page.waitForFunction(() => Math.abs(window.source.input - 0.5) < 0.005)
  await tune({ chainPeak: 0 })
  await rms()
  await side.getByRole('button', { name: 'Disconnect input' }).click()
  await chooseFile({ name: 'invalid.wav', mimeType: 'audio/wav', buffer: Buffer.from('not a WAV') })
  await page.waitForFunction(() => !window.source.mode && window.source.message.includes('Could not open'))
}

// The standalone panels have no app shell. Expose one destination outside
// the panel for each Map request and let the panel commit its own edit.
export async function mapDestination(panel, key) {
  await panel.evaluate((el, key) => {
    el.addEventListener('map-sidechain', ({ detail }) => {
      const target = document.createElement('button')
      target.id = 'fixture-destination'
      target.textContent = key
      target.dataset.lane = detail.lane
      target.style.cssText = 'position:fixed;right:0;top:0;z-index:100000'
      target.onclick = () => {
        target.remove()
        detail.connect(key)
      }
      document.body.append(target)
    }, { once: true })
  }, key)
  return panel.page().locator('#fixture-destination')
}

export async function changeSource(panel, lane, ...banks) {
  const fields = panel.locator('sidechain-fields')
  const sources = fields.locator('route-sources')
  await fields.getByRole('button', { name: 'Change source' }).click()
  for (const name of banks) await sources.getByRole('button', { name, exact: true }).click()
  await sources.locator(`button[data-lane="${lane}"]`).click()
}

// Run the first-use journey against real Lit controls, file chooser and a
// decoding AudioContext. The file, tab and microphone are synthetic.
export async function checkInputWorkflow(page, side) {
  const targets = side.locator('input-targets[matrix]')
  const map = targets.locator('#add')
  const button = name => side.getByRole('button', { name, exact: true })
  const tab = name => side.getByRole('tab', { name, exact: true }).click()
  const select = name => side.getByLabel(name, { exact: true })
  const desk = page.locator('studio-window')
  const scene = () => page.evaluate(() => window.panel.settings)
  const midrange = active => page.waitForFunction(expected => {
    const meter = window.panel.shadowRoot.querySelector('input-meter').shadowRoot
      .querySelector('chain-meters')?.shadowRoot.querySelector('#Midrange')
    return meter && (expected ? meter.value > 0.05 : meter.value < 0.015)
  }, active, { timeout: 4000 })
  const changed = (a,b) => Object.keys(a).filter(key => JSON.stringify(a[key]) !== JSON.stringify(b[key])).sort()
  const original = await scene()
  const test = async (name, filename) => {
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button(name).press('Enter')])
    await chooser.setFiles({name:filename, mimeType:'audio/wav', buffer:toneFile()})
    await page.waitForFunction(() => window.source.test?.level > 0.01)
  }
  const add = async lane => {
    const before = await scene()
    const target = await mapDestination(side, 'spray')
    await map.press('Enter')
    assert.deepEqual(await scene(), before)
    assert.equal(await target.getAttribute('data-lane'), String(lane))
    await target.press('Enter')
    await button('Edit Spray connection').waitFor()
  }
  const shot = name => desk.screenshot({path:'.cache/'+name+'.png'})
  const layout = async (width, height, name) => {
    await page.setViewportSize({width,height})
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    if (name) await shot('input-' + name)
    const issues = await side.evaluate(el => {
      const tabs = el.shadowRoot.querySelector('studio-tabs').shadowRoot
      const elements = [window.desk,window.desk.shadowRoot.querySelector('#content'),el,
        el.shadowRoot.querySelector('.live'),tabs.querySelector('#view'),...tabs.querySelectorAll('button')]
      return elements.filter(element=>element.scrollWidth > element.clientWidth + 1)
        .map(e=>[e.id || e.tagName, e.scrollWidth, e.clientWidth])
    })
    assert.deepEqual(issues,[], 'Horizontal overflow at ' + width + ' px, ' + name + ' — ' + JSON.stringify(issues))
  }
  await test('Test input','check.wav')
  await layout(278,640,'278')
  await layout(390,844,'390')
  await layout(640,420,'short')
  await layout(900,810)
  assert.deepEqual(await scene(),original)
  assert.deepEqual(await page.evaluate(() => [window.source.mode??null, window.source.value,
    window.source.accent, window.source.keyLevel(1)??null]),[null,0,0,null])
  await button('Use this source').click()
  await page.waitForFunction(() => window.source.mode==='File' && window.source.level>0.01)
  await midrange(true)
  assert.deepEqual(await scene(),original)
  await button('Test input').press('Space')
  await page.waitForFunction(() => window.source.test?.level > 0.01)
  const raw = side.getByRole('meter',{name:'Incoming level in dBFS'})
  await page.waitForFunction(() => window.panel.shadowRoot.querySelector('input-meter')
    .shadowRoot.querySelector('meter').value > -12)
  // A newly connected analyser still has silence at the front of its
  // 160 ms history. Half a window of this tone already crosses −12 dBFS.
  // Allow one full history and a meter refresh on the audio clock before
  // checking the level. Waiting for the expected answer could hide a drift.
  const clock = await page.evaluateHandle(() => window.contexts.findLast(c => c.state === 'running'))
  try {
    const end = await clock.evaluate(c => c.currentTime + .16 + .05)
    await page.waitForFunction(({ clock, end }) => clock.currentTime >= end, { clock, end })
    const value = await raw.evaluate(el => el.value)
    assert.ok(Math.abs(value + 9.03) < .3, 'Incoming RMS after the first full window, dBFS ' + value)
  } finally {
    await clock.dispose()
  }
  await button('Stop test').press('Escape')
  assert.ok(await button('Test input').evaluate(el=>el.matches(':focus')))
  assert.deepEqual(await scene(),original)
  assert.equal(await targets.count(), 1)
  assert.equal(await targets.locator('select, input[type=search]').count(), 0)
  assert.equal((await map.textContent()).trim(), 'Map File level')
  assert.equal(await targets.getByRole('button', {name:'Scene',exact:true}).count(),0)
  await layout(278,640,'add-small')
  await layout(900,810,'add')
  await targets.locator('.matrix-case').screenshot({path:'.cache/sc-file.png'})
  // The same File level choice is available in Sens0R while connected.
  assert.equal(await side.getByRole('button',{name:/Sens0R/i}).count(),0)
  await page.evaluate(async () => {
    document.body.append(window.sensor)
    await window.sensor.openTarget()
  })
  const sensor = page.locator('sensor-studio')
  const choices = sensor.locator('.matrix-case > route-sources')
  const input = choices.getByRole('button',{name:'Input',exact:true})
  await input.click()
  await sensor.getByRole('button',{name:'Map File level',exact:true}).waitFor()
  assert.equal(await input.getAttribute('aria-pressed'),'true')
  assert.equal(await choices.getByRole('button',{name:'File level',exact:true}).getAttribute('aria-pressed'),'true')
  await page.mouse.move(1,1)
  await sensor.locator('article').screenshot({path:'.cache/sc-input-selected.png'})
  await choices.getByRole('button',{name:'Bass',exact:true}).click()
  await sensor.getByRole('button',{name:'Map Bass',exact:true}).waitFor()
  assert.deepEqual(await scene(),original)
  await sensor.evaluate(el => el.remove())
  await map.scrollIntoViewIfNeeded()
  assert.equal(await map.evaluate(el => {
    const r = el.getBoundingClientRect()
    return el.matches(':enabled') && el.getRootNode().elementFromPoint(r.x+r.width/2,r.y+r.height/2) === el
  }),true)
  await add(0)
  const linked = await scene()
  assert.deepEqual(changed(original,linked),['routeAmounts','routes'])
  assert.equal(linked.routes.spray,16)
  assert.equal(Math.abs(linked.routeAmounts.spray[16]),0.4)
  const movement = await page.evaluate(() => {
    const before = window.panel.settings
    const live = window.detector.liveSettings(before,{time:0,signalTime:0},window.source)
    return [before.spray,live.spray,before.flow,live.flow]
  })
  assert.notEqual(movement[0], movement[1])
  assert.equal(movement[2], movement[3])
  assert.equal(await button('Edit Spray connection').getAttribute('aria-expanded'), 'true')
  await targets.getByRole('meter', { name: 'Envelope level' }).waitFor()
  assert.match(await targets.locator('.source').innerText(), /File level[\s\S]*Env/)
  await side.getByRole('button',{ name:/Type Sidechain amount/ }).click()
  await select('Amount %').fill('-31')
  await select('Amount %').press('Enter')
  const edited = await scene()
  assert.deepEqual(changed(linked,edited),['routeAmounts'])
  assert.equal(edited.routeAmounts.spray[16],-0.31)
  await changeSource(targets, 3)
  await side.getByRole('checkbox',{name:/Map range/}).check()
  await side.locator('route-range summary').click()
  await select('Scale ×').fill('2')
  await select('Scale ×').press('Enter')
  await select('Curve').fill('1.6')
  await select('Curve').press('Enter')
  const ranged = await scene()
  assert.equal(ranged.chainLanes.spray,3)
  assert.equal(ranged.routeRanges.spray[16].curve,1.6)
  await button('Remove Spray connection').click()
  assert.ok(await map.evaluate(el => el.matches(':focus')))
  const detached = await scene()
  assert.deepEqual(changed(ranged,detached),['routes'])
  const sources = targets.locator('route-sources')
  await sources.locator('[data-lane="3"]').click()
  await add(3)
  assert.deepEqual(await scene(),ranged)
  await button('Remove Spray connection').click()
  await sources.locator('[data-lane="0"]').click()
  await add(0)
  const remapped = await scene()
  assert.deepEqual(changed(ranged,remapped), ['chainLanes'])
  assert.deepEqual(remapped.chainLanes, linked.chainLanes)
  for (const view of ['Source','Response','Input EQ','Compressor','Detector']) {
    await tab(view)
    await page.waitForFunction(visible=>!!window.source.lanes===visible,view==='Source')
    await layout(278,640,view.toLowerCase().replace(' ','-')+'-small')
    await layout(900,810,view === 'Source' ? 'linked' : view.toLowerCase().replace(' ','-'))
  }
  await tab('Source')
  await button('Undo Add Spray').click()
  assert.deepEqual(await scene(),detached)
  await button('Redo Add Spray').click()
  assert.deepEqual(await scene(),remapped)
  await tab('Source')
  await test('Test before replacing','alternate.wav')
  assert.equal(await page.evaluate(()=>window.source.label),'check.wav')
  await desk.getByRole('button',{name:'Fold Input'}).click()
  await page.waitForFunction(()=>!window.source.test && !window.source.lanes)
  assert.deepEqual(await scene(),remapped)
  await desk.getByRole('button',{name:'Expand Input'}).click()
  await page.waitForFunction(()=>!!window.source.lanes)
  await page.waitForFunction(()=>window.contexts.filter(c=>c.state!=='closed').length===1)
  await midrange(true)
  await page.evaluate(()=>window.contexts.find(c=>c.state==='running').suspend())
  await midrange(false)
  await button('Resume input').click()
  await midrange(true)
  await page.waitForFunction(()=>window.contexts.some(c=>c.state==='running'))
  // Selecting an undecodable replacement retains the original player and
  // the same file position. No partial edit or clock change.
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button('Replace file').press('Enter')])
  await chooser.setFiles({name:'bad.wav',mimeType:'audio/wav',buffer:Buffer.from('bad')})
  await page.waitForFunction(()=>!!window.source.error)
  assert.equal(await page.evaluate(()=>window.source.label),'check.wav')
  assert.deepEqual(await scene(),remapped)
  await button('Disconnect input').press('Enter')
  assert.match(await button('Edit Spray connection').innerText(), /Waiting.*range/i)
  assert.equal(await targets.locator('.matrix-case > route-sources, #add').count(),0)
  await targets.getByText('Full input',{exact:true}).first().waitFor()
  await targets.locator('.matrix-case').screenshot({path:'.cache/sc-dormant.png'})
  assert.deepEqual(await scene(),remapped)
  await button('Undo Add Spray').click()
  assert.deepEqual(await scene(),detached)
  await page.evaluate(() => {
    const s = window.panel.settings
    window.externalEdit({
      routes:{spray:1},routeAmounts:{spray:{...s.routeAmounts.spray,1:0.23}},
    })
    window.sensor.owner = window.panel.owner = window.sceneA = {}
  })
  const dormant = await scene()
  assert.equal(await map.count(),0)
  await test('Test input','reconnect.wav')
  await button('Use this source').click()
  await page.waitForFunction(() => window.source.mode==='File' && window.source.level>0.01)
  await add(0)
  await button('Disconnect input').click()
  const mixed = await scene()
  assert.equal(mixed.routes.spray,17)
  assert.equal(mixed.routeAmounts.spray[1],0.23)
  assert.deepEqual(mixed.routeRanges.spray, dormant.routeRanges.spray)
  assert.equal(mixed.routeAmounts.spray[16], -0.31)
  assert.equal(mixed.chainLanes.spray,undefined)
  await page.evaluate(() => {
    // A separate editor modifies oscillator B after the SC edit.
    const s = window.panel.settings
    window.externalEdit({
      routes:{spray:19},routeAmounts:{spray:{...s.routeAmounts.spray,2:-0.8}},
    })
  })
  await button('Undo Add Spray').click()
  const preserved = await scene()
  assert.equal(preserved.routes.spray,3)
  assert.deepEqual(preserved.routeRanges,dormant.routeRanges)
  assert.deepEqual(preserved.chainLanes,dormant.chainLanes)
  assert.deepEqual(preserved.routeAmounts.spray,{1:0.23,2:-0.8,16:-0.31})
  await tab('Response')
  await select('Response preset').selectOption('Afterimage')
  await button('Apply response').click()
  await page.evaluate(() => {
    window.externalEdit({trailTint:48})
    window.desk.remove()
    document.body.append(window.desk)
  })
  await button('Undo Afterimage').click()
  const restored = await scene()
  assert.equal(restored.trailTint,48)
  assert.deepEqual(changed(preserved,restored),['trailTint'])
  await page.evaluate(()=>window.panel.owner={})
  assert.equal(await button('Undo').isDisabled(),true)
  assert.equal(await select('Response preset').inputValue(),'')
  await page.evaluate(()=>window.panel.owner=window.sceneA)
  assert.equal(await button('Redo Afterimage').isEnabled(),true)
  await tab('Source')
  await page.evaluate(original=>{
    window.externalEdit(original)
    window.panel.owner={}
    window.changes=[]
  },original)
  assert.deepEqual(await scene(),original)
  console.log('Input workflow passed. File preview, single-target motion, exact edits, ranges, dormant routes, A/B history and later manual edits.')
}
