import assert from 'node:assert/strict'
import { test } from 'node:test'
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
    }
    addTransceiver(source) {
      const sender = {
        track: source, getParameters: () => ({}), async setParameters() {},
        async replaceTrack(item) {
          if (page.badReplacement) throw Error('Audio output is changing')
          this.track = item
        },
      }
      this[source.kind] = sender
      return { sender }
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
        requestVideoFrameCallback() {},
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
    Worker: class { constructor() { throw Error('Workers disabled') } },
    VideoFrame, MediaStreamTrackGenerator, AudioContext, RTCPeerConnection,
    RTCRtpSender: { getCapabilities: () => ({ codecs: [{ mimeType: 'video/H264' }] }) },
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
      export { Broadcast } from './src/ui/broadcast'
      export { CrashCheckpoint } from './src/ui/crash-checkpoint'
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
      return { track: page.context.createMediaStreamDestination().stream.getAudioTracks()[0], detach() {} }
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

// CASCADE_STREAM_MINUTES=1440 exercises a day on the same capture and stats path.
const minutes = Number(process.env.CASCADE_STREAM_MINUTES ?? 90)
test(`${minutes} simulated minutes through capture loss and past a 32-bit microsecond timestamp`, async t => {
  assert.ok(Number.isSafeInteger(minutes) && minutes >= 90)
  const { air, page, tick, scene } = await setup(t)
  const run = air.start('live_example')
  await tick(6)
  const { picture, since } = air, video = page.peers[0].video.track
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
      resets++
    }
    if (page.lostCanvas && i % every === 450) {
      assert.equal(video.sent, held)
      assert.equal(air.state, 'live', 'a missing canvas is not a failed peer')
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
  t.diagnostic(`${video.sent} frames sent, ${resets} resets, ${resizes} title width changes`)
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
