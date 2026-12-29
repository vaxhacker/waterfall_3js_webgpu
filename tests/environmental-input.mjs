import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'
import { litStyles } from '../build/styles.mjs'
import { checkMusicResponse, checkMusicLevels } from './music-response.mjs'
import { checkDetector, checkMicLevels, checkInputWorkflow } from './sidechain-browser.mjs'

// Synthetic audio and a blank canvas exercise actual MediaStreamAudioSource,
// EQ, compressor and follower nodes. Never call either browser capture API.
export async function checkTabInput() {
  const { outputFiles } = await build({
    plugins: [litStyles],
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import './src/ui/sidechain'
        import './src/ui/sensor-studio'
        import './src/ui/studio-window'
        import {updateWindowStyle} from './src/ui/window-theme'
        import { Sidechain } from './src/sim/sidechain'
        import { chainPresets, addChainRoutes } from './src/sim/sidechain-presets'
        import { kickTest } from './src/sim/music-looks'
        import { liveSettings } from './src/sim/modulation'
        import { defaults } from './src/sim/settings'
        window.detector = { Sidechain, defaults, chainPresets, addChainRoutes, liveSettings, kickTest }
        let settings = {...defaults, chainCompress:true, chainCompThreshold:-38,chainCompRatio:12, chainCompAttack:5}
        const c = window.source = new Sidechain(()=>undefined,()=>settings)
        const panel = document.createElement('side-chain')
        const desk = document.createElement('studio-window')
        desk.id='input'
        desk.heading='Input'
        desk.subtitle='Hidden Sanctuary'
        updateWindowStyle(desk.style,settings)
        desk.append(panel)
        window.desk = desk
        window.panel = panel
        window.changes = []
        panel.pins=[]
        panel.settings=settings
        const sensor = window.sensor = document.createElement('sensor-studio')
        sensor.style.cssText = 'position:fixed;inset:5px;overflow:auto;z-index:1000;max-width:850px'
        sensor.addEventListener('get-chain', ({detail})=>detail(c))
        sensor.addEventListener('tune', ({detail})=>window.externalEdit(detail))
        sensor.settings = settings
        window.externalEdit = detail => { sensor.settings = panel.settings = settings = { ...settings, ...detail } }
        panel.addEventListener('tune', ({ detail }) => {
          window.changes.push(Object.keys(detail))
          window.externalEdit(detail)
        })
        panel.addEventListener('get-chain',({detail})=>detail(c))
        document.body.append(desk)
        window.timer=setInterval(()=>c.tick(settings, .02),20)
      `,
    },
    bundle: true,
    write: false,
    target: 'es2022',
  })
  const browser = await launchChrome({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 480, height: 800 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(20000)
    await page.route('**/*', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><body style="background:#142630;--aqua:#63ead6">',
      }),
    )
    await page.goto('https://cascade.test/')
    await page.evaluate(() => {
      const api = new EventTarget()
      Object.defineProperty(navigator, 'mediaDevices', { value: api })
      const Native = AudioContext
      const report = { picker: [], mic: [], sinks: 0, sources: [], enumerations: 0 }
      window.report = report
      const contexts = []
      window.contexts = contexts
      window.audioTracks = []
      const real = AudioNode.prototype.connect
      AudioNode.prototype.connect = function (target, ...args) {
        if (target instanceof AudioDestinationNode) report.sinks++
        return real.call(this, target, ...args)
      }
      window.AudioContext = class extends Native {
        constructor() {
          super()
          contexts.push(this)
        }
        createMediaStreamSource(stream) {
          report.sources.push(stream.getTracks().map((t) => t.kind))
          return super.createMediaStreamSource(stream)
        }
      }
      window.plugs = [
        { kind: 'audioinput', label: 'Desk microphone', deviceId: 'desk' },
        { kind: 'audiooutput', label: 'Speaker', deviceId: 'out' },
        {
          kind: 'audioinput',
          label: 'Virtual loopback for desktop audio and music applications',
          deviceId: 'loop',
        },
        { kind: 'videoinput', label: 'Webcam', deviceId: 'video' },
      ]
      api.enumerateDevices = async () => {
        report.enumerations++
        return window.plugs
      }
      async function tone(frequency = 440, amplitude = 1) {
        window.toneContext ??= new Native()
        const ctx = window.toneContext
        await ctx.resume()
        const oscillator = ctx.createOscillator()
        const sink = ctx.createMediaStreamDestination()
        oscillator.frequency.value = frequency
        window.toneGain = ctx.createGain()
        window.toneGain.gain.value = amplitude
        oscillator.connect(window.toneGain).connect(sink)
        oscillator.start()
        const [audio] = sink.stream.getAudioTracks()
        window.audioTracks.push(audio)
        window.lastAudio = audio
        return audio
      }
      api.getUserMedia = async (opts) => {
        report.mic.push(opts)
        if (window.denyMic) throw new DOMException('blocked', 'NotAllowedError')
        const audio = await tone(1000, 0.5)
        audio.getSettings = () => ({ deviceId: opts.audio.deviceId?.exact ?? 'desk' })
        return new MediaStream([audio])
      }
      api.getDisplayMedia = async (opts) => {
        report.picker.push(opts)
        const response = window.response
        if (response === 'cancel') throw new DOMException('cancelled', 'NotAllowedError')
        if (response === 'delay') await new Promise((resolve) => (window.grant = resolve))
        const canvas = document.createElement('canvas')
        const [video] = canvas.captureStream(0).getVideoTracks()
        video.getSettings = () => response === 'unknown' ? {} : { displaySurface: response === 'window' ? 'window' : 'browser' }
        window.lastVideo = video
        return new MediaStream(response === 'silent' ? [video] : [video, await tone()])
      }
    })
    await page.addScriptTag({ content: outputFiles[0].text })
    const side = page.locator('side-chain')
    const sensor = page.locator('sensor-studio')
    const openWater = () => page.evaluate(async () => {
      document.body.append(window.sensor)
      await window.sensor.reveal('senseFalls')
    })
    const sensorButton = name => sensor.getByRole('button', {name,exact:true})
    const closeSensor = () => sensor.evaluate(el => el.remove())
    const button = (name) => side.getByRole('button', { name, exact: true })
    const choose = mode => side.getByLabel('Choose source', {exact:true}).selectOption(mode)
    const apply = async (name, map = false) => {
      await page.evaluate(() => document.body.append(window.sensor))
      await sensor.getByRole('tab',{name:'Input response'}).click()
      await sensor.getByLabel('Response preset', {exact:true}).selectOption({label:name})
      if (map) await sensorButton('Map controls').click()
      await closeSensor()
    }
    const status = () =>
      page.evaluate(() => ({
        mode: window.source.mode ?? null,
        message: window.source.message,
        value: window.source.value,
        video: window.lastVideo?.readyState ?? null,
        audio: window.lastAudio?.readyState ?? null,
        live: window.contexts.filter((c) => c.state !== 'closed').length,
      }))
    const report = () => page.evaluate(() => window.report)
    const request = async (response) => {
      await page.evaluate((value) => {
        window.response = value
      }, response)
      await choose('Tab')
      await side.getByRole('button', {name:/Share tab audio$/}).press('Enter')
    }
    assert.deepEqual(await report(), { picker: [], mic: [], sinks: 0, sources: [], enumerations: 0 })
    const settings = () => page.evaluate(()=>JSON.stringify(window.panel.settings))
    const clean = await settings()
    await page.setViewportSize({ width: 900, height: 810 })
    await page.locator('#input').first().screenshot({ path: '.cache/input-source.png' })
    const source = side.getByLabel('Choose source', { exact: true })
    assert.equal(await source.inputValue(), 'Mic')
    assert.deepEqual(await source.locator('option').evaluateAll(options => options.map(o => o.value)), ['Mic', 'Tab', 'Mix'])
    assert.equal(await side.locator('input[type=file]').count(), 0)
    assert.equal(await button('Try example signal').count(), 0)
    await choose('Mix')
    assert.equal(await button('Test mic').count(), 0)
    await choose('Tab')
    assert.equal(await button('Test mic').count(), 0)
    for (const [name, href] of [['Spotify Web Player', 'https://open.spotify.com/'], ['YouTube', 'https://www.youtube.com/']]) {
      const player = side.getByRole('link', { name })
      assert.equal(await player.getAttribute('href'), href)
      assert.equal(await player.getAttribute('target'), '_blank')
      assert.ok((await player.getAttribute('rel')).includes('noopener'))
    }
    await page.locator('#input').first().screenshot({path:'.cache/input-tab.png'})
    await choose('Mic')
    assert.deepEqual(await report(), { picker: [], mic: [], sinks: 0, sources: [], enumerations: 0 })
    await button('Test mic').press('Enter')
    await page.waitForFunction(() => window.source.testing === 'Mic' && window.source.processed?.rms > 0.01)
    await page.locator('studio-window').screenshot({path:'.cache/input-test.png'})
    assert.equal(await settings(), clean)
    assert.equal((await status()).mode, null)
    assert.equal((await status()).value, 0)
    assert.equal((await report()).picker.length,0)
    assert.deepEqual((await report()).mic, [{
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    }])
    await side.getByRole('tab',{name:'Input chain'}).click()
    await page.waitForFunction(() => window.source.testing === 'Mic' && window.source.eqScope &&
      window.source.processed.rms > 0 && !window.source.mode)
    assert.equal(await settings(), clean)
    await button('Stop test').press('Escape')
    await page.waitForFunction(() => !window.source.test && !window.source.eqScope)
    assert.ok(await side.getByRole('tab', { name: 'Input chain' }).evaluate(tab => tab.matches(':focus')))
    await side.getByRole('tab',{name:'Source'}).click()
    assert.equal((await status()).live,0)
    assert.equal((await status()).audio, 'ended')
    assert.deepEqual(await page.evaluate(()=>window.changes),[])
    await checkInputWorkflow(page,side)
    assert.equal((await status()).live, 0)
    const micRun = await report()
    await apply('Quiet sound response', true)
    const sensitivity = await side.evaluate(({ settings: s }) => [
      s.chainGain,
      s.routes.flow,
      s.routes.spray,
      s.routeAmounts.flow[16],
    ])
    assert.deepEqual(sensitivity, [38, 16, 16, 0.68])
    assert.equal((await report()).picker.length, 0)
    await request('success')
    await page.waitForFunction(() => window.source.level > 0 && window.source.reduction > 1)
    let state = await status()
    assert.equal(state.mode, 'Tab')
    assert.equal(state.video, 'ended')
    assert.equal(state.audio, 'live')
    assert.equal(state.live, 1)
    const { picker, mic, sources } = await report()
    assert.equal(picker.length, 1)
    assert.equal(picker[0].video.displaySurface, 'browser')
    assert.equal(picker[0].audio.suppressLocalAudioPlayback, false)
    assert.deepEqual(mic, micRun.mic)
    assert.deepEqual(sources.slice(micRun.sources.length), [['audio']])
    // Feed a real Web Audio sine through MediaStream capture into the panel.
    const changeLevel = (amplitude) =>
      page.evaluate((v) => {
        window.toneGain.gain.value = v
      }, amplitude)
    await changeLevel(0)
    await page.waitForFunction(() => window.source.level < 0.018)
    await changeLevel(10 ** (-65 / 20))
    await page.waitForFunction(() => window.source.level > 0.14 && window.source.level < 0.85)
    const snapshot = await settings()
    assert.equal(await button('Test mic').count(), 0)
    await button('Reset peak hold').click()
    assert.equal(await settings(),snapshot)
    assert.equal((await status()).mode,'Tab')
    await apply('Loud playback')
    await page.waitForFunction(() => window.source.level < 0.06)
    await changeLevel(0.8)
    await page.waitForFunction(() => window.source.level > 0.11)
    assert.equal((await report()).picker.length, 1)
    await checkMusicResponse(page)
    await page.evaluate(() => window.lastAudio.dispatchEvent(new Event('ended')))
    state = await status()
    assert.deepEqual(state, {
      mode: null,
      message: 'Tab sharing ended.',
      value: 0,
      video: 'ended',
      audio: 'ended',
      live: 0,
    })
    for (const [code, notice] of [
      ['silent', /No tab audio/],
      ['cancel', /cancelled or blocked/],
      ['window', /Choose a browser tab/],
      ['unknown', /Choose a browser tab/],
    ]) {
      await request(code)
      await page.waitForFunction(() => !window.source.mode)
      state = await status()
      assert.match(state.message, notice)
      assert.equal(state.video, 'ended')
      assert.equal(state.audio, 'ended')
      assert.equal(state.live, 0)
    }
    await request('delay')
    await openWater()
    assert.ok(await sensorButton('Connect Water').isDisabled())
    assert.equal(await page.evaluate(() => window.source.pending),'Tab')
    await closeSensor()
    await button('Cancel request').click()
    await openWater()
    await sensorButton('Connect Water').click()
    await closeSensor()
    await page.evaluate(() => {
      window.lastVideo = null
      window.grant()
    })
    await page.waitForFunction(
      () => window.lastVideo?.readyState === 'ended' && window.lastAudio.readyState === 'ended',
    )
    state = await status()
    assert.equal(state.mode, 'Water')
    assert.equal(await side.locator('input-targets').count(), 0)
    await openWater()
    const matrix = sensor.locator('input-targets[matrix]')
    assert.equal(await matrix.count(), 1)
    await matrix.getByRole('button',{name:'Map Water mix',exact:true}).waitFor()
    assert.equal(await matrix.locator('select, input[type=search]').count(), 0)
    assert.equal(await matrix.locator('[data-edit="spray"]').count(), 1)
    await closeSensor()
    assert.equal(state.live, 0)
    assert.equal((await report()).mic.length, micRun.mic.length)
    await button('Disconnect input').click()
    await choose('Mic')
    await button('List inputs').click()
    const select = side.getByRole('combobox', { name: 'Mic or loopback input' })
    await select.selectOption('loop')
    assert.equal((await report()).mic.length, micRun.mic.length)
    assert.equal(await select.locator('option').count(), 3)
    assert.equal(await side.evaluate((el) => el.scrollWidth > el.clientWidth + 1), false)
    await button('Connect mic').press('Enter')
    await page.waitForFunction(() => window.source.mode === 'Mic' && window.source.level > 0)
    assert.equal(await button('Test mic').count(), 0)
    await page.evaluate(() => document.body.append(window.sensor))
    await sensor.getByRole('tab',{name:'Matrix',exact:true}).click()
    await sensorButton('Choose reading').click()
    await sensorButton('Input').click()
    await sensorButton('Map Mic level').waitFor()
    await closeSensor()
    assert.equal((await report()).mic.at(-1).audio.deviceId.exact, 'loop')
    assert.equal(await select.inputValue(), 'loop')
    await page.evaluate(() => {
      window.plugs = window.plugs.slice(2)
      navigator.mediaDevices.dispatchEvent(new Event('devicechange'))
    })
    await page.waitForFunction(() => window.source.inputs.length === 1)
    const previous = await settings()
    await request('cancel')
    await page.waitForFunction(()=> !window.source.pending)
    assert.equal((await status()).mode,'Mic')
    assert.equal((await status()).live,1)
    assert.match((await status()).message,/cancelled/)
    assert.equal(await settings(),previous)
    assert.equal(await button('Test mic').count(), 0)
    await request('success')
    await page.waitForFunction(() => window.source.mode === 'Tab' && window.source.level > 0)
    assert.equal((await status()).live,1)
    assert.equal(await settings(),previous)
    const afterAudio = await settings()
    await openWater()
    await sensor.getByText(/disconnects Tab input/).waitFor()
    assert.equal((await status()).audio,'live')
    assert.equal(await settings(),afterAudio)
    await sensor.getByRole('slider', { name:'Falling sheet' }).press('ArrowRight')
    const beforeContact = await settings()
    await sensor.getByRole('tab',{name:'Contacts'}).click()
    await sensor.getByLabel('Impact preset',{exact:true}).selectOption({label:'Droplet taps'})
    assert.equal(await sensorButton('Apply Impact preset').count(),0)
    assert.equal((await status()).mode,'Tab')
    assert.equal((await status()).audio,'live')
    assert.equal(JSON.parse(await settings()).chainAdsr,23)
    assert.deepEqual(JSON.parse(await settings()).routes,JSON.parse(beforeContact).routes)
    await sensorButton('Undo Impact preset').press('Enter')
    assert.equal(await settings(),beforeContact)
    await sensor.getByRole('tab',{name:'Signals'}).click()
    await sensorButton('Rain').click()
    await sensorButton('Trigger').press('Enter')
    await sensorButton('Map Rain trigger').waitFor()
    assert.equal((await status()).mode,'Tab')
    assert.equal((await status()).audio,'live')
    const edited = await settings()
    assert.notEqual(edited, afterAudio)
    await sensor.screenshot({path:'.cache/sensor-external.png'})
    assert.equal(await sensorButton('Replace Tab with Water').count(),0)
    await sensor.getByRole('tab',{name:'Water pickup'}).click()
    await sensorButton('Replace Tab with Water').press('Enter')
    await page.waitForFunction(() => window.source.mode === 'Water' && window.lastAudio.readyState === 'ended')
    assert.equal((await status()).live,0)
    assert.equal(await settings(), edited)
    assert.equal(await side.getByLabel('Choose source',{exact:true}).inputValue(), 'Tab')
    await sensorButton('Disconnect Water').click()
    await closeSensor()
    assert.equal(await settings(),edited)
    await checkDetector(page)
    await checkMusicLevels(page)
    await choose('Mic')
    await checkMicLevels(page, side)
    const final = await report()
    assert.equal(final.sinks, 0)
    assert.equal(final.mic.length, micRun.mic.length + 3)
    assert.equal(final.picker.length, 8)
    assert.equal(final.sources.length, micRun.sources.length + 4)
    for (const tracks of final.sources) assert.deepEqual(tracks, ['audio'])
    assert.equal((await status()).live, 0)
    assert.equal(await page.evaluate(() => window.audioTracks.every(track => track.readyState === 'ended')), true)
    assert.equal((await status()).value, 0)
    assert.deepEqual(errors, [])
    await page.evaluate(() => {
      clearInterval(window.timer)
      return window.toneContext.close()
    })
    console.log(
      'Mic, loopback and tab checks passed. Eight simulated screen pickers, zero speaker connections.',
    )
  } finally {
    await browser.close()
  }
}
