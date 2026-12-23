// Run with npm run play -- --test --on-air. A second peer in the page stands
// in for Twitch: it takes the same call, then decodes what the app sends.
import { strict as assert } from 'node:assert'
import { mkdir } from 'node:fs/promises'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { litStyles } from '../build/styles.mjs'

const fixture = await build({
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import './src/ui/on-air'
      import './src/ui/on-air-badge'
      import './src/ui/on-air-light'
      import { Broadcast } from './src/ui/broadcast'
      import { twitchIngest } from './src/ui/whip'
      const scene = Object.assign(document.createElement('canvas'), { width: 1600, height: 900 })
      const paint = scene.getContext('2d')
      // The mix plays on the left only, so mono or swapped sound is obvious.
      let output
      const audio = {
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
      window.fake = { broadcast, audio, running: true, color: '#00c000', calls: [], refuse: 0, peers: [] }
      const draw = () => {
        if (fake.running) {
          paint.fillStyle = fake.color; paint.fillRect(0, 0, 1600, 900)
          paint.fillStyle = '#fff'; paint.fillRect(performance.now() / 4 % 1600, 0, 40, 60)
          broadcast.drawScene(scene)
        }
      }
      const frame = () => { if (!document.hidden) draw(); requestAnimationFrame(frame) }
      fake.hide = on => {
        if (on) Object.defineProperty(document, 'hidden', { configurable: true, value: true })
        else delete document.hidden
        document.dispatchEvent(new Event('visibilitychange'))
      }
      frame()
      broadcast.drawHidden = () => { if (document.hidden) draw() }
      const app = document.createElement('on-air'), badge = document.createElement('on-air-badge')
      const light = document.createElement('on-air-light')
      app.broadcast = badge.broadcast = light.broadcast = broadcast
      document.body.append(app, badge, light)

      const real = window.fetch
      window.fetch = async (address, init) => {
        if (address !== twitchIngest && address !== 'http://localhost:8889/live/whip') return real(address, init)
        fake.calls.push(init.headers.Authorization)
        fake.called = address
        if (fake.refuse) return new Response('invalid stream key', { status: fake.refuse })
        const peer = new RTCPeerConnection()
        fake.peers.push(peer)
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
        for (const item of (await fake.peers.at(-1).getStats()).values()) if (item.type === 'inbound-rtp') all[item.kind] = item
        return { frames: all.video?.framesDecoded ?? 0, keys: all.video?.keyFramesDecoded ?? 0, packets: all.audio?.packetsReceived ?? 0 }
      }
      fake.levels = async () => {
        const ctx = new AudioContext(), split = ctx.createChannelSplitter(2)
        ctx.createMediaStreamSource(new MediaStream(fake.stream.getAudioTracks())).connect(split)
        const meters = [0, 1].map(channel => { const a = ctx.createAnalyser(); split.connect(a, channel); return a })
        await new Promise(done => setTimeout(done, 900))
        const peaks = meters.map(meter => { const data = new Float32Array(2048); meter.getFloatTimeDomainData(data); return Math.max(...data.map(Math.abs)) })
        await ctx.close()
        return peaks
      }`,
  },
  bundle: true, write: false, target: 'es2022', loader: { '.webp': 'dataurl', '.bin': 'empty' },
})
await mkdir('.cache', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome', headless: true,
  args: ['--auto-accept-this-tab-capture', '--autoplay-policy=no-user-gesture-required'],
})
const errors = []
const origin = 'https://cascade.test/'
async function open() {
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } })
  page.setDefaultTimeout(20000)
  page.on('pageerror', error => errors.push(error.message))
  await page.route(origin, route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><body style="margin:0;background:#0000c0;--aqua:#62eed8;--tint:186 37%"><script>' + fixture.outputFiles[0].text.replaceAll('</script', '<\\/script') + '</script>',
  }))
  await page.goto(origin)
  return page
}

// Connected is not the same as on the air. Without video the light never turns
// red, and after a second try the stream ends with a reason that stays.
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

  // Another tab from the browser's list never goes out.
  await page.evaluate(() => {
    const ask = navigator.mediaDevices.getDisplayMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getDisplayMedia = async options => {
      const stream = await ask(options), [track] = stream.getVideoTracks()
      track.getCaptureHandle = () => ({ handle: 'another tab' })
      fake.wrong = track
      return stream
    }
    fake.calls.length = 0
  })
  await app.getByRole('radio', { name: /With the UI/ }).check()
  await app.getByRole('button', { name: 'Stream', exact: true }).click()
  await page.waitForFunction(() => /not this tab/.test(fake.broadcast.message))
  assert.deepEqual(await page.evaluate(() => [fake.calls.length, fake.wrong.readyState, fake.broadcast.state]), [0, 'ended', 'idle'])

  // A start that fails after the window was closed still leaves its mark.
  await page.evaluate(() => { fake.refuse = 403; fake.broadcast.setView('scene'); document.querySelector('on-air').remove(); void fake.broadcast.start('live_good') })
  await page.waitForFunction(() => fake.broadcast.failed)
  assert.equal(await light.getAttribute('data-state'), 'failed')
  console.log('ON AIR · lost graphics, another tab and an unseen failure passed')
}

try {
  const alone = withoutVideo()
  alone.catch(() => {})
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
  await app.getByLabel('Send to').selectOption('')
  await app.locator('input[name=key]').fill('live_good')
  console.log('ON AIR · another server passed')

  // The scene arrives in its own colors, 16:9, H.264, with silence for sound.
  await page.evaluate(() => { fake.refuse = 0; fake.calls.length = 0 })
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
    await page.waitForTimeout(700)
    const from = await page.evaluate(async () => [(await fake.received()).frames, performance.now()])
    await page.waitForTimeout(3000)
    const to = await page.evaluate(async () => [(await fake.received()).frames, performance.now()])
    return (to[0] - from[0]) / (to[1] - from[1]) * 1000
  }
  const shown = await rate()
  await page.evaluate(() => fake.hide(true))
  const hiddenRate = await rate()
  assert.ok(hiddenRate > shown * .75, `hidden page sent ${hiddenRate} fps, visible ${shown}`)
  await page.evaluate(() => fake.hide(false))
  console.log(`ON AIR · hidden page keeps sending (${hiddenRate.toFixed(0)} fps, visible ${shown.toFixed(0)})`)

  // The other mode shows the page itself, then goes back, on the same call.
  await app.getByRole('radio', { name: /With the UI/ }).check()
  await page.waitForFunction(() => fake.broadcast.view === 'window')
  await color('(r, g, b) => !(g > 120 && r < 90 && b < 90)', 'the UI did not arrive')
  await page.waitForTimeout(700)
  await page.evaluate(() => {
    const { videoWidth: width, videoHeight: height } = fake.video
    const shot = Object.assign(document.createElement('canvas'), { width, height })
    shot.getContext('2d').drawImage(fake.video, 0, 0)
    fake.shot = shot.toDataURL('image/png')
  })
  await (await import('node:fs/promises')).writeFile('.cache/on-air-window.png', Buffer.from((await page.evaluate(() => fake.shot)).split(',')[1], 'base64'))
  await app.getByRole('radio', { name: /Scene only/ }).check()
  await color(green, 'the scene did not come back')
  assert.equal(await page.evaluate(() => fake.calls.length), 1)
  console.log('ON AIR · both views on one call passed')

  // Twitch goes away. The app calls again by itself with the same key.
  await page.evaluate(() => fake.peers.at(-1).close())
  await state('retrying')
  assert.equal(await page.locator('on-air-light i').getAttribute('data-state'), 'wait')
  await state('live')
  await color(green, 'the scene did not return after a drop')
  assert.deepEqual(await page.evaluate(() => fake.calls), ['Bearer live_good', 'Bearer live_good'])
  console.log('ON AIR · reconnect passed')

  // Closing the window leaves the stream up. The badge still stops it.
  await page.evaluate(() => document.querySelector('on-air').remove())
  await page.waitForTimeout(300)
  assert.equal(await page.evaluate(() => fake.broadcast.state), 'live')
  await badge.getByRole('button', { name: 'Stop stream' }).click()
  await state('idle')
  await page.waitForFunction(() => fake.peers.at(-1).connectionState !== 'connected')
  await page.waitForTimeout(2500)
  assert.equal(await page.evaluate(() => fake.calls.length), 2)
  assert.equal(await badge.getByRole('button').count(), 0)
  console.log('ON AIR · stop is final')
  await alone
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
