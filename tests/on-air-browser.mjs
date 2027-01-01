// Run with npm run play -- --test --on-air. A second peer in the page stands
// in for Twitch: it takes the same call, then decodes what the app sends.
import { strict as assert } from 'node:assert'
import { mkdir } from 'node:fs/promises'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'
import { litStyles } from '../build/styles.mjs'

const fixture = await build({
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import './packages/waterfall-core/src/ui/on-air'
      import './packages/waterfall-core/src/ui/volume-panel'
      import { html, render } from 'lit'
      import { holdAction } from './packages/waterfall-core/src/ui/hold-action'
      import { FallsAudio } from './packages/waterfall-core/src/sim/sound'
      import { audioDefaults } from './packages/waterfall-core/src/sim/audio-design'
      import './packages/waterfall-core/src/ui/on-air-badge'
      import './packages/waterfall-core/src/ui/on-air-light'
      import { Broadcast } from './packages/waterfall-core/src/ui/broadcast'
      import { twitchIngest } from './packages/waterfall-core/src/ui/whip'
      import { streamTitles } from './packages/waterfall-core/src/ui/titles/stream-titles'
      import { TourTitles } from './packages/waterfall-core/src/ui/titles/tour-titles'
      import './packages/waterfall-core/src/ui/title-overlay'
      const scene = Object.assign(document.createElement('canvas'), { width: 1600, height: 900 })
      const paint = scene.getContext('2d')
      // The mix plays on the left only, so mono or swapped sound is obvious.
      let output
      let audio = {
        enabled: false, get output() { return output },
        capture() {
          const bus = this.ctx.createMediaStreamDestination()
          output.connect(bus)
          return { track: bus.stream.getAudioTracks()[0], detach: () => output.disconnect(bus) }
        },
        play() {
          this.ctx ??= new AudioContext()
          const tone = new OscillatorNode(this.ctx, { frequency: 440 }), side = new StereoPannerNode(this.ctx, { pan: -1 })
          tone.connect(side); tone.start(); output = side; this.enabled = true
        },
      }
      const broadcast = new Broadcast(() => audio)
      window.fake = { broadcast, audio, running: true, color: '#00c000', calls: [], refuse: 0 }
      fake.falls = async key => {
        const mix = audio = fake.audio = new FallsAudio()
        await mix.resume()
        app.audible = true
        const ctx = mix.studio.ctx
        const destination = ctx.createMediaStreamDestination.bind(ctx)
        ctx.createMediaStreamDestination = () => {
          const bus = destination()
          fake.disconnect = () => mix.studio.levels.stream.disconnect(bus)
          return bus
        }
        const design = { ...audioDefaults, audioField: 0, audioResponse: 0 }
        const update = () => {
          mix.update(12, 0, false, design, performance.now() / 1000)
          mix.meterLevels('Master')
        }
        update()
        fake.playing = setInterval(update, 40)
        const panel = Object.assign(document.createElement('volume-panel'), { broadcast, value: 55, jog: mix.jog })
        panel.style.cssText = '--radius:14px;--aqua:#a4f06b'
        panel.addEventListener('tape-delay', e => { fake.delayed = e.detail })
        panel.addEventListener('tune', e => { panel.value = design.audioLevel = e.detail.audioLevel })
        const tools = document.createElement('div')
        const open = pointer => panel.open(tools.querySelector('button'), pointer)
        render(html\`<button \${holdAction(open)} @click=\${() => broadcast.toggleSpeakers()}>Speaker</button>\`, tools)
        document.body.prepend(tools, panel)
        await panel.updateComplete
        void broadcast.start(key)
      }
      const draw = () => {
        if (fake.running) {
          paint.fillStyle = fake.color; paint.fillRect(0, 0, 1600, 900)
          paint.fillStyle = '#fff'; paint.fillRect(performance.now() / 4 % 1600, 0, 40, 60)
          broadcast.drawScene(scene)
        }
      }
      const frame = () => { if (!document.hidden) draw(); requestAnimationFrame(frame) }
      // A hidden page gets no frames until it is seen again.
      const next = window.requestAnimationFrame.bind(window), parked = []
      window.requestAnimationFrame = step => document.hidden ? parked.push(step) : next(step)
      fake.hide = on => {
        if (on) Object.defineProperty(document, 'hidden', { configurable: true, value: true })
        else {
          delete document.hidden
          for (const step of parked.splice(0)) next(step)
        }
        document.dispatchEvent(new Event('visibilitychange'))
      }
      frame()
      broadcast.drawHidden = () => { if (document.hidden) draw() }
      const app = document.createElement('on-air'), badge = document.createElement('on-air-badge')
      const light = document.createElement('on-air-light')
      app.broadcast = badge.broadcast = light.broadcast = broadcast
      document.body.append(app, badge, light)
      const playing = { ready: true, start: undefined, intro: undefined, moving: false, calm: false }
      const titles = new TourTitles({ addController() {} }, () => playing, () => fake.titleTime ?? performance.now())
      streamTitles(titles, broadcast)
      document.body.append(Object.assign(document.createElement('title-overlay'), { titles, bare: true }))
      // A tour starts and shows its title for some seconds, or it ends.
      fake.tour = hold => {
        Object.assign(playing, hold ? { start: {}, intro: { text: 'Golden Hour', style: 'rotation', size: 'Medium', hold } } : { start: undefined, intro: undefined })
        titles.hostUpdated()
      }
      // Where the yellow slab of a title is, in a frame of 1280 by 720.
      fake.slab = (source, x = 0, y = 0, w = 1280, h = 720) => {
        const probe = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 }).getContext('2d')
        if (source.videoWidth || source.width) probe.drawImage(source, x, y, w, h)
        const { data } = probe.getImageData(0, 0, 1280, 720), box = { left: 1280, top: 720, right: 0, bottom: 0, count: 0 }
        for (let i = 0; i < data.length; i += 4) if (data[i] > 215 && data[i + 1] > 200 && data[i + 2] < 90 && data[i + 3] > 200) {
          const at = i / 4 % 1280, down = Math.floor(i / 5120)
          box.left = Math.min(box.left, at); box.right = Math.max(box.right, at)
          box.top = Math.min(box.top, down); box.bottom = Math.max(box.bottom, down)
          box.count++
        }
        return box
      }
      fake.overlay = () => document.querySelector('title-overlay').shadowRoot.querySelector('canvas')

      const real = window.fetch
      window.fetch = async (address, init) => {
        if (address !== twitchIngest && address !== 'http://localhost:8889/live/whip') return real(address, init)
        fake.calls.push(init.headers.Authorization)
        fake.called = address
        if (fake.refuse) return new Response('invalid stream key', { status: fake.refuse })
        // Each new WHIP call supersedes the previous test receiver. Leave
        // sender cleanup to the app so that leaked senders still fail the test.
        fake.receiver?.close()
        if (fake.video) fake.video.srcObject = null
        const peer = new RTCPeerConnection()
        fake.receiver = peer
        const video = Object.assign(document.createElement('video'), { muted: true, autoplay: true })
        const stream = new MediaStream()
        video.srcObject = stream
        peer.ontrack = ({ track }) => stream.addTrack(track)
        fake.video = video
        fake.stream = stream
        await peer.setRemoteDescription({ type: 'offer', sdp: init.body })
        // Able to play stereo, but the app has to ask for it itself.
        const answer = await peer.createAnswer()
        await peer.setLocalDescription({ type: 'answer', sdp: answer.sdp.replace('minptime=10', 'minptime=10;stereo=1') })
        await new Promise(done => {
          const check = () => peer.iceGatheringState === 'complete' && done()
          peer.onicegatheringstatechange = check; check(); setTimeout(done, 1500)
        })
        fake.offer = init.body
        let reply = peer.localDescription.sdp.replace(';stereo=1', '')
        // Take the call and turn the video down, which still counts as connected.
        if (fake.deaf) reply = reply.replace(/(m=video[^]*?)a=recvonly/, '$1a=inactive')
        return new Response(reply, { status: 201 })
      }
      fake.pixel = () => {
        const probe = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d')
        const { videoWidth: w, videoHeight: h } = fake.video
        probe.drawImage(fake.video, w * .5, h * .7, 1, 1, 0, 0, 1, 1)
        return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3)
      }
      fake.received = async () => {
        const all = {}
        for (const item of (await fake.receiver.getStats()).values()) if (item.type === 'inbound-rtp') all[item.kind] = item
        return { frames: all.video?.framesDecoded ?? 0, keys: all.video?.keyFramesDecoded ?? 0, packets: all.audio?.packetsReceived ?? 0 }
      }
      fake.receiverMeter = () => {
        const ctx = new AudioContext(), split = ctx.createChannelSplitter(2)
        ctx.createMediaStreamSource(new MediaStream(fake.stream.getAudioTracks())).connect(split)
        const meters = [0, 1].map(channel => { const a = ctx.createAnalyser(); split.connect(a, channel); return a })
        const data = new Float32Array(2048)
        const read = () => meters.map(meter => { meter.getFloatTimeDomainData(data); return Math.max(...data.map(Math.abs)) })
        return { read, close: () => ctx.close() }
      }
      fake.levels = async () => {
        const meter = fake.receiverMeter()
        try {
          await new Promise(done => setTimeout(done, 900))
          return meter.read()
        } finally { await meter.close() }
      }`,
  },
  bundle: true, write: false, target: 'es2022', loader: { '.webp': 'dataurl', '.bin': 'empty' },
})
await mkdir('.cache', { recursive: true })
const browser = await launchChrome({
  channel: 'chrome', headless: true,
  args: ['--auto-accept-this-tab-capture', '--autoplay-policy=no-user-gesture-required'],
})
const errors = []
const origin = 'https://cascade.test/'
async function open(before) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } })
  if (before) await page.addInitScript(before)
  page.setDefaultTimeout(20000)
  page.on('pageerror', error => errors.push(error.message))
  // Only the fixture and its waterfall sample may load. A broken fake
  // ingest handler must never send a test offer outside this page.
  await page.route('**/*', route => route.abort())
  await page.route(origin, route => route.fulfill({
    contentType: 'text/html; charset=utf-8',
    body: '<!doctype html><body style="margin:0;background:#0000c0;--aqua:#62eed8;--tint:186 37%"><script>' + fixture.outputFiles[0].text.replaceAll('</script', '<\\/script') + '</script>',
  }))
  await page.route(origin + 'audio/water.wav', route => route.fulfill({ path: 'packages/waterfall-core/public/audio/water.wav', contentType: 'audio/wav' }))
  await page.goto(origin)
  return page
}

