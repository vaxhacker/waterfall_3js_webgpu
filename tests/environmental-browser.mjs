import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'
import { litStyles } from '../build/styles.mjs'
import { checkTabInput } from './environmental-input.mjs'
import { changeSource } from './sidechain-browser.mjs'

// An isolated fixture makes these checks independent of GPU availability,
// audio hardware, browser microphone grants and network assets.
export async function checkEnvironment() {
  await checkTabInput()
  const { outputFiles } = await build({
    plugins: [litStyles],
    loader: { '.webp': 'dataurl', '.wgsl': 'text', '.bin': 'binary' },
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import './src/ui/mixer'
        import './src/ui/sidechain'
        import './src/ui/sensor-studio'
        import { defaults } from './src/sim/settings'
        import { Simulation } from './src/sim/dynamics'
        import { Sidechain } from './src/sim/sidechain'
        import { audioNodes } from './src/sim/audio-nodes'
        import { echoPlayer } from './src/sim/echo'
        import { createMixer } from './src/sim/mixer'
        import { createReverb } from './src/sim/reverb'
        import { areaPresets } from './src/sim/environmental-design'
        import { areaResponse } from './src/sim/environmental-acoustics'
        window.graph = { defaults, audioNodes, echoPlayer, createReverb, createMixer, areaResponse, areaPresets }
        const sim = new Simulation()
        const state = window.input = {
          settings: { ...defaults, audioLevel: 23, riverEnabled: true, region: 'Cavern' },
          requests: 0, contexts: 0, toggles: 0,
        }
        Object.defineProperty(navigator, 'mediaDevices', { value: {
          getUserMedia() { state.requests++; throw Error('Unexpected microphone request') }
        } })
        window.AudioContext = class {
          constructor() { state.contexts++; throw Error('Unexpected playback') }
        }
        const chain = state.chain = new Sidechain(() => undefined, () => state.settings)
        function sample() {
          chain.area = areaResponse(state.settings)
          chain.syncWater(sim, state.settings)
          sim.advance(0.1, state.settings)
        }
        chain.addEventListener('status', sample)
        const panels = ['side-chain', 'sound-mixer', 'sensor-studio'].map(name => document.createElement(name))
        for (const panel of panels) {
          panel.style.width = '242px'
          panel.pins = []
          panel.settings = state.settings
          panel.enabled = false
          panel.addEventListener('get-chain', ({ detail }) => detail(chain))
          panel.addEventListener('map-lfo', ({ detail }) => state.map = detail)
          panel.addEventListener('pin-setting', ({ detail }) => state.pin = detail)
          panel.addEventListener('toggle-audio', () => state.toggles++)
          panel.addEventListener('tune', ({ detail }) => {
            state.settings = { ...state.settings, ...detail }
            for (const item of panels) item.settings = state.settings
            sample()
          })
          document.body.append(panel)
        }
      `,
    },
    bundle: true,
    target: 'es2022',
    write: false,
  })
  const browser = await launchChrome({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 920, height: 800 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(5000)
    await page.setContent(`<style>
      body { display:flex; align-items:start; gap:40px; background:#142630; --aqua:#63ead6 }
    </style>`)
    await page.addScriptTag({ content: outputFiles[0].text })
    await checkReturns(page)
    await checkPing(page)
    await checkInputs(page)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}

async function checkInputs(page) {
  const side = page.locator('sensor-studio')
  const external = page.locator('side-chain')
  const sound = page.locator('sound-mixer')
  const button = (panel, name) => panel.getByRole('button', { name, exact: true })
  const read = (key) => page.evaluate((name) => window.input.settings[name], key)
  const tab = (name, panel=side) => panel.getByRole('tab',{name,exact:true}).click()
  async function apply(subject, name, panel=side) {
    const before = await page.evaluate(()=>JSON.stringify(window.input.settings))
    await panel.getByLabel(subject + ' preset', {exact:true}).selectOption({label:name})
    assert.notEqual(await page.evaluate(()=>JSON.stringify(window.input.settings)),before)
    assert.equal(await button(panel,'Apply '+subject+' preset').count(),0)
  }
  async function response(name) {
    const presets = side.locator('music-response details')
    if (!(await presets.evaluate(el => el.open))) await presets.locator('summary').click()
    await button(presets,name).click()
    await button(side,'Apply response').click()
  }
  assert.equal(await button(side, 'Connect Water').count(), 0)
  await tab('Water pickup')
  await button(side, 'Connect Water').press('Enter')
  assert.equal(await read('senseFalls'), 0)
  await button(side,'Continuous waterfall').press('Enter')
  assert.equal(await page.evaluate(() => window.input.chain.mode), 'Water')
  assert.equal(await read('senseFalls'), 100)
  assert.equal(await side.locator('environmental-meter meter').count(), 8)
  await page.waitForFunction(() => window.input.chain.level > 0)
  await apply('Water pickup','Inside the sheet')
  assert.equal(await read('senseSheet'), 160)
  await response('Waterfall motion')
  await response('Waterfall sound')
  const routes = await read('routeAmounts')
  assert.equal(routes.mist[16], 0.55)
  assert.equal(routes.audioTapeBLevel[16], 0.84)
  assert.equal(routes.audioDamping[16], -0.32)
  await response('Split the falls')
  assert.deepEqual(await read('chainLanes'), { crestGlint: 1, ripple: 2, shafts: 3 })
  assert.equal(await side.locator('pickup-meter meter').count(), 3)
  await button(side,'Edit Spray connection').click()
  await changeSource(side, 2)
  assert.equal((await read('chainLanes')).spray, 2)
  assert.equal((await read('routeAmounts')).spray[16], 0.72)
  await side.getByLabel('Sidechain amount · Spray', { exact: true }).press('Escape')
  assert.equal(await side.locator('sidechain-fields').count(), 0)
  assert.ok(await button(side, 'Edit Spray connection').evaluate(el => el.matches(':focus')))
  await side.getByRole('slider', { name: 'Falling sheet', exact: true }).press('ArrowLeft')
  assert.equal(await read('senseSheet'), 159.9)
  await button(side, 'Map LFO · Falling sheet').click()
  await checkSidechain(side.getByRole('button', { name: 'Sidechain · Falling sheet', exact:true }), 'senseSheet', 'Enter')
  await button(side, 'Pin Falling sheet').click()
  assert.equal(await page.evaluate(() => window.input.pin), 'senseSheet')
  await button(side, 'Edit value · Waterfall pickup').click()
  const exact = side.getByLabel('Exact value · Waterfall pickup', { exact: true })
  await exact.fill('68.125')
  await exact.press('Enter')
  assert.equal(await read('senseFalls'), 68.125)
  await mkdir('.cache', { recursive: true })
  await side
    .locator('.deck')
    .screenshot({ path: '.cache/environmental-water.png' })
  await button(side, 'Continuous waterfall').click()
  assert.equal(await read('senseFalls'), 0)
  assert.equal(await page.evaluate(() => window.input.chain.mode), 'Water')
  await button(side, 'Continuous waterfall').click()
  assert.equal(await read('senseFalls'), 68.125)
  await button(side, 'Disconnect Water').click()
  assert.equal(await page.evaluate(() => window.input.chain.value), 0)
  await tab('Contacts')
  await apply('Impact','Droplet taps')
  assert.equal(await read('chainAdsr'),23)
  await tab('Detector',external)
  await button(external,'Threshold ADSR').click()
  assert.equal(await read('chainAdsr'),0)
  await tab('Response',external)
  await tab('Detector',external)
  await button(external,'Threshold ADSR').click()
  assert.equal(await read('chainAdsr'),23)
  await response('Water keys')
  assert.equal((await read('chainLanes')).audioSynth, 12)
  assert.equal((await read('routeAmounts')).audioTapeBLevel[16], 0.84)
  await tab('Source',external)
  for (const panel of [external, side]) {
    assert.equal(await panel.locator('input-targets[matrix]').count(), 1)
    await button(panel, 'Edit Spray connection').waitFor()
  }
  await tab('Matrix')
  await button(side,'Edit Spray connection').click()
  await changeSource(side, 8, 'Scene', 'Level')
  await tab('Signals')
  await button(side,'Edit Spray connection').waitFor()
  const spray = external.locator('.connection').filter({ has: page.locator('[data-edit="spray"]') })
  assert.equal(await spray.count(), 0, 'Wind is a scene reading, not an input band')
  await side.locator('.connection').filter({ has: page.locator('[data-edit="spray"]') }).getByText('Wind level').waitFor()
  assert.equal((await read('chainLanes')).spray, 8)
  await response('Storm echoes')
  await response('Fire choir')
  assert.equal((await read('chainLanes')).audioEcho, 16)
  assert.equal((await read('chainLanes')).audioChoir, 10)
  await tab('Signals')
  assert.equal(await side.locator('sensor-screen [role=meter]').count(), 20)
  assert.equal(await side.locator('sensor-screen [data-linked]').count(), 6)
  await side.locator('.timing summary').click()
  await side.getByRole('slider', { name: 'Retrigger delay', exact: true }).press('ArrowRight')
  assert.equal(await read('sceneCooldown'), 106)
  assert.equal(await page.evaluate(() => window.input.chain.mode), undefined)
  await side.locator('sensor-screen')
    .screenshot({ path: '.cache/scene-signals.png' })
  await sound.locator('mix-strip[track="TapeB"] .owner').click()
  await sound.locator('rack-device[data-device="ReturnReverb"]').scrollIntoViewIfNeeded()
  const toggle = button(sound, 'Use scene reflections')
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
  await toggle.press('Space')
  assert.equal(await read('audioArea'), 100)
  await apply('Reverb','Stone chamber',sound)
  assert.equal(await read('audioSize'), 162)
  await sound.getByRole('slider', { name: 'Area blend', exact: true }).press('ArrowLeft')
  assert.equal(await read('audioArea'), 99.9)
  await toggle.press('Space')
  assert.equal(await read('audioArea'), 0)
  await toggle.press('Space')
  assert.equal(await read('audioArea'), 99.9)
  await button(sound, 'LFO A · Listening depth').click()
  assert.deepEqual(await page.evaluate(() => window.input.map), { key: 'audioImmersion', bit: 1 })
  assert.equal(await sound.locator('environmental-meter i').count(), 6)
  const map=sound.locator('echo-map')
  await button(map,'Height').click()
  assert.equal(await map.getByRole('img').getAttribute('aria-label'),'Side view of reflection paths')
  await button(map,'Left bank').press('Enter')
  assert.equal(await button(map,'Left bank').getAttribute('aria-pressed'),'true')
  assert.equal(await map.locator('path.active').count(),1)
  await button(map,'Plan').click()
  await button(map,'Enable sound to ping').waitFor()
  assert.ok(await map.evaluate(node=>node.scrollWidth<=node.clientWidth+1))
  await sound
    .locator('section[aria-label="Area acoustics"]')
    .screenshot({ path: '.cache/environmental-room.png' })
  await apply('Reverb','Open air',sound)
  assert.equal(await read('audioArea'), 0)
  assert.equal(await read('audioLevel'), 23)
  const stats = await page.evaluate(() => {
    const { requests, contexts, toggles } = window.input
    const overflow = [...document.body.children].filter((el) => el.scrollWidth > el.clientWidth + 1)
    return { requests, contexts, toggles, overflow: overflow.map((el) => el.localName) }
  })
  assert.deepEqual(stats, { requests: 0, contexts: 0, toggles: 0, overflow: [] })
}

async function checkPing(page){
  const peaks=await page.evaluate(async()=>{
    const {echoPlayer,areaPresets,areaResponse,audioNodes,defaults}=window.graph
    const area=areaResponse({...defaults,...areaPresets['Stone chamber']})
    const checks=[]
    // The fourth isolated output is a selected strip. Its mix ping must
    // never double up on dry or Return B, and path pings stay on Master.
    for(const [mode, track] of [['mix'], [0], ['early'], ['mix','Birds'], ['early','Birds']]){
      const ctx=new OfflineAudioContext(4,48000,48000)
      const nodes=audioNodes(ctx)
      const sum=ctx.createChannelMerger(4)
      sum.connect(ctx.destination)
      const paths=[0,1,2,3].map(i=>{
        const node=nodes.gain(1)
        node.connect(sum,0,i)
        return node
      })
      const p=echoPlayer(nodes,paths[0],paths[1],paths[2],id=>{
        if(id!=='Birds')throw Error('Wrong strip for room ping')
        return paths[3]
      })
      if(!p.play({mode,area,track})||p.play({mode,area,track}))throw Error('Ping guard')
      const audio=await ctx.startRendering()
      p.stop()
      nodes.stop()
      checks.push(paths.map((_,i)=>audio.getChannelData(i).reduce((v,s)=>Math.max(v,Math.abs(s)),0)))
    }
    return checks
  })
  assert.deepEqual(peaks.map(row=>row.map(n=>n>0)),[
    [false,true,true,false], [true,false,false,false], [true,false,false,false],
    [false,false,false,true], [true,false,false,false],
  ])
  assert.ok(Math.max(...peaks.flat())<.16)
}

async function checkReturns(page) {
  const report = await page.evaluate(async () => {
    const { defaults, audioNodes, createMixer, createReverb, areaPresets, areaResponse } = window.graph
    const audio = {
      ...defaults,
      ...areaPresets['At the falls'],
      region: 'Cavern',
      audioRoom: 2,
      audioPredelay: 32,
      audioTapeBLevel: 0,
      audioDamping: 16000,
      audioScatter: 0,
      audioLowCut: 0,
    }
    async function render(rate, changes, move = false) {
      const s = { ...audio, ...changes }
      const ctx = new OfflineAudioContext(4, 3 * rate, rate)
      const nodes = audioNodes(ctx)
      // Keep the return and the unprocessed strip on separate channel
      // pairs. A limiter or wet/dry crossfade would hide feedback spikes.
      const capture = ctx.createChannelMerger(4)
      capture.connect(ctx.destination)
      const pair = (first) => {
        const input = ctx.createChannelSplitter(2)
        input.connect(capture, 0, first)
        input.connect(capture, 1, first + 1)
        return input
      }
      const send = nodes.gain(1)
      const mixer = createMixer(nodes, pair(2), send, nodes.gain(1))
      mixer.update(s)
      const impulse = ctx.createBuffer(2, 128, rate)
      const events = { createConvolver: 0, createBuffer: 0, createDelay: 0, createConstantSource: 0, read: 0 }
      for (const key of ['createConvolver', 'createBuffer', 'createDelay', 'createConstantSource']) {
        const create = ctx[key].bind(ctx)
        ctx[key] = (...args) => {
          events[key]++
          return create(...args)
        }
      }
      const room = createReverb(
        nodes,
        send,
        pair(0),
        impulse,
        async () => {
          events.read++
          return impulse
        },
        new AbortController().signal,
      )
      const area = areaResponse(s)
      // A fully local room has six delay heads and leaves the impulse
      // player asleep. With a partial blend, count its actual installation
      // before taking the baseline for the no-rebuild check below.
      await room(s, area)
      const initial = { ...events }
      if (move) {
        const tone = nodes.oscillator(180)
        tone.connect(nodes.gain(0.03)).connect(mixer.inputs.Falls)
        tone.stop(2.2)
        for (let i = 1; i < 42; i++) {
          ctx.suspend(i * 0.05).then(() => {
            const position = {
              ...s,
              audioSize: 60 + ((i * 17) % 130),
              audioImmersion: (i * 7) % 101,
              audioListen: (i * 23) % 101,
              audioScatter: (i * 19) % 101,
            }
            room(position, areaResponse(position))
            return ctx.resume()
          })
        }
      } else {
        const strike = ctx.createBufferSource()
        strike.buffer = ctx.createBuffer(2, 128, rate)
        for (let i = 0; i < 2; i++) strike.buffer.getChannelData(i)[0] = 0.25
        strike.connect(mixer.inputs.Falls)
        strike.start(1)
      }
      const field = await ctx.startRendering()
      const [left, right] = [field.getChannelData(0), field.getChannelData(1)]
      const [dryL, dryR] = [field.getChannelData(2), field.getChannelData(3)]
      let energy = 0,
        treble = 0,
        late = 0,
        difference = 0,
        peak = 0,
        jump = 0,
        onset = -1,
        dry = 0
      for (let i = 0; i < field.length; i++) {
        const amplitude = Math.max(Math.abs(left[i]), Math.abs(right[i]))
        if (onset < 0 && amplitude > 0.00001) onset = i / rate - 1
        const power = left[i] ** 2 + right[i] ** 2
        dry += dryL[i] ** 2 + dryR[i] ** 2
        energy += power
        if (i > rate * 1.32) late += power
        difference += (left[i] - right[i]) ** 2
        peak = Math.max(peak, amplitude)
        if (i > 0) {
          const dx = left[i] - left[i - 1],
            dy = right[i] - right[i - 1]
          jump = Math.max(jump, Math.abs(dx), Math.abs(dy))
          treble += dx ** 2 + dy ** 2
        }
      }
      const expected = area.predelay + Math.min(...area.taps.filter((t) => t.gain).map((t) => t.delay))
      return { energy, dry, late, peak, treble, jump, difference, onset, expected, initial, events }
    }
    // Exercise the high-feedback path with the original room, a hybrid
    // and local taps. Nesting the diffusers inside the feedback loop
    // made a 0.25 impulse grow above full scale here, even in the old room.
    const repeats = []
    for (const rate of [44100, 48000]) {
      for (const blend of [0, 50, 100]) {
        for (const tail of [1.2, 12]) {
          const result = await render(rate, {
            audioArea: blend,
            audioRoom: 0,
            audioTail: tail,
            audioEarly: 100,
            audioDiffusion: 85,
          })
          repeats.push({
            rate,
            blend,
            tail,
            dry: result.dry,
            peak: result.peak,
            late: result.late,
            energy: result.energy,
          })
        }
      }
    }
    return {
      repeats,
      mixed: await render(48000, { audioArea: 50, audioRoom: 0 }),
      air: await render(48000, {}),
      water: await render(48000, { audioImmersion: 100 }),
      chamber: await render(44100, areaPresets['Stone chamber']),
      muted: await render(44100, { audioMixFallsMute: 1 }),
      noSend: await render(48000, { audioMixFallsTapeB: -60 }),
      noDry: await render(48000, { audioMixFallsDry: -60 }),
      solo: await render(48000, { audioMixFieldSolo: 1 }),
      moving: await render(48000, {}, true),
    }
  })
  for (const result of report.repeats) {
    const { peak, late, energy, dry } = result
    assert.ok(peak > 0 && peak < 0.2 && energy < 0.15, JSON.stringify(result))
    assert.ok(late > 0 && late < 0.8 * energy, JSON.stringify(result))
    assert.equal(dry, 0.125)
  }
  for (const item of [report.air, report.water, report.chamber]) {
    assert.ok(Math.abs(item.onset - item.expected) < 0.001)
    assert.ok(item.energy > 0.00001 && item.peak < 1 && item.difference > 1e-6)
    assert.equal(item.events.read, 0)
    assert.equal(item.events.createConvolver, 0)
  }
  // Positive control for the counter. At half blend the synthetic gorge
  // uses the supplied impulse. It needs one convolver and no file fetch.
  assert.equal(report.mixed.events.createConvolver, 1)
  assert.equal(report.mixed.events.read, 0)
  assert.ok(report.mixed.energy > 0 && report.mixed.peak < 1)
  assert.ok(report.water.treble / report.water.energy < (0.3 * report.air.treble) / report.air.energy)
  assert.ok(report.chamber.late > 1e-8)
  for (const silent of [report.muted, report.solo]) {
    assert.equal(silent.dry, 0)
    assert.equal(silent.energy, 0)
  }
  assert.equal(report.noSend.energy, 0)
  assert.equal(report.noSend.dry, 0.125)
  assert.equal(report.noDry.dry, 0)
  assert.ok(Math.abs(report.noDry.energy - report.air.energy) < 1e-6)
  assert.equal(report.moving.events.createConstantSource, 6)
  assert.deepEqual(report.moving.events, report.moving.initial)
  assert.ok(
    report.moving.peak > 0 && report.moving.peak < 0.25 && report.moving.jump < 0.003,
    JSON.stringify(report.moving),
  )
  console.log('Area acoustics', {
    worstPeak: Math.max(...report.repeats.map((r) => r.peak)),
    firstAirMs: report.air.onset * 1000,
    firstSubmergedMs: report.water.onset * 1000,
    automationJump: report.moving.jump,
    graph: report.moving.events,
  })
}
