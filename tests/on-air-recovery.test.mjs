import assert from 'node:assert/strict'
import { resolveObjectURL } from 'node:buffer'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

// Use the app's real capture, WHIP and reconnect code. The browser doubles
// below let the test break one component at a time, with no network access.
function browser() {
  const page = Object.assign(new EventTarget(), {
    now: 1000, calls: [], peers: [], tracks: [], timers: new Map(), limits: new Map(), kept: new Map(),
    live: 0, peak: 0, copies: 0,
    setInterval(run, ms) { this.timers.set(run, ms); return run },
  })
  const track = (kind, source = new EventTarget()) => {
    const item = Object.assign(source, { kind, readyState: 'live', stop() { this.readyState = 'ended' } })
    page.tracks.push(item)
    return item
  }
  class MediaStreamTrackGenerator extends EventTarget {
    constructor() {
      super()
      const video = Object.assign(track('video', this), { sent: 0 })
      video.writable = new WritableStream({
        write(frame) {
          if (page.block) return page.block
          if (page.badWriter) throw Error('Encoder stopped')
          video.color = frame.color
          video.sent++
          frame.close()
        },
      })
    }
  }
  class VideoFrame {
    constructor(canvas, { timestamp }) {
      this.color = canvas.color
      page.timestamp = timestamp
      page.live++
      page.peak = Math.max(page.peak, page.live)
    }
    close() {
      if (!this.closed) page.live--
      this.closed = true
    }
  }
  class AudioContext {
    constructor() {
      if (page.noAudio) throw Error('Audio unavailable')
      page.context = this
    }
    async resume() {}
    async close() { this.closed = true }
    createMediaStreamDestination() { return { stream: { getAudioTracks: () => [track('audio')] } } }
  }
  class RTCPeerConnection extends EventTarget {
    constructor() {
      super()
      page.peers.push(this)
      this.iceGatheringState = 'complete'
      this.connectionState = 'connected'
      this.localDescription = { sdp: 'offer' }
      this.polls = 0
      this.order = []
    }
    addTransceiver(source) {
      this.order.push(source.kind)
      const sender = {
        track: source, getParameters: () => ({}), async setParameters() {},
        async replaceTrack(item) {
          if (page.badReplacement) throw Error('Audio output is changing')
          this.track = item
        },
      }
      this[source.kind] = sender
      const currentDirection = page.refuseAudio && source.kind === 'audio' ? 'inactive' : 'sendonly'
      return { sender, currentDirection, setCodecPreferences(codecs) { sender.codecs = codecs } }
    }
    async setLocalDescription() { await page.offer }
    async setRemoteDescription() {}
    async getStats() {
      this.polls++
      await this.pending
      return [{ type: 'outbound-rtp', kind: 'video', framesSent: this.video.track.sent }]
    }
    close() {
      this.connectionState = 'closed'
      this.dispatchEvent(new Event('connectionstatechange'))
    }
  }
  return {
    window: page,
    addEventListener: page.addEventListener.bind(page),
    removeEventListener: page.removeEventListener.bind(page),
    clearInterval: id => page.timers.delete(id),
    setTimeout: (run, ms) => { page.limits.set(run, ms); return run },
    clearTimeout: id => page.limits.delete(id),
    performance: { now: () => page.now },
    location: { href: 'https://falls.test/#scene' },
    sessionStorage: {
      getItem: key => page.kept.get(key),
      setItem: (key, value) => { if (page.full) throw Error('Full'); page.kept.set(key, value) },
      removeItem: key => page.kept.delete(key),
    },
    navigator: { mediaDevices: {
      async getDisplayMedia() {
        const capture = Object.assign(track('video'), { getSettings: () => ({ displaySurface: 'browser' }) })
        page.shared = capture
        return { getVideoTracks: () => [capture], getTracks: () => [capture] }
      },
    } },
    document: Object.assign(new EventTarget(), {
      hidden: true,
      createElement: tag => tag === 'video' ? {
        color: 'tab', videoWidth: 1280, videoHeight: 720,
        requestVideoFrameCallback(callback) { page.tabFrame = callback },
        async play() { await page.play },
      } : Object.assign(new EventTarget(), {
        getContext() {
          if (page.noContext) return null
          return { isContextLost: () => page.lostCanvas, drawImage: source => {
            if (page.noCapture) throw Error('Frame unavailable')
            if (source === this) page.copies++
            this.color = source.color
          } }
        },
      }),
    }),
    // If workers are refused, page timers must still run and stop cleanly.
    Worker: class {
      constructor(address) {
        if (!page.makeWorker) throw Error('Workers disabled')
        page.makeWorker(this, address)
      }
    },
    VideoFrame, MediaStreamTrackGenerator, AudioContext, RTCPeerConnection,
    RTCRtpSender: { getCapabilities: kind => ({ codecs: kind === 'video' ? [{ mimeType: 'video/H264' }] :
      [{ mimeType: 'audio/PCMU' }, { mimeType: 'audio/opus' }] }) },
    MediaStream: class {},
    fetch: async (url, options) => {
      page.calls.push(url)
      if (options.signal.aborted) throw Error('Stopped')
      return new Response('answer', { status: page.refuse || 201 })
    },
  }
}

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { Broadcast } from './packages/waterfall-core/src/ui/broadcast'
      export { CrashCheckpoint } from './packages/waterfall-core/src/ui/crash-checkpoint'
      export const page = window, url = location
    `,
  },
  banner: { js: `const { ${Object.keys(browser()).join(', ')} } = (${browser.toString()})()` },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
})
let serial = 0
async function setup(t) {
  const { Broadcast, CrashCheckpoint, page, url } = await import(
    'data:text/javascript;base64,' + Buffer.from(outputFiles[0].text + '\n//# sourceURL=on-air-' + ++serial + '.mjs').toString('base64')
  )
  const audio = {
    output: {}, enabled: true,
    capture() {
      if (page.noMix) throw Error('Mixer not ready')
      return {
        track: page.context.createMediaStreamDestination().stream.getAudioTracks()[0],
        peak: () => this.streamPeak?.() ?? 0,
        detach() {},
      }
    },
  }
  const air = new Broadcast(() => audio), scene = { width: 1280, height: 720, color: 'blue' }
  air.drawHidden = () => air.drawScene(scene)
  air.previewing = true
  air.drawHidden()
  const tick = async (count = 1) => {
    for (let i = 0; i < count; i++) {
      page.now += 500
      for (const [run, ms] of [...page.timers]) if (ms <= 500) run()
      await new Promise(setImmediate)
    }
  }
  const retry = async () => {
    const waiting = [...page.timers].filter(([, ms]) => ms > 500)
    assert.equal(waiting.length, 1)
    waiting[0][0]()
    await new Promise(setImmediate)
    return waiting[0][1]
  }
  t.after(() => {
    air.stop()
    assert.equal(page.live, 0)
    assert.equal(page.timers.size, 0)
    assert.equal(page.limits.size, 0)
    assert.equal(page.peers.filter(p => p.connectionState !== 'closed').length, 0)
    assert.ok(page.tracks.every(track => track.readyState === 'ended'))
  })
  return { air, scene, page, tick, retry, CrashCheckpoint, url }
}

test('local sound with a silent sender replaces only the failed tap, even while video flows', async t => {
  const { air, page, tick } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const peer = page.peers[0], track = peer.audio.track, video = peer.video.track
  let level = 0, energy = 0, packets = 0
  air.audio().streamPeak = () => level
  peer.getStats = async () => [
    { kind: 'video', type: 'outbound-rtp', framesSent: video.sent },
    { kind: 'audio', type: 'outbound-rtp', packetsSent: ++packets },
    { kind: 'audio', type: 'media-source', totalAudioEnergy: energy },
  ]
  await tick(40)
  assert.equal(peer.audio.track, track, 'a quiet mix is intentional')
  level = .2
  await tick(20)
  assert.notEqual(peer.audio.track, track, 'audio packets may carry nothing even with a playing master')
  assert.equal(track.readyState, 'ended')
  assert.equal(peer.video.track, video)
  const second = peer.audio.track
  for (let i = 0; i < 30; i++) {
    energy += .02
    await tick()
  }
  assert.equal(peer.audio.track, second)
  assert.equal(page.calls.length, 1)
  assert.ok(air.onAir)
  air.stop()
  await run
})
test('a stale positive source level goes dark until the audio sender advances again', async t => {
  const { air, page, tick } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const peer = page.peers[0], track = peer.audio.track
  let packets = 50
  air.audio().streamPeak = () => .2
  peer.getStats = async () => [
    { kind: 'video', type: 'outbound-rtp', framesSent: peer.video.track.sent },
    { kind: 'audio', type: 'outbound-rtp', packetsSent: packets },
    { kind: 'audio', type: 'media-source', audioLevel: .27, totalAudioEnergy: 1 },
  ]
  await tick(2)
  assert.equal(air.audioLevel, .27)
  await tick(4)
  assert.equal(air.audioLevel, 0, 'Chrome can keep reporting the last loud sample on a stalled track')
  packets++
  await tick(2)
  assert.equal(air.audioLevel, .27)
  assert.equal(peer.audio.track, track, 'a short gap should not replace the track')
  assert.equal(page.calls.length, 1)
  air.stop()
  await run
})

test('an intentional mute clears a stale failure and level immediately', async t => {
  const { air, page, tick } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const peer = page.peers[0]
  air.audio().streamPeak = () => .2
  peer.getStats = async () => [
    { kind: 'video', type: 'outbound-rtp', framesSent: peer.video.track.sent },
    { kind: 'audio', type: 'outbound-rtp', packetsSent: 2 },
    { kind: 'audio', type: 'media-source', audioLevel: .2 },
  ]
  for (const mute of [() => air.setSound(false), () => air.setStreamLevel(0)]) {
    await tick(40)
    assert.match(air.status, /without sound/)
    assert.equal(air.audioLevel, 0)
    mute()
    assert.doesNotMatch(air.status, /without sound/)
    assert.equal(air.audioLevel, undefined)
    air.setSound(true)
  }
  air.stop()
  await run
})

test('an inaudible or disabled outgoing track is repaired while the connection stays live', async t => {
  const { air, page, tick } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const peer = page.peers[0], track = peer.audio.track
  track.enabled = false
  await tick(3)
  assert.notEqual(peer.audio.track, track)
  assert.equal(track.readyState, 'ended')
  assert.equal(page.calls.length, 1)
  air.stop()
  await run
})
test('linking levels, independent zeros and a local mute never multiply tracks or alter the camera', async t => {
  const { air, page, tick } = await setup(t)
  const audio = air.audio(), route = []
  audio.routeStream = (level, muted) => route.push([level, muted])
  audio.mute = () => { audio.enabled = false }
  const run = air.start('live_example')
  await tick(6)
  assert.equal(air.streamLevel, undefined)
  assert.deepEqual(route.at(-1), [undefined, false])
  const peer = page.peers[0], track = peer.audio.track
  air.setStreamLevel(55)
  assert.equal(air.toggleSpeakers(), true)
  assert.equal(air.speakersMuted, true)
  assert.equal(air.speakersOn, false)
  assert.ok(audio.enabled)
  air.setStreamLevel(70)
  assert.deepEqual(route.at(-1), [70, true])
  air.toggleSpeakers()
  air.setStreamLevel(0)
  assert.deepEqual(route.at(-1), [0, false])
  air.setStreamLevel(undefined)
  assert.deepEqual(route.at(-1), [undefined, false])
  await tick(4)
  assert.equal(air.toggleSpeakers(), false)
  assert.equal(air.speakersOn, true)
  assert.equal(track, peer.audio.track)
  assert.equal(page.calls.length, 1)
  air.setStreamLevel(70)
  air.toggleSpeakers()
  air.stop()
  await run
  assert.equal(audio.enabled, false, 'do not play through the speakers when a muted stream ends')
  assert.equal(air.speakersMuted, false)
})
test('an intentional stream mute stays visible when the faders are linked again', async t => {
  const { air, tick } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  air.setStreamLevel(0)
  assert.match(air.status, /stream (volume is zero|audio is muted)/i)
  air.setSound(false)
  air.setStreamLevel(undefined)
  assert.match(air.status, /stream audio is muted/i)
  air.setSound(true)
  assert.doesNotMatch(air.status, /muted/i)
  air.stop()
  await run
})

test('a broken capture device cannot allocate a new disabled track every timer tick', async t => {
  const { air, page, tick } = await setup(t)
  const source = air.audio(), capture = source.capture.bind(source)
  const failed = []
  source.capture = () => {
    const item = capture()
    item.track.enabled = false
    failed.push(item.track)
    return item
  }
  const run = air.start('live_example')
  await tick(240)
  t.diagnostic(`${failed.length} attempts over two minutes with a continuously disabled source`)
  assert.ok(failed.length > 1 && failed.length <= 18, `${failed.length} attempts in two minutes`)
  assert.ok(failed.every(track => track.readyState === 'ended'))
  assert.equal(page.peers[0].audio.track, air.silence)
  assert.match(air.status, /without sound/)
  // A fresh mixer does not have to wait out the old device's backoff.
  source.output = {}
  source.capture = capture
  await tick(2)
  assert.equal(page.peers[0].audio.track, air.tap.track)
  assert.equal(page.calls.length, 1)
  assert.doesNotMatch(air.status, /without sound/)
  air.stop()
  await run
})

test('a hung audio replacement stays bounded, reports trouble and cannot affect the next stream', async t => {
  const { air, page, tick } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const { audio, video } = page.peers[0], picture = video.track
  let release, attempts = 0
  audio.replaceTrack = async track => {
    attempts++
    await new Promise(resolve => { release = resolve })
    audio.track = track
  }
  audio.track.enabled = false
  await tick(6)
  assert.match(air.status, /Trying to restore/)
  await tick(240)
  assert.equal(attempts, 1)
  assert.equal(page.calls.length, 1)
  assert.equal(video.track, picture)
  assert.match(air.status, /reconnect/i)
  const pending = air.tap.track
  air.stop()
  await run
  assert.equal(pending.readyState, 'ended')
  const next = air.start('')
  await tick(6)
  const good = page.peers[1].audio.track
  release()
  await tick(4)
  assert.equal(air.tap.track, good)
  assert.equal(good.readyState, 'live')
  assert.doesNotMatch(air.status, /without sound/)
  air.stop()
  await next
})

test('a dead audio sender gets just one fresh track per outage and never interrupts the video', async t => {
  const { air, page, tick } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const peer = page.peers[0], video = peer.video.track, made = page.tracks.length
  let packets = 1
  air.audio().streamPeak = () => .2
  peer.getStats = async () => [
    { kind: 'video', type: 'outbound-rtp', framesSent: video.sent },
    { kind: 'audio', type: 'outbound-rtp', packetsSent: packets },
  ]
  air.setStreamLevel(0)
  await tick(40)
  assert.equal(page.tracks.length, made)
  air.setStreamLevel(60)
  await tick(240)
  assert.equal(page.tracks.length, made + 1)
  assert.match(air.status, /without sound/)
  assert.ok(air.onAir)
  assert.equal(page.calls.length, 1)
  packets++
  await tick(2)
  assert.doesNotMatch(air.status, /without sound/)
  air.stop()
  await run
})

test('a hidden stream holds its picture and mix through a graphics restart, and Stop stays final', async t => {
  const { air, scene, page, tick } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  assert.ok(air.onAir)
  const peer = page.peers[0], video = peer.video.track, audio = peer.audio.track
  const before = video.sent, since = air.since
  air.sceneRecovering(true)
  scene.color = 'red'
  await tick(32)
  assert.equal(video.color, 'blue')
  assert.ok(video.sent > before + 10)
  assert.equal(audio, peer.audio.track)
  assert.equal(air.onAir, false)
  assert.match(air.status, /Restoring graphics/)
  air.sceneRecovering(false)
  await tick(3)
  assert.deepEqual([air.onAir, video.color, air.since, page.calls.length], [true, 'red', since, 1])
  air.sceneRecovering(true)
  air.stop()
  air.sceneRecovering(false)
  await run
  await tick(6)
  assert.deepEqual([air.state, page.calls.length, page.context.closed], ['idle', 1, true])
})

// Run the exact timer program the app gives to the worker. Let its clock
// advance even when the page cannot service its message queue.
for (const fps of [30, 60]) test(`a hidden ${fps} fps stream cannot build up a backlog of redraws`, async t => {
  const { air, scene, page } = await setup(t)
  let worker, source, pulse, period, queued = 0, draws = 0, ended = false
  const clock = {
    postMessage() { queued++ },
    setInterval(fn, ms) { pulse = fn; period = ms },
  }
  page.makeWorker = (target, address) => {
    worker = target
    source = resolveObjectURL(address).text()
    worker.postMessage = data => clock.onmessage?.({ data })
    worker.terminate = () => { ended = true }
  }
  air.setSize('720p' + fps)
  air.drawHidden = () => { draws++; air.drawScene(scene) }
  const run = air.start('live_example')
  runInNewContext(await source, clock)
  await new Promise(setImmediate)
  const video = page.peers[0].video.track
  assert.equal(period, 1000 / fps)
  const advance = count => {
    page.now += count * period
    for (let i = 0; i < count; i++) pulse()
  }
  const deliver = async () => {
    assert.equal(queued, 1)
    queued--
    worker.onmessage()
    await new Promise(setImmediate)
  }
  const play = async count => {
    for (let i = 0; i < count; i++) {
      advance(1)
      await deliver()
    }
  }
  await play(fps * 3)
  assert.ok(air.onAir)
  const running = draws
  // A minute without a main-thread turn. Only the latest scene matters.
  advance(fps * 60)
  t.diagnostic(`elapsed timer intervals=${fps * 60}, pending redraws=${queued}`)
  scene.color = 'recovered'
  await deliver()
  assert.equal(video.color, 'recovered')
  assert.equal(draws, running + 1)
  const before = video.sent
  await play(fps * 3)
  assert.equal(video.sent - before, fps * 3, 'resume immediately at the requested cadence')
  assert.equal(page.calls.length, 1)
  assert.ok(air.onAir)
  // A worker error can deliver one last message after fallback took over.
  advance(3)
  worker.onerror()
  assert.ok(ended)
  assert.equal(page.timers.size, 1)
  const current = draws
  await deliver()
  assert.equal(draws, current)
  advance(1)
  const [fallback] = page.timers.keys()
  fallback()
  assert.equal(draws, current + 1)
  air.stop()
  await run
  worker.onmessage()
  worker.onerror()
  assert.equal(draws, current + 1)
})

// CASCADE_STREAM_MINUTES=1440 exercises a day on the same capture and stats path.
const minutes = Number(process.env.CASCADE_STREAM_MINUTES ?? 90)
test(`${minutes} simulated minutes through capture loss and past a 32-bit microsecond timestamp`, async t => {
  assert.ok(Number.isSafeInteger(minutes) && minutes >= 90)
  const { air, page, tick, scene } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const { picture, since } = air, peer = page.peers[0], video = peer.video.track
  // A GPU interruption can coincide with an audio track that still encodes
  // packets but loses the simulator mix. Recover it without replacing video.
  let energy = 0, packets = 0, failedTap
  const capture = air.audio().capture.bind(air.audio())
  let repairs = 0
  air.audio().capture = () => { repairs++; return capture() }
  air.audio().streamPeak = () => .12
  peer.getStats = async () => {
    if (!page.lostCanvas) energy += .01
    return [
      { kind: 'video', type: 'outbound-rtp', framesSent: video.sent },
      { kind: 'audio', type: 'outbound-rtp', packetsSent: ++packets },
      { kind: 'audio', type: 'media-source', totalAudioEnergy: energy },
    ]
  }
  const [step] = page.timers.keys()
  let width = 0, resizes = 0, resets = 0, held = 0
  Object.defineProperty(picture.clean, 'width', {
    get: () => width, set: value => { width = value; resizes++ },
  })
  picture.layer = { get stamp() { return page.now }, paint() {} }
  // Repeat the observed GPU restart at about 68m30s of 720p video.
  const start = page.now, every = Math.round(4_109_934 * 30 / 1000), frames = minutes * 60 * 30
  for (let i = 1; i <= frames || page.lostCanvas; i++) {
    page.now = start + i * 1000 / 30
    if (i % every === 0) {
      air.sceneRecovering(true)
      page.lostCanvas = true
      picture.canvas.dispatchEvent(new Event('contextlost'))
      held = video.sent
      failedTap = peer.audio.track
      resets++
    }
    if (page.lostCanvas && i % every === 450) {
      assert.equal(video.sent, held)
      assert.equal(air.state, 'live', 'a missing canvas is not a failed peer')
      assert.notEqual(peer.audio.track, failedTap)
      assert.equal(failedTap.readyState, 'ended')
      assert.equal(repairs, resets, 'one replacement per sustained audio outage')
      page.lostCanvas = false
      picture.canvas.dispatchEvent(new Event('contextrestored'))
      assert.ok(picture.blank)
      air.sceneRecovering(false)
      scene.color = 'scene ' + resets
    }
    step()
    await new Promise(setImmediate)
    assert.equal(page.live, 0)
  }
  picture.layer = undefined
  air.sceneRecovering(true)
  await tick(6)
  air.sceneRecovering(false)
  assert.equal(page.copies, 0, 'the direct track can resend without a self-copy')
  assert.ok(resizes <= 2 + 2 * resets, 'the title reuses its backing store')
  assert.equal(page.peak, 1)
  assert.ok(page.timestamp > 2 ** 32)
  assert.ok(video.sent > frames * .98)
  assert.deepEqual([page.calls.length, air.since, video.color], [1, since, 'scene ' + resets])
  assert.equal(peer.video.track, video)
  assert.doesNotMatch(air.status, /without sound/)
  t.diagnostic(`${video.sent} frames sent, ${resets} resets, ${repairs} audio repairs, ${resizes} title width changes`)
  air.stop()
  await run
})

test('a paused scene replaces the shared tab and keeps the last edit between stream frames', async t => {
  const { air, page, scene, tick } = await setup(t)
  const run = air.start('live_example')
  await tick(5)
  const video = page.peers[0].video.track
  // With playback paused, the simulator draws only when asked.
  let dirty = false
  air.refresh = () => { dirty = true }
  air.drawHidden = () => {
    if (!dirty) return
    dirty = false
    air.drawScene(scene)
  }
  await air.setView('window')
  for (let i = 0; i < 3; i++) {
    page.now += 30
    page.tabFrame()
    await new Promise(setImmediate)
  }
  assert.equal(video.color, 'tab')
  await air.setView('scene')
  page.now += 5
  air.drawHidden()
  await new Promise(setImmediate)
  assert.equal(video.color, 'blue', 'switching sources bypasses the old frame deadline')

  // Two edits inside one 30 Hz capture interval. The second is the final pose.
  page.now += 1000 / 30
  scene.color = 'green'
  air.drawScene(scene)
  await new Promise(setImmediate)
  page.now += 1000 / 60
  scene.color = 'orange'
  air.drawScene(scene)
  await new Promise(setImmediate)
  assert.equal(video.color, 'green', 'respect the capture rate')
  await tick(3)
  assert.equal(video.color, 'orange', 'request the missed pose even when the writer was free')
  air.stop()
  await run
})

test('a busy writer skips scene copies until a preview or a free slot needs them', async t => {
  const { air, page, scene, tick } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  let reads = 0, refreshes = 0, release
  const video = page.peers[0].video.track, [pump] = page.timers.keys()
  air.previewing = false
  page.block = new Promise(resolve => { release = resolve })
  await tick()
  const sent = video.sent
  air.refresh = () => { refreshes++ }
  Object.defineProperty(scene, 'color', { get() { reads++; return 'orange' } })
  for (let i = 0; i < 240; i++) {
    page.now += 1000 / 30
    pump()
    await new Promise(setImmediate)
  }
  assert.deepEqual([reads, refreshes, video.sent, page.live], [0, 0, sent, 1])
  page.block = undefined
  release()
  await new Promise(setImmediate)
  assert.equal(refreshes, 1, 'get the last change even if the scene paused')
  air.drawHidden()
  await new Promise(setImmediate)
  assert.equal(video.color, 'orange')
  air.previewing = true
  page.block = new Promise(resolve => { release = resolve })
  await tick()
  reads = 0
  await tick(2)
  assert.equal(reads, 2, 'the visible preview stays current')
  air.stop()
  release()
  await run
})

test('a blocked encoder releases its pending picture before reconnecting', async t => {
  const { air, page, tick, retry } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const first = page.peers[0]
  let old, next
  page.block = new Promise(resolve => { old = resolve })
  await tick(28)
  assert.equal(air.state, 'retrying')
  assert.equal(first.video.track.readyState, 'ended')
  assert.equal(page.live, 0)
  page.block = undefined
  await retry()
  await tick(6)
  assert.ok(air.onAir)
  assert.equal(page.peers[1].audio.track, first.audio.track)
  page.block = new Promise(resolve => { next = resolve })
  await tick()
  old()
  await tick()
  assert.equal(page.live, 1, 'late completion must not release the new frame')
  air.stop()
  assert.equal(page.live, 0)
  next()
  await run
})

test('a broken writer, an ended track and a hung stats call each get one fresh connection', async t => {
  const { air, page, tick, retry } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const since = air.since
  for (const fault of ['writer', 'ended', 'stats']) {
    const peer = page.peers.at(-1), count = page.calls.length, video = peer.video.track
    if (fault === 'writer') page.badWriter = true
    if (fault === 'ended') video.stop()
    if (fault === 'stats') peer.pending = new Promise(() => {})
    const polls = peer.polls
    await tick(30)
    if (fault === 'stats') assert.equal(peer.polls, polls + 1)
    page.badWriter = false
    assert.equal(air.state, 'retrying', fault)
    assert.equal(peer.connectionState, 'closed')
    await retry()
    await tick(6)
    assert.deepEqual([page.calls.length, air.onAir, air.since], [count + 1, true, since])
    if (fault !== 'stats') {
      assert.notEqual(page.peers.at(-1).video.track, video)
      assert.equal(video.readyState, 'ended')
    }
  }
  page.peers.at(-1).close()
  await tick()
  air.stop()
  await run
  assert.equal(page.timers.size, 0)
})

test('a stuck keyframe request cannot stop stats, audio repair or a healthy call', async t => {
  const { air, page, tick } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const peer = page.peers[0], original = peer.audio.track, video = peer.video.track
  const requests = []
  let polls = 0, packets = 0
  peer.video.setParameters = (_, options) => new Promise(resolve => {
    requests.push({ resolve, options })
  })
  air.audio().streamPeak = () => .2
  peer.getStats = async () => {
    polls++
    if (peer.audio.track !== original) packets++
    return [
      { type: 'outbound-rtp', kind: 'video', framesSent: video.sent },
      { type: 'outbound-rtp', kind: 'audio', packetsSent: packets },
    ]
  }
  // Two minutes of moving pictures. The optional encoder hint never resolves.
  await tick(240)
  t.diagnostic(`stats polls=${polls}, keyframe requests=${requests.length}, state=${air.state}, original audio=${original.readyState}`)
  assert.equal(air.state, 'live', air.status)
  assert.ok(air.onAir)
  assert.equal(polls, 240)
  assert.equal(requests.length, 1)
  assert.equal(requests[0].options.encodingOptions[0].keyFrame, true)
  assert.equal(original.readyState, 'ended')
  assert.ok(packets > 200)
  assert.equal(peer.video.track, video)
  assert.equal(page.calls.length, 1)
  requests[0].resolve()
  await tick(6)
  assert.equal(requests.length, 2, 'a completed request frees its slot')
  air.stop()
  requests[1].resolve()
  await run
})

test('unsupported keyframe options never block the next hint or cause a retry storm', async t => {
  const { air, page, tick } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const video = page.peers[0].video, attempts = []
  video.setParameters = () => {
    attempts.push(page.now)
    if (attempts.length === 1) throw Error('Unsupported')
    if (attempts.length === 2) return Promise.reject(Error('Busy'))
    return Promise.resolve()
  }
  await tick(20)
  assert.equal(attempts.length, 5)
  assert.ok(attempts.slice(1).every((at, i) => at - attempts[i] === 2000))
  assert.equal(page.calls.length, 1)
  assert.ok(air.onAir)
  air.stop()
  await run
})

test('a late encoder response cannot clear a newer request or hide a real stats outage', async t => {
  const { air, page, tick, retry } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const requests = []
  const block = () => new Promise(resolve => requests.push(resolve))
  page.peers[0].video.setParameters = block
  await tick(6)
  assert.equal(requests.length, 1)
  page.peers[0].close()
  await tick()
  await retry()
  const peer = page.peers[1]
  peer.video.setParameters = block
  await tick(8)
  assert.equal(requests.length, 2)
  requests[0]()
  await tick(16)
  assert.equal(requests.length, 2, 'only one outstanding request on the new sender')
  assert.ok(air.onAir)
  peer.pending = new Promise(() => {})
  const polls = peer.polls
  await tick(30)
  assert.equal(peer.polls, polls + 1, 'a genuinely stalled getStats must still time out')
  assert.equal(air.state, 'retrying')
  assert.match(air.status, /stopped reporting/)
  requests[1]()
  await retry()
  await tick(6)
  assert.ok(air.onAir)
  assert.equal(page.calls.length, 3)
  air.stop()
  await run
})

test('a delayed disconnect timer rechecks the current connection before dropping live video', async t => {
  const { air, page, tick, retry } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const peer = page.peers[0]
  const disconnect = async recovered => {
    peer.connectionState = 'disconnected'
    peer.dispatchEvent(new Event('connectionstatechange'))
    const [[expire, ms]] = page.limits
    assert.equal(ms, 5000)
    await tick(10)
    // The page can run the timer before the queued connection event.
    if (recovered) peer.connectionState = 'connected'
    page.limits.delete(expire)
    expire()
    await tick()
  }
  await disconnect(true)
  assert.equal(air.state, 'live', air.status)
  peer.dispatchEvent(new Event('connectionstatechange'))
  assert.equal(page.limits.size, 0)
  await disconnect(false)
  assert.equal(air.state, 'retrying')
  await retry()
  await tick(6)
  assert.ok(air.onAir)
  assert.equal(page.calls.length, 2)
  air.stop()
  await run
})

test('Stop and the setup timeout both close a hung offer, even during reconnect', async t => {
  const { air, page, tick, retry } = await setup(t)
  let late
  page.offer = new Promise(resolve => { late = resolve })
  const stopped = air.start('live_example')
  await tick()
  air.stop()
  await stopped
  assert.equal(page.peers[0].connectionState, 'closed')
  assert.equal(page.limits.size, 0)
  page.offer = undefined
  const run = air.start('')
  await tick(6)
  late()
  await tick()
  assert.deepEqual([air.onAir, page.calls.length], [true, 1])
  page.offer = new Promise(() => {})
  page.peers.at(-1).close()
  await tick()
  await retry()
  const [[expire, ms]] = page.limits
  assert.equal(ms, 30_000)
  expire()
  await tick()
  assert.equal(page.peers.at(-1).connectionState, 'closed')
  assert.match(air.status, /too long/)
  page.offer = undefined
  await retry()
  await tick(6)
  assert.deepEqual([air.onAir, page.calls.length], [true, 2])
  air.stop()
  await run
})

test('an unavailable audio device, a bad frame or a lost mix cannot crash the scene', async t => {
  const { air, page, scene, tick } = await setup(t)
  page.noAudio = true
  await air.start('live_example')
  assert.equal(air.state, 'idle')
  assert.match(air.status, /audio and video capture/)
  page.noAudio = false
  page.noMix = true
  const run = air.start('')
  await tick(6)
  assert.match(air.status, /without sound/)
  page.noCapture = true
  await tick(3)
  page.noMix = page.noCapture = false
  page.badReplacement = true
  scene.color = 'green'
  await tick(4)
  const peer = page.peers.at(-1)
  assert.equal(peer.video.track.color, 'green')
  assert.match(air.status, /without sound/)
  page.badReplacement = false
  await tick(2)
  assert.equal(peer.audio.track, air.tap.track)
  peer.audio.track.stop()
  await tick(2)
  assert.equal(peer.audio.track.readyState, 'live')
  assert.equal(page.calls.length, 1)
  air.sceneLost()
  await run
  assert.deepEqual([air.state, air.failed, page.context.closed], ['idle', true, true])
})

test('a lost capture canvas can return, and tab playback cannot undo Stop', async t => {
  const { air, page, scene, tick } = await setup(t)
  page.noContext = true
  air.setSize('1080p30')
  air.drawHidden()
  assert.ok(air.picture.blank)
  page.noContext = false
  air.drawHidden()
  const run = air.start('live_example')
  await tick(2)
  await tick(5)
  const video = page.peers[0].video.track
  page.lostCanvas = true
  scene.color = 'orange'
  await tick(4)
  assert.equal(video.color, 'blue')
  page.lostCanvas = false
  await tick(4)
  assert.equal(video.color, 'orange')
  let finish
  page.play = new Promise(resolve => { finish = resolve })
  const share = air.setView('window')
  await tick()
  air.stop()
  await run
  assert.equal(page.shared.readyState, 'ended')
  const again = air.start('')
  finish()
  await share
  await tick(6)
  assert.deepEqual([air.view, air.onAir, page.calls.length], ['scene', true, 2])
  air.stop()
  await again
})

test('a microphone or a pending mic request blocks an automatic stream-only start', async t => {
  const { air, tick } = await setup(t)
  const audio = air.audio()
  let opens = 0
  Object.assign(audio, { enabled: false, state: 'off', async resume() { opens++ }, routeStream() {} })
  air.canStartMix = () => false
  air.setStreamLevel(55)
  const run = air.start('live_example')
  await tick(6)
  air.setStreamLevel(80)
  air.setSound(false)
  air.setSound(true)
  assert.equal(opens, 0)
  assert.match(air.status, /microphone/i)
  assert.equal(air.speakersMuted, false)
  air.stop()
  await run
})

test('a deliberate master power change takes effect on the existing peer before another tick', async t => {
  const { air, page, tick } = await setup(t)
  const audio = air.audio()
  const run = air.start('live_example')
  await tick(6)
  air.setStreamLevel(40)
  air.toggleSpeakers()
  const peer = page.peers[0], track = peer.audio.track
  audio.enabled = false
  air.mixChanged()
  assert.equal(air.speakersMuted, false)
  assert.equal(track.readyState, 'ended')
  assert.equal(peer.audio.track, air.silence)
  await tick()
  audio.enabled = true
  air.mixChanged()
  assert.equal(peer.audio.track, air.tap.track)
  assert.equal(air.streamLevel, 40)
  assert.equal(page.calls.length, 1)
  air.stop()
  await run
})

test('raising an independent stream fader can start a muted mix without waking speakers', async t => {
  const { air, page, tick } = await setup(t)
  const audio = air.audio(), routed = []
  let opens = 0, ready
  Object.assign(audio, {
    enabled: false, state: 'off',
    async resume() {
      opens++
      await new Promise(resolve => { ready = resolve })
      this.enabled = true
    },
    routeStream(level, muted) { routed.push([level, muted]) },
    mute() { this.enabled = false },
  })
  const run = air.start('live_example')
  await tick(6)
  air.setStreamLevel(0)
  assert.equal(opens, 0)
  air.setStreamLevel(35)
  air.setStreamLevel(40)
  assert.equal(opens, 1)
  assert.deepEqual(routed[0], [35, true])
  ready()
  await tick(3)
  assert.deepEqual(routed.at(-1), [40, true])
  assert.equal(page.peers[0].audio.track, air.tap.track)
  assert.equal(page.calls.length, 1)
  air.stop()
  await run
  assert.equal(audio.enabled, false)
})

test('a long outage during recovery neither multiplies peers nor forgets a working key', async t => {
  const { air, page, tick, retry } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const since = air.since
  air.sceneRecovering(true)
  page.peers[0].close()
  await tick()
  for (let i = 0; i < 200; i++) {
    page.refuse = i < 100 ? 500 : 403
    assert.equal(await retry(), Math.min(30_000, 1000 * 2 ** i))
    assert.equal(page.peers.at(-1).connectionState, 'closed')
    assert.equal(page.limits.size, 0)
    assert.equal(page.timers.size, 2)
    assert.ok(air.remembers)
  }
  page.refuse = 0
  await retry()
  await tick(6)
  assert.match(air.status, /Restoring graphics/)
  air.sceneRecovering(false)
  await tick(4)
  assert.deepEqual([air.onAir, air.since, page.calls.length], [true, since, 202])
  air.stop()
  await run
})

test('a lost meter and a positive source with unavailable energy never starve the video watchdog', async t => {
  const { air, page, tick } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const peer = page.peers[0], track = peer.audio.track
  let level = 0, packets = 0
  peer.getStats = async () => [
    { kind: 'video', type: 'outbound-rtp', framesSent: peer.video.track.sent },
    { kind: 'audio', type: 'outbound-rtp', packetsSent: ++packets },
    { kind: 'audio', type: 'media-source', audioLevel: level, totalAudioEnergy: 0 },
  ]
  air.audio().streamPeak = () => { throw Error('Mixer closed') }
  await tick(48)
  assert.ok(air.onAir)
  level = .1
  air.audio().streamPeak = () => .2
  await tick(48)
  assert.equal(air.audioLevel, .1)
  assert.equal(peer.audio.track, track)
  assert.equal(page.calls.length, 1)
  air.stop()
  await run
})

test('Twitch offers Opus first while a custom WHIP server keeps the original offer', async t => {
  const { air, page, tick } = await setup(t)
  for (const custom of [false, true]) {
    if (custom) air.setAddress('https://whip.example.test/live')
    const run = air.start(custom ? '' : 'live_example')
    await tick(6)
    const peer = page.peers.at(-1)
    assert.deepEqual(peer.order, custom ? ['video', 'audio'] : ['audio', 'video'])
    assert.deepEqual(peer.audio.codecs?.map(c => c.mimeType), custom ? undefined : ['audio/opus'])
    assert.equal(peer.video.codecs[0].mimeType, 'video/H264')
    air.stop()
    await run
  }
})

test('a receiver declining audio cannot report a healthy mix', async t => {
  const { air, page, tick } = await setup(t)
  page.refuseAudio = true
  const run = air.start('live_example')
  await tick(12)
  assert.match(air.status, /declined the audio/)
  assert.equal(page.peers[0].audio.codecs[0].mimeType, 'audio/opus')
  assert.equal(page.calls.length, 1)
  assert.ok(air.onAir)
  air.stop()
  await run
})
test('stale tracks and missing audio stats never silence or replace good audio', async t => {
  const { air, page, tick } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const peer = page.peers[0], video = peer.video.track, audio = peer.audio.track
  let packets = 0
  air.audio().streamPeak = () => .2
  peer.getStats = async () => [
    { kind: 'video', type: 'outbound-rtp', framesSent: video.sent },
    { kind: 'audio', type: 'outbound-rtp', packetsSent: ++packets },
    { kind: 'audio', type: 'media-source', totalAudioEnergy: 0, trackIdentifier: 'old' },
  ]
  await tick(40)
  assert.equal(peer.audio.track, audio)
  air.stop()
  await run
})

test('a crash checkpoint is recent, for this page, contains only the scene and is consumed once', async t => {
  const { page, air, tick, CrashCheckpoint, url } = await setup(t)
  const checkpoint = new CrashCheckpoint()
  void air.start('live_example')
  await tick(6)
  const snapshot = () => '{"scene":"a waterfall","position":4}'
  checkpoint.save(snapshot, true, undefined, 0)
  checkpoint.save(() => 'too soon', true, undefined, 14000)
  assert.equal(page.kept.size, 1)
  assert.doesNotMatch([...page.kept.values()][0], /live_example|webrtc/)
  assert.deepEqual(new CrashCheckpoint().take(15_000), { scene: snapshot(), streaming: true })
  assert.equal(new CrashCheckpoint().take(16_000), undefined)
  const restored = new CrashCheckpoint()
  const cue = {}
  restored.save(snapshot, false, cue, 0)
  assert.equal(restored.take(500).streaming, false)
  restored.save(snapshot, false, cue, 5000)
  assert.equal(page.kept.size, 0, 'an immediately failing tour cannot restore itself in a loop')
  restored.save(snapshot, false, cue, 31_000)
  assert.equal(page.kept.size, 1)
  restored.clear()
  checkpoint.save(snapshot, true, undefined, 17_000)
  url.href += '-other'
  assert.equal(checkpoint.take(18_000), undefined)
  checkpoint.save(snapshot, true, undefined, 33_000)
  assert.equal(checkpoint.take(2_000_000), undefined)
  checkpoint.save(snapshot, true, undefined, 50_000)
  checkpoint.clear()
  assert.equal(page.kept.size, 0)
  page.full = true
  checkpoint.save(snapshot, true)
  assert.ok(air.onAir)
})