// A stream that has worked is never given up. This is a long night in a few
// seconds: the waits between calls are recorded and skipped, and whatever a
// call leaves behind would add up.
async function allNight() {
  const page = await open(() => {
    const left = { peers: new Set(), listeners: 0, timers: 0, waits: [] }
    window.left = left
    const Peer = window.RTCPeerConnection
    window.RTCPeerConnection = class extends Peer {
      constructor(...given) {
        super(...given)
        left.peers.add(this)
      }
      close() {
        left.peers.delete(this)
        super.close()
      }
    }
    const { addEventListener: add, removeEventListener: remove } = EventTarget.prototype
    const heard = new WeakMap()
    AbortSignal.prototype.addEventListener = function (type, listener, ...rest) {
      const mine = heard.get(this) ?? new Set()
      heard.set(this, mine)
      if (!mine.has(listener)) left.listeners++
      mine.add(listener)
      return add.call(this, type, listener, ...rest)
    }
    AbortSignal.prototype.removeEventListener = function (type, listener, ...rest) {
      if (heard.get(this)?.delete(listener)) left.listeners--
      return remove.call(this, type, listener, ...rest)
    }
    // Every timer of the stream is a worker made from one line of code.
    const real = URL.createObjectURL
    let last
    URL.createObjectURL = blob => {
      last = blob.text().then(code => Number(/, (\d+(?:\.\d+)?)\)$/.exec(code)?.[1]))
      return real.call(URL, blob)
    }
    const Real = window.Worker
    window.Worker = class extends Real {
      constructor(address) {
        super(address)
        left.timers++
        const ms = last
        setTimeout(async () => {
          const wait = await ms
          if (wait < 1000) return
          left.waits.push(wait / 1000)
          this.onmessage?.(new MessageEvent('message'))
        }, 5)
      }
      terminate() {
        if (!this.ended) left.timers--
        this.ended = true
        super.terminate()
      }
    }
  })
  const app = page.locator('on-air'), status = () => app.getByRole('status').textContent()
  await app.locator('input[name=key]').fill('live_good')
  await app.getByRole('button', { name: 'Stream', exact: true }).click()
  await page.waitForFunction(() => fake.broadcast.onAir)
  const since = await page.evaluate(() => fake.broadcast.since)
  const settled = () => page.evaluate(() => ({ listeners: left.listeners, timers: left.timers }))
  const calling = () => page.evaluate(() => [...left.peers].filter(peer => peer !== fake.receiver).length)
  const tries = async (count, refuse) => {
    await page.evaluate(refuse => { fake.refuse = refuse; fake.calls.length = left.waits.length = 0 }, refuse)
    await page.evaluate(() => { if (fake.broadcast.state === 'live') fake.receiver.close() })
    // Each offer still gathers real ICE candidates. On a busy machine
    // that can take a second per call even with the retry waits skipped.
    // Check for progress and leftover peers throughout both long outages.
    for (let i = 0; i < count; i += 10) {
      const target = Math.min(count, i + 10)
      await page.waitForFunction(n => fake.calls.length >= n, target, { polling: 50, timeout: 45000 })
      assert.ok(await calling() <= 1, 'multiple senders after ' + target + ' calls')
    }
  }
  // Twitch answers with an error a hundred times, then refuses the key.
  await tries(100, 500)
  assert.equal(await page.evaluate(() => fake.broadcast.state), 'retrying')
  assert.match(await status(), /error 500.*Trying again every 30 seconds until you stop/)
  assert.deepEqual(await page.evaluate(() => left.waits.slice(0, 8)), [1, 2, 4, 8, 16, 30, 30, 30])
  const some = await settled()
  await tries(100, 403)
  assert.match(await status(), /Twitch refused the stream key.*If you have changed the key, stop and paste the new one/)
  assert.deepEqual(await page.evaluate(() => [fake.broadcast.failed, fake.broadcast.remembers]), [false, true])
  assert.ok(await page.evaluate(() => left.waits.every(wait => wait === 30)))
  const later = await settled()
  assert.ok(later.listeners <= some.listeners + 4 && later.timers <= some.timers + 1, JSON.stringify([some, later]))
  // Only the call being made is open.
  assert.ok(await calling() <= 1)

  // It comes back by itself, and the clock still counts from the start.
  await page.evaluate(() => { fake.refuse = 0 })
  await page.waitForFunction(() => fake.broadcast.onAir)
  assert.equal(await page.evaluate(() => fake.broadcast.since), since)
  assert.match(await status(), /Sending to Twitch/)

  // Calls that connect without video go on too, with advice and no rush.
  await page.evaluate(() => { fake.deaf = true; fake.broadcast.health.stuck = undefined })
  await page.evaluate(() => {
    const look = fake.broadcast.health.constructor.prototype
    // Ten seconds of patience for each call would take the test all night.
    const real = look.look
    look.look = function (now) { real.call(this, now); if (fake.deaf && !this.worked) this.stuck = 'sending' }
  })
  await tries(6, 0)
  assert.equal(await page.evaluate(() => fake.broadcast.active), true)
  assert.match(await page.waitForFunction(() => fake.broadcast.state === 'retrying' && fake.broadcast.message).then(it => it.jsonValue()),
    /the video is not getting through.*upload may be too slow/)
  assert.ok(await calling() <= 1)

  // Stop is still the end of it, also between two calls.
  await app.getByRole('button', { name: 'Stop stream' }).click()
  const calls = await page.evaluate(() => fake.calls.length)
  await page.waitForTimeout(1200)
  assert.deepEqual(await page.evaluate(() => [fake.broadcast.state, fake.broadcast.failed, left.timers]), ['idle', false, 0])
  assert.ok(await page.evaluate(() => fake.calls.length) <= calls + 1)
  // Close the simulated receiving end separately. No sender may remain.
  assert.equal(await page.evaluate(() => { fake.receiver.close(); return left.peers.size }), 0)
  console.log('ON AIR · two hundred failed calls leave nothing behind, and the stream comes back')
  await page.close()
}

// Connected is not the same as on the air. A first start without video never
// turns the light red, and after a second try it ends with a reason that stays.
async function withoutVideo() {
  const page = await open()
  const app = page.locator('on-air'), light = page.locator('on-air-light i')
  await page.evaluate(() => {
    fake.deaf = true
    fake.lit = 0
    fake.failures = []
    fake.broadcast.setSize('1080p30')
    fake.broadcast.addEventListener('change', () => { if (fake.broadcast.onAir) fake.lit++ })
    fake.broadcast.addEventListener('failed', e => fake.failures.push(e.detail))
  })
  await app.locator('input[name=key]').fill('live_good')
  await app.getByRole('button', { name: 'Stream', exact: true }).click()
  await page.waitForFunction(() => fake.broadcast.state === 'live')
  assert.match(await app.getByRole('status').textContent(), /Waiting for the video/)
  assert.equal(await light.getAttribute('data-state'), 'wait')
  await page.waitForFunction(() => fake.broadcast.state === 'idle', null, { timeout: 40000 })
  assert.match(await app.getByRole('status').textContent(), /Connected to Twitch, but the video is not getting through\. Try 720p at 30 fps/)
  assert.equal(await light.getAttribute('data-state'), 'failed')
  assert.deepEqual(await page.evaluate(() => [fake.lit, fake.calls.length, fake.failures.length, fake.broadcast.remembers]), [0, 2, 1, true])
  await page.screenshot({ path: '.cache/on-air-failed.png' })
  await page.locator('on-air-light button').click()
  assert.equal(await light.count(), 0)
  console.log('ON AIR · connected without video is reported and stopped')

  // Lost graphics end the stream instead of leaving its last picture up.
  await page.evaluate(() => { fake.deaf = false })
  await app.getByRole('button', { name: 'Stream', exact: true }).click()
  await page.waitForFunction(() => fake.broadcast.onAir)
  await page.evaluate(() => fake.broadcast.sceneLost())
  assert.match(await app.getByRole('status').textContent(), /graphics stopped working/)
  assert.equal(await light.getAttribute('data-state'), 'failed')

  // A window or a screen never goes out.
  await page.evaluate(() => {
    const ask = navigator.mediaDevices.getDisplayMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getDisplayMedia = async options => {
      const stream = await ask(options), [track] = stream.getVideoTracks()
      track.getSettings = () => ({ displaySurface: 'window' })
      fake.wrong = track
      return stream
    }
    fake.calls.length = 0
  })
  await app.getByRole('radio', { name: /With the UI/ }).check()
  await app.getByRole('button', { name: 'Stream', exact: true }).click()
  await page.waitForFunction(() => /Choose this tab/.test(fake.broadcast.message))
  assert.deepEqual(await page.evaluate(() => [fake.calls.length, fake.wrong.readyState, fake.broadcast.state]), [0, 'ended', 'idle'])

  // H hides the window without taking it out of the page. That is as good as closed.
  const preview = (on) => page.waitForFunction((on) => fake.broadcast.previewing === on, on)
  await preview(true)
  await page.evaluate(() => { document.querySelector('on-air').style.display = 'none' })
  await preview(false)
  await page.evaluate(() => { fake.failures.length = 0; fake.refuse = 403; fake.broadcast.setView('scene'); void fake.broadcast.start('live_good') })
  await page.waitForFunction(() => fake.broadcast.failed)
  assert.equal(await page.evaluate(() => fake.failures.length), 1)
  await page.evaluate(() => { document.querySelector('on-air').style.display = '' })
  await preview(true)

  // A start that fails after the window was closed still leaves its mark.
  await page.evaluate(() => { fake.refuse = 403; fake.broadcast.setView('scene'); document.querySelector('on-air').remove(); void fake.broadcast.start('live_good') })
  await page.waitForFunction(() => fake.broadcast.failed)
  assert.equal(await light.getAttribute('data-state'), 'failed')
  console.log('ON AIR · lost graphics, a shared window and an unseen failure passed')
  await page.close()
}

// Exercise the actual waterfall mix, including its master output. Packets
// alone are not proof that the receiver hears anything.
async function waterfallSound() {
  const page = await open()
  try {
    await page.waitForFunction(() => !fake.broadcast.picture.blank)
    // Keep the test key out of the inline page source. The main stream
    // check verifies that no key survives in the DOM or browser storage.
    await page.evaluate(() => fake.falls('live_good'))
    await page.waitForFunction(() => fake.broadcast.onAir)
    const offer = await page.evaluate(() => fake.offer)
    assert.match(offer, /a=rtpmap:\d+ opus\/48000\/2/i)
    assert.ok(offer.indexOf('m=audio') < offer.indexOf('m=video'))
    // Keep one decoder attached across track replacement. The receiver's
    // jitter buffer can still be playing the old level after a fader moves.
    const listen = async (speakers, stream) => page.evaluate(async ([hearLocal, hearRemote]) => {
      fake.listener ??= fake.receiverMeter()
      const until = performance.now() + 10000
      let local, remote, matches = 0
      do {
        await new Promise(done => setTimeout(done, 100))
        remote = Math.max(...fake.listener.read())
        local = Math.max(...fake.audio.meterLevels('Master'))
        const localOK = hearLocal ? local > .003 : local < .001
        const remoteOK = hearRemote ? remote > .003 : remote < .002
        matches = localOK && remoteOK ? matches + 1 : 0
        if (matches === 3) return { remote, local }
      } while (performance.now() < until)
      throw Error('Audio did not settle ' + JSON.stringify({ hearLocal, hearRemote, local, remote, matches }))
    }, [speakers, stream])
    const start = await listen(true, true)
    // Disconnect only the capture destination. The live track can go silent
    // while the speakers keep playing and Chrome retains its last loud sample.
    await page.evaluate(() => {
      fake.original = fake.broadcast.uplink.audio.track
      fake.disconnect()
    })
    await page.waitForFunction(() => fake.broadcast.audioLevel === 0 && fake.broadcast.uplink?.audio.track === fake.original)
    const broken = await listen(true, false)
    assert.equal(await page.evaluate(() => fake.original.readyState), 'live')
    await page.waitForFunction(() => fake.broadcast.uplink?.audio.track !== fake.original && fake.broadcast.onAir)
    const restored = await listen(true, true)
    assert.equal(await page.evaluate(() => fake.original.readyState), 'ended')
    assert.equal(await page.evaluate(() => fake.calls.length), 1)
    const button = page.getByRole('button', { name: 'Speaker', exact: true })
    const panel = page.getByRole('dialog', { name: 'Volume', exact: true })
    await button.hover()
    await page.mouse.down()
    await panel.waitFor()
    await page.mouse.up()
    const link = panel.getByLabel('Link stream volume')
    assert.ok(await link.isChecked())
    const stream = panel.getByRole('slider', { name: 'Stream volume' })
    assert.ok(await stream.isVisible(), 'both faders stay visible while linked')
    assert.equal(await stream.inputValue(), '55')
    await panel.screenshot({ path: '.cache/on-air-linked.png' })
    await stream.press('ArrowDown')
    assert.ok(!await link.isChecked(), 'touching the outgoing level splits the faders')
    assert.equal(await stream.inputValue(), '54')
    assert.equal(await panel.getByRole('slider', { name: 'Speaker volume' }).inputValue(), '55')
    await link.check()
    assert.equal(await stream.inputValue(), '55', 'relinking matches the speaker level')
    await link.uncheck()
    assert.equal(await stream.inputValue(), '55')
    await stream.fill('77')
    assert.equal(await panel.getByRole('slider', { name: 'Speaker volume' }).inputValue(), '55')
    const wheel = panel.getByRole('slider', { name: 'Tape position' })
    const roller = await wheel.boundingBox()
    assert.ok(roller.width > 2 * roller.height, 'horizontal jog wheel')
    const tape = panel.locator('tape-jog')
    await tape.locator('.roller[aria-disabled=false]').waitFor()
    await page.mouse.move(roller.x + roller.width * .8, roller.y + roller.height / 2)
    await page.mouse.down()
    await page.mouse.move(roller.x + roller.width * .25, roller.y + roller.height / 2, { steps: 9 })
    await page.mouse.up()
    await page.waitForFunction(el => el.position.behind > .5 && el.position.speed === 1, await tape.elementHandle())
    assert.equal(await stream.inputValue(), '77', 'the stream stays put while the speaker rewinds')
    await listen(true, true)
    await panel.screenshot({ path: '.cache/on-air-levels.png' })
    // The Master meter is upstream of the tape. Probe the actual local
    // output too. Braking it must leave both Master and the WebRTC peer on.
    await page.evaluate(() => {
      const node = fake.audio.jog.node
      const probe = source => {
        const ear = node.context.createAnalyser()
        const samples = new Float32Array(ear.fftSize)
        source.connect(ear)
        return {
          read() {
            ear.getFloatTimeDomainData(samples)
            return Math.max(Math.max(...samples), -Math.min(...samples))
          },
          close() { source.disconnect(ear) },
        }
      }
      const capture = fake.audio.capture()
      const input = node.context.createMediaStreamSource(new MediaStream([capture.track]))
      const speaker = probe(node), recorder = probe(input)
      fake.hear = speaker.read
      fake.recording = recorder.read
      fake.unplug = () => {
        speaker.close()
        recorder.close()
        capture.detach()
        capture.track.stop()
      }
    })
    await page.waitForFunction(() => fake.hear() > .003)
    await page.mouse.move(roller.x + roller.width * .55, roller.y + roller.height / 2)
    await page.mouse.down()
    try {
      await page.waitForFunction(el => Math.abs(el.position.speed) < .0001 && fake.hear() < .001, await tape.elementHandle())
      const levels = await listen(true, true)
      const [head, recording] = await page.evaluate(() => [fake.hear(), fake.recording()])
      assert.ok(head < .001, 'the stopped tape stays silent in the speakers')
      assert.ok(recording > .003, 'the recording track still carries live sound')
      console.log('Tape held', { head, recording, master: levels.local, receiver: levels.remote })
    } finally {
      await page.mouse.up()
    }
    await page.waitForFunction(() => fake.hear() > .003)
    await page.evaluate(() => fake.unplug())
    assert.equal(await page.evaluate(() => fake.delayed), true)
    await wheel.press('Escape')
    assert.equal(await panel.isVisible(), false)
    await button.press('ArrowDown')
    await panel.waitFor()
    await page.waitForFunction(el => el.position.behind > .5, await tape.elementHandle())
    await wheel.press('End')
    await tape.locator('.roller[aria-valuetext="LIVE"]').waitFor()
    assert.equal(await page.evaluate(() => fake.delayed), false)
    await wheel.press('ArrowLeft')
    await page.waitForFunction(el => el.position.behind > .5, await tape.elementHandle())
    await panel.getByRole('button', { name: 'Return to live sound' }).click()
    await tape.locator('.roller[aria-valuetext="LIVE"]').waitFor()
    const master = panel.getByRole('slider', { name: 'Speaker volume' })
    await panel.getByRole('button', { name: 'Edit value · Stream volume' }).click()
    const exact = panel.getByLabel('Exact value · Stream volume')
    await exact.fill('93')
    await exact.press('Escape')
    assert.ok(await panel.isVisible())
    assert.equal(await stream.inputValue(), '77')
    await panel.getByRole('button', { name: 'Edit value · Stream volume' }).click()
    await exact.fill('61')
    await exact.press('Enter')
    assert.equal(await stream.inputValue(), '61')
    assert.equal(await master.inputValue(), '55')
    // Hold the button again with the two faders still open. Sliding
    // over the panel can only turn down the local speakers.
    const boxButton = await button.boundingBox()
    await button.hover()
    await page.mouse.down()
    await page.locator('button[data-holding]').waitFor({ state: 'detached' })
    await page.mouse.move(boxButton.x + boxButton.width / 2, boxButton.y + boxButton.height / 2 + 30)
    await page.mouse.up()
    const lowered = Number(await master.inputValue())
    assert.ok(lowered > 0 && lowered < 55, String(lowered))
    assert.equal(await stream.inputValue(), '61')
    await listen(true, true)
    await master.press('Home')
    const localOff = await listen(false, true)
    await master.press('End')
    await stream.press('Home')
    assert.equal(await page.evaluate(() => fake.broadcast.streamLevel), 0)
    const remoteOff = await listen(true, false)
    await stream.press('End')
    await stream.press('Escape')
    await button.click()
    const muted = await listen(false, true)
    await button.click()
    // A resize closes the volume panel. Let Chrome deliver the event
    // before asking the speaker button to open it in the new viewport.
    await page.evaluate(() => {
      addEventListener('resize', () => { fake.resized = true }, { once: true })
    })
    await page.setViewportSize({ width: 360, height: 640 })
    await page.waitForFunction(() => fake.resized && innerWidth === 360 && innerHeight === 640)
    await button.press('ArrowDown')
    await panel.waitFor()
    const box = await panel.boundingBox()
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= 360 && box.y + box.height <= 640)
    await stream.fill('64')
    await panel.screenshot({ path: '.cache/on-air-levels-mobile.png' })
    const mute = panel.getByLabel('Mute stream')
    await mute.check()
    await link.check()
    assert.ok(await mute.isChecked())
    const sendOff = await listen(true, false)
    await mute.uncheck()
    await page.waitForFunction(() => fake.broadcast.uplink.audio.track === fake.broadcast.tap.track)
    await panel.getByRole('slider', { name: 'Master volume' }).press('Home')
    const linked = await listen(false, false)
    assert.equal(await page.evaluate(() => fake.calls.length), 1)
    await page.evaluate(() => fake.broadcast.stop())
    await stream.waitFor({ state: 'detached' })
    assert.ok(await panel.getByRole('slider', { name: 'Master volume' }).isVisible())
    assert.ok(await wheel.isVisible(), 'ending the broadcast leaves the scrubber in place')
    console.log('ON AIR · decoded waterfall levels', { start, broken, restored, localOff, remoteOff, muted, sendOff, linked })
  } finally {
    await page.evaluate(() => { clearInterval(fake.playing); fake.broadcast.stop(); fake.audio.close?.(); return fake.listener?.close() }).catch(() => {})
    await page.close()
  }
}

async function liveStream() {
  const page = await open()
  const app = page.locator('on-air'), badge = page.locator('on-air-badge')
  const stream = app.getByRole('button', { name: 'Stream', exact: true })
  const state = name => page.waitForFunction(name => fake.broadcast.state === name, name)
  const color = (test, label) => page.waitForFunction(new Function('return (' + test + ')(...fake.pixel())')).catch(() => { throw Error(label) })
  const green = '(r, g, b) => g > 120 && r < 90 && b < 90'

  // Nothing leaves before Stream is pressed, and an empty box says so.
  await stream.click()
  assert.match(await app.getByRole('status').textContent(), /Paste your Twitch stream key/)
  assert.equal(await page.evaluate(() => fake.calls.length), 0)

  // A refused key ends at once with a reason and no retries.
  await page.evaluate(() => { fake.refuse = 403 })
  await app.locator('input[name=key]').fill('live_bad')
  await stream.click()
  await state('idle')
  assert.match(await app.getByRole('status').textContent(), /refused this stream key/)
  assert.equal(await page.evaluate(() => fake.calls.length), 1)
  assert.equal(await page.evaluate(() => fake.broadcast.remembers), false)

  // Trouble on Twitch's side is not the key's fault, so the key is kept.
  await page.evaluate(() => { fake.refuse = 500 })
  await app.locator('input[name=key]').fill('live_good')
  await stream.click()
  await page.waitForFunction(() => /error 500/.test(fake.broadcast.message))
  assert.equal(await page.evaluate(() => fake.broadcast.remembers), true)

  // Another server gets the stream without the Twitch key, now or after.
  await app.getByLabel('Send to').selectOption('other')
  assert.equal(await page.evaluate(() => fake.broadcast.remembers), false)
  await app.getByLabel('WHIP address').fill('http://example.com/whip')
  await stream.click()
  assert.match(await app.getByRole('status').textContent(), /starts with https/)
  await app.getByLabel('WHIP address').fill('http://localhost:8889/live/whip')
  await page.evaluate(() => { fake.calls.length = 0; fake.refuse = 0 })
  await stream.click()
  await state('live')
  assert.deepEqual(await page.evaluate(() => [fake.calls, fake.called]), [[undefined], 'http://localhost:8889/live/whip'])
  await app.getByRole('button', { name: 'Stop stream' }).click()
  // A mistake in the address does not cost the key pasted with it.
  await app.getByLabel('WHIP address').fill('rtmp://my-server/live')
  await app.locator('input[name=key]').fill('server-key')
  await stream.click()
  assert.match(await app.getByRole('status').textContent(), /starts with https/)
  assert.equal(await app.locator('input[name=key]').inputValue(), 'server-key')
  await app.getByLabel('WHIP address').fill('http://localhost:8889/live/whip')
  await page.evaluate(() => { fake.calls.length = 0 })
  await stream.click()
  await state('live')
  assert.deepEqual(await page.evaluate(() => fake.calls), ['Bearer server-key'])
  await app.getByRole('button', { name: 'Stop stream' }).click()
  await app.getByLabel('Send to').selectOption('')
  await app.locator('input[name=key]').fill('live_good')
  console.log('ON AIR · another server passed')

  // The scene arrives in its own colors, 16:9, H.264, with silence for sound.
  await page.evaluate(() => {
    fake.refuse = 0
    fake.calls.length = 0
    // The status clears when a new call connects. Keep the first interruptions
    // so a later assertion can identify the failing phase without logging keys.
    const air = fake.broadcast, start = performance.now()
    let previous = air.state
    fake.gaps = []
    air.addEventListener('change', () => {
      if (previous !== air.state && air.state === 'retrying' && fake.gaps.length < 4) {
        fake.gaps.push({
          ms: Math.round(performance.now() - start), view: air.view, hidden: document.hidden,
          cause: air.health.stuck ?? (air.picture.broken ? 'writer' : air.video?.readyState === 'ended' ? 'ended track' : 'connection'),
        })
      }
      previous = air.state
    })
  })
  const uninterrupted = async phase => {
    const { calls, gaps } = await page.evaluate(() => ({ calls: fake.calls.length, gaps: fake.gaps }))
    assert.ok(calls === 1 && !gaps.length, `${phase} had ${calls} calls and interruptions ${JSON.stringify(gaps)}`)
  }
  await stream.click()
  await state('live')
  assert.deepEqual(await page.evaluate(() => fake.calls), ['Bearer live_good'])
  await page.waitForFunction(() => fake.broadcast.onAir)
  assert.equal(await page.locator('on-air-light i').getAttribute('data-state'), 'on')
  await color(green, 'the scene did not arrive')
  assert.deepEqual(await page.evaluate(() => [fake.video.videoWidth, fake.video.videoHeight]), [1280, 720])
  assert.ok(await page.evaluate(() => /H264/.test(fake.offer) && !/VP8|VP9|AV1/.test(fake.offer)))
  assert.equal(await page.evaluate(() => /live_good/.test(document.documentElement.outerHTML + JSON.stringify({ ...localStorage, ...sessionStorage }))), false)
  assert.equal(await app.locator('input[name=key]').count(), 0)
  await page.waitForFunction(() => fake.received().then(now => now.packets > 20))
  assert.ok(Math.max(...await page.evaluate(() => fake.levels())) < .01)
  await page.screenshot({ path: '.cache/on-air-live.png' })
  console.log('ON AIR · scene, H.264, size, key handling and silence passed')

  // Sound can start later, in stereo, and stop again.
  await page.evaluate(() => fake.audio.play())
  await page.waitForTimeout(1500)
  const [left, right] = await page.evaluate(() => fake.levels())
  assert.ok(left > .1 && right < left / 8, `stereo ${left} ${right}`)
  // The GPU is restarting in a hidden page. The last frame and stereo mix
  // must keep arriving on this peer, with no replacement call.
  const held = await page.evaluate(async () => {
    fake.hide(true)
    fake.broadcast.sceneRecovering(true)
    fake.color = '#c00000'
    return { ...await fake.received(), since: fake.broadcast.since }
  })
  assert.match(await app.getByRole('status').textContent(), /Restoring graphics/)
  assert.equal(await page.locator('on-air-light i').getAttribute('data-state'), 'wait')
  await page.screenshot({ path: '.cache/on-air-restoring.png' })
  await page.waitForFunction(n => fake.received().then(now => now.frames > n + 2), held.frames, { polling: 100 })
  assert.ok(await page.evaluate(() => fake.pixel()[1] > 120))
  assert.ok((await page.evaluate(() => fake.levels()))[0] > .1)
  await page.evaluate(() => fake.broadcast.sceneRecovering(false))
  await page.waitForFunction(() => fake.pixel()[0] > 120 && fake.pixel()[1] < 90, null, { polling: 100 })
  await uninterrupted('graphics restart')
  assert.equal(await page.evaluate(() => fake.broadcast.since), held.since)
  await page.evaluate(() => { fake.color = '#00c000'; fake.hide(false) })
  await color(green, 'the scene did not return after the graphics restart')
  await page.screenshot({ path: '.cache/on-air-restored.png' })
  console.log('ON AIR · a graphics restart holds the last picture and keeps stereo on the same call')
  await app.getByRole('checkbox').uncheck()
  await page.waitForTimeout(800)
  assert.ok(Math.max(...await page.evaluate(() => fake.levels())) < .01)
  console.log('ON AIR · stereo sound on and off passed')

  // A paused scene keeps sending, with a key frame every couple of seconds.
  await page.evaluate(() => { fake.running = false })
  const before = await page.evaluate(() => fake.received())
  await page.waitForTimeout(5200)
  const after = await page.evaluate(() => fake.received())
  assert.ok(after.frames - before.frames >= 5, `paused frames ${after.frames - before.frames}`)
  assert.ok(after.keys - before.keys >= 1, `key frames ${after.keys - before.keys}`)
  await page.evaluate(() => { fake.running = true })
  console.log(`ON AIR · paused scene stays up (${after.frames - before.frames} frames, ${after.keys - before.keys} key frames in 5 s)`)

  // Headless Chrome never hides a page, so this one only says that it is
  // hidden and stops its frames. The stream goes on as fast as before.
  const rate = async () => {
    const sample = () => page.evaluate(async () => ({
      decoded: (await fake.received()).frames, made: fake.broadcast.picture.made, at: performance.now(),
    }))
    await page.waitForTimeout(700)
    const from = await sample()
    await page.waitForTimeout(3000)
    const to = await sample()
    const ms = to.at - from.at, decoded = to.decoded - from.decoded
    return { ms, made: to.made - from.made, decoded, fps: decoded * 1000 / ms }
  }
  const shown = await rate()
  await page.evaluate(() => fake.hide(true))
  const hiddenRate = await rate()
  await page.evaluate(() => fake.hide(false))
  await uninterrupted('hidden frame rate')
  assert.ok(shown.fps > 0 && hiddenRate.fps > shown.fps * .75, JSON.stringify({ visible: shown, hidden: hiddenRate }))
  console.log(`ON AIR · hidden page keeps sending (${hiddenRate.fps.toFixed(0)} fps, visible ${shown.fps.toFixed(0)})`)

  // The title of a tour is in the picture that viewers get.
  // It looks by a timer, because a hidden page has no frames to look with.
  const titled = (wanted, message) => page.waitForFunction(on => fake.slab(fake.video).count > 8000 === on, wanted, { timeout: 8000, polling: 50 })
    .catch(() => assert.fail(message))
  await page.evaluate(() => fake.tour(15))
  await titled(true, 'the title did not reach the viewers')
  await color(green, 'the title covers the scene')
  await page.locator('on-air .screen canvas').waitFor()
  assert.equal(await page.evaluate(() => fake.slab(document.querySelector('on-air').shadowRoot.querySelector('.screen canvas')).count > 8000), true, 'the small picture in ON AIR shows it too')
  // A paused scene is held. A title that comes and goes leaves no trace in it.
  await page.evaluate(() => { fake.running = false })
  await page.waitForTimeout(500)
  await page.evaluate(() => fake.tour())
  await titled(false, 'the title stayed in the held picture')
  // The slab travels in 420 ms. At 8 fps a wall-clock sample can miss
  // most of its positions. Step only this title's clock on real animation
  // frames, then check both the outgoing canvas and the decoded picture.
  await page.evaluate(() => {
    fake.steps = new Set()
    fake.titleTime = performance.now()
    fake.tour(15)
  })
  await page.waitForFunction(() => {
    const slab = fake.slab(fake.broadcast.picture.canvas)
    if (slab.count > 8000) fake.steps.add(slab.right)
    fake.titleTime = Math.min(performance.now(), fake.titleTime + 20)
    return fake.steps.size > 4
  }).catch(() => assert.fail('the title did not move through five visible positions over a paused scene'))
  await titled(true, 'a paused scene got no title')
  await page.evaluate(() => {
    delete fake.titleTime
    fake.tour()
  })
  await titled(false, 'the title did not leave the paused scene')
  await color(green, 'the held picture changed')
  // Nobody paints a hidden page, and the title still comes and goes.
  await page.evaluate(() => {
    fake.hide(true)
    fake.tour(4)
  })
  await titled(true, 'a hidden page sent no title')
  await titled(false, 'the title stayed while the page was hidden')
  await page.evaluate(() => {
    fake.hide(false)
    fake.running = true
  })
  await uninterrupted('titles')
  console.log('ON AIR · titles over a running, a paused and a hidden scene passed')

  // The other mode shows the page itself, then goes back, on the same call.
  // The choice shows once the browser has shared the tab, which may take a while.
  await app.getByRole('radio', { name: /With the UI/ }).click()
  await page.waitForFunction(() => fake.broadcast.view === 'window')
  await color('(r, g, b) => !(g > 120 && r < 90 && b < 90)', 'the UI did not arrive')
  // The page has the title already. The stream must not add its own.
  await page.evaluate(() => fake.tour(15))
  await titled(true, 'the shared tab shows no title')
  await page.waitForTimeout(1800)
  const [sent, onPage] = await page.evaluate(() => {
    const overlay = fake.overlay(), scale = Math.min(1280 / innerWidth, 720 / innerHeight), width = innerWidth * scale, height = innerHeight * scale
    return [fake.slab(fake.video), fake.slab(overlay, (1280 - width) / 2, (720 - height) / 2, width, height)]
  })
  for (const edge of ['left', 'top', 'right', 'bottom'])
    assert.ok(Math.abs(sent[edge] - onPage[edge]) < 8, `the title is there once: ${JSON.stringify({ sent, onPage })}`)
  assert.ok(Math.abs(sent.count / onPage.count - 1) < .15, `the title is there once: ${JSON.stringify({ sent, onPage })}`)
  await page.evaluate(() => {
    const { videoWidth: width, videoHeight: height } = fake.video
    const shot = Object.assign(document.createElement('canvas'), { width, height })
    shot.getContext('2d').drawImage(fake.video, 0, 0)
    fake.shot = shot.toDataURL('image/png')
  })
  await (await import('node:fs/promises')).writeFile('.cache/on-air-window.png', Buffer.from((await page.evaluate(() => fake.shot)).split(',')[1], 'base64'))
  await page.evaluate(() => fake.tour())
  await app.getByRole('radio', { name: /Scene only/ }).check()
  await color(green, 'the scene did not come back')
  await uninterrupted('view switch')
  console.log('ON AIR · both views on one call passed')

  // Twitch goes away. The app calls again by itself with the same key.
  await page.evaluate(() => fake.receiver.close())
  await state('retrying')
  assert.equal(await page.locator('on-air-light i').getAttribute('data-state'), 'wait')
  await state('live')
  await color(green, 'the scene did not return after a drop')
  assert.deepEqual(await page.evaluate(() => fake.calls), ['Bearer live_good', 'Bearer live_good'])
  console.log('ON AIR · reconnect passed')

  // An ended track cannot be reused. The next call gets a fresh one.
  await page.waitForFunction(() => fake.broadcast.onAir)
  await page.evaluate(() => fake.broadcast.uplink.video.track.stop())
  await page.waitForFunction(() => fake.calls.length === 3 && fake.broadcast.onAir)
  await color(green, 'the replacement video track sent no pictures')

  // Closing the window leaves the stream up. The badge can still stop it
  // in the middle of another graphics restart.
  await page.evaluate(() => document.querySelector('on-air').remove())
  await page.waitForTimeout(300)
  assert.equal(await page.evaluate(() => fake.broadcast.state), 'live')
  await page.evaluate(() => fake.broadcast.sceneRecovering(true))
  await badge.getByRole('button', { name: 'Stop stream' }).click()
  await state('idle')
  await page.evaluate(() => fake.broadcast.sceneRecovering(false))
  await page.waitForFunction(() => fake.receiver.connectionState !== 'connected')
  await page.waitForTimeout(2500)
  assert.equal(await page.evaluate(() => fake.calls.length), 3)
  assert.equal(await badge.getByRole('button').count(), 0)
  console.log('ON AIR · stop is final')
  await page.close()
}

// Measure the real-time picture and sound without the 200-call retry
// storm competing for Chrome's encoder. Each case has its own page.
try {
  const cases = new Map([
    ['audio', waterfallSound],
    ['stream', liveStream],
    ['no-video', withoutVideo],
    ['reconnect', allNight],
  ])
  const selected = process.argv.find(arg => arg.startsWith('--case='))?.slice(7)
  if (selected !== undefined) assert.ok(cases.has(selected), 'Choose --case=audio, stream, no-video or reconnect')
  for (const [name, check] of cases) {
    if (selected !== undefined && selected !== name) continue
    await check()
    assert.deepEqual(errors, [])
  }
} finally {
  await browser.close()
}
