import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { audioNodes } from './packages/waterfall-core/src/sim/audio-nodes'
      export { OutputLevels } from './packages/waterfall-core/src/sim/output-levels'
      export { tuneAnswer } from './packages/waterfall-core/src/ui/whip'
      export { fitPicture } from './packages/waterfall-core/src/ui/stream-picture'
      export { clock } from './packages/waterfall-core/src/ui/on-air-clock'
      export { retryWait, streamAddress, StreamHealth } from './packages/waterfall-core/src/ui/broadcast'
      export { PageRest } from './packages/waterfall-core/src/page-rest'
      export { findApps } from './packages/waterfall-core/src/ui/app-directory'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary' }, bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const { OutputLevels } = m
function volumeDesk(clear) {
  const context = { currentTime: 1, createGain: () => ({
    context, connect: destination => destination, disconnect() {},
    gain: {
      value: 1, immediate: 1,
      cancelScheduledValues(at) { this.cancelled = at; return this },
      setValueAtTime(value) { this.immediate = this.value = value },
      setTargetAtTime(value, at, tau) { this.value = value; this.at = at; this.tau = tau },
    },
  }) }
  return new OutputLevels(context, context.createGain(), clear)
}

test('separating two zero faders closes both gates before the studio can turn up', () => {
  const levels = volumeDesk()
  levels.listen(0)
  levels.route(0, false)
  assert.deepEqual([levels.speakers.gain.immediate, levels.stream.gain.immediate], [0, 0])
  assert.equal(levels.master, 100)
  levels.route(50, true)
  assert.deepEqual([levels.speakers.gain.value, levels.stream.gain.value], [0, .5])
})

test('splitting the stream or loading B at 100% cannot cause a burst on a quiet A', () => {
  // Both changes can begin in the very same audio block. Evaluate the Web
  // Audio target curves instead of only checking where the faders settle.
  const glide = (param, t) => param.tau
    ? param.value + (param.immediate - param.value) * Math.exp(-t / param.tau)
    : param.immediate
  for (const mode of ['stream', 'B']) for (let level = 1; level <= 100; level++) {
    const levels = volumeDesk(), speaker = level / 100
    levels.listen(level)
    if (mode === 'stream') levels.route(level, false)
    else {
      levels.adjust(level)
      levels.blend(0, level, 100, 0)
      assert.equal(levels.drive(0), level)
      assert.equal(levels.drive(1), 100)
    }
    const ctx = levels.stream.context
    const studio = ctx.createGain().gain
    studio.immediate = speaker
    m.audioNodes(ctx).set(studio, levels.drive(0) / 100)
    let peak = speaker
    for (let frame = 0; frame < 4800; frame++) {
      const t = frame / 48000, mix = glide(studio, t) * glide(levels.trims[0].gain, t)
      peak = Math.max(peak, mix * glide(levels.speakers.gain, t), mix * glide(levels.stream.gain, t))
    }
    assert.ok(peak <= speaker + 1e-6, `${mode} at ${level}% became ${(peak * 100).toFixed(2)}%`)
  }
})

test('starting quietly sets both outputs before the first sample', () => {
  const levels = volumeDesk()
  levels.listen(3)
  levels.route(7, false, true)
  assert.deepEqual([levels.speakers.gain.immediate, levels.stream.gain.immediate], [.03, .07])
})

test('speaker and stream levels are independent across the complete fader range', () => {
  const levels = volumeDesk()
  const heard = () => levels.speakers.gain.value, sent = () => levels.stream.gain.value
  for (let speaker = 0; speaker <= 100; speaker++) {
    levels.listen(speaker)
    levels.route(undefined, false)
    assert.equal(heard(), sent())
    levels.retire()
    assert.deepEqual([levels.master, heard(), sent()], [undefined, 1, 1])
    for (let stream = 0; stream <= 100; stream++) {
      levels.route(stream, false)
      assert.ok(heard() <= 1 && sent() <= 1)
      assert.ok(Math.abs(levels.master * heard() - speaker) < 1e-6)
      assert.ok(Math.abs(levels.master * sent() - stream) < 1e-6)
      levels.route(stream, true)
      assert.equal(heard(), 0)
      assert.ok(Math.abs(levels.master * sent() - stream) < 1e-6)
    }
  }
  levels.close()
})

test('a lower listening limit takes effect within the same 40 ms after a master gesture', () => {
  const levels = volumeDesk()
  levels.listen(60)
  levels.adjust(100)
  levels.listen(10)
  for (const { gain } of [levels.speakers, levels.stream]) {
    const at40 = gain.value + (1 - gain.value) * Math.exp(-.04 / gain.tau)
    assert.ok(at40 <= .105, `still at ${at40 * 100}% after 40 ms`)
    assert.equal(gain.value, .1)
  }
})

test('linked outputs reproduce both equal-power gains across the whole fader', () => {
  const levels = volumeDesk()
  levels.listen(60)
  levels.adjust(0)
  const values = [0, 1, 12, 40, 60, 95, 100]
  for (const from of values) for (const to of values) for (let i = 0; i <= 100; i++) {
    const position = i / 100, angle = position * Math.PI / 2
    const active = i % 2
    levels.blend(position, from, to, active)
    const gain = levels.speakers.gain.value
    assert.equal(levels.stream.gain.value, gain)
    assert.ok(gain >= 0 && gain <= 1)
    const output = port => gain * levels.drive(port) * levels.trims[port].gain.value
    const a = output(active) * Math.cos(angle)
    const b = output(1 - active) * Math.sin(angle)
    assert.ok(Math.abs(a - from * Math.cos(angle)) < 1e-9)
    assert.ok(Math.abs(b - to * Math.sin(angle)) < 1e-9)
    assert.ok(Math.abs(levels.level - Math.hypot(a, b)) < 1e-9)
  }
})

test('a mute overrides a scheduled opening after the limiter on both linked outputs', () => {
  for (const mute of [levels => levels.adjust(0), levels => levels.blend(0, 0, 40, 0)]) {
    const levels = volumeDesk(() => .0015)
    levels.listen(60)
    levels.adjust(0)
    levels.blend(.5, 0, 40, 0)
    assert.deepEqual(levels.trims.map(node => node.gain.value), [0, 2 / 3])
    const ports = [levels.speakers, levels.stream]
    for (const { gain } of ports) assert.equal(gain.at, 1.0015)
    mute(levels)
    for (const { gain } of ports) {
      assert.equal(gain.value, 0)
      assert.ok(gain.cancelled <= 1.0015)
    }
  }
})

test('leaving a saved pair restores linked attenuation for the whole scene', () => {
  const levels = volumeDesk()
  levels.listen(60)
  levels.adjust(1)
  levels.blend(.4, 1, 40, 1)
  levels.listen(1)
  assert.deepEqual(levels.trims.map(node => node.gain.value), [1, 1])
  assert.equal(levels.speakers.gain.value, 1 / 60)
  assert.equal(levels.stream.gain.value, 1 / 60)
})

test('the speaker level cannot rebalance a separate stream', () => {
  const levels = volumeDesk()
  levels.listen(60)
  levels.adjust(1)
  levels.route(45, false)
  for (const level of [0, 1, 40, 100]) {
    levels.blend(.3, level, 40, 0)
    assert.deepEqual(levels.trims.map(({ gain }) => gain.value), [1, 1])
    assert.equal(levels.stream.gain.value, .45)
  }
  levels.route(undefined, false)
  levels.blend(.3, 0, 40, 0)
  assert.deepEqual(levels.trims.map(({ gain }) => gain.value), [0, .4])
  assert.equal(levels.stream.gain.value, levels.speakers.gain.value)
  levels.blend(0, 0, 40, 0)
  levels.route(45, false)
  assert.equal(levels.speakers.gain.value, 0)
  assert.equal(levels.stream.gain.value, .45)
  assert.deepEqual(levels.trims.map(({ gain }) => gain.value), [1, 1])
})

test('moving the speakers cannot move the limiter or dip the stream, even while relinking at zero', () => {
  const levels = volumeDesk()
  levels.listen(30)
  levels.route(45, false)
  const mix = levels.master, send = levels.stream.gain.value
  for (const local of [100, 80, 99, 0]) {
    levels.listen(local)
    assert.deepEqual([levels.master, levels.stream.gain.value], [mix, send])
  }
  levels.route(undefined, false)
  assert.equal(levels.speakers.gain.value, 0, 'the old mix can still be playing until the next rendered frame')
  assert.equal(levels.stream.gain.value, 0)
  levels.listen(25)
  assert.equal(levels.stream.gain.value, levels.speakers.gain.value)
})

test('ON AIR is found by what it does', () => {
  for (const words of ['twitch', 'stream', 'obs', 'go live']) assert.ok(m.findApps(words).ids.includes('onair'), words)
})

test('the answer asks for a good start and stereo, and touches nothing else', () => {
  const sdp = ['v=0', 'a=rtpmap:102 H264/90000', 'a=fmtp:102 packetization-mode=1', 'a=rtpmap:103 rtx/90000', 'a=fmtp:103 apt=102',
    'a=rtpmap:111 opus/48000/2', 'a=fmtp:111 minptime=10', ''].join('\r\n')
  assert.deepEqual(m.tuneAnswer(sdp, 4e6).split('\r\n').filter(line => line.startsWith('a=fmtp')), [
    'a=fmtp:102 packetization-mode=1;x-google-start-bitrate=2800', 'a=fmtp:103 apt=102',
    'a=fmtp:111 minptime=10;stereo=1;sprop-stereo=1;maxaveragebitrate=160000',
  ])
})

test('the frame is filled by a similar shape and keeps a very different one whole', () => {
  const frame = { width: 1280, height: 720 }
  const same = m.fitPicture({ width: 2560, height: 1440 }, frame)
  assert.deepEqual([same.from, same.to, same.bars], [[0, 0, 2560, 1440], [0, 0, 1280, 720], false])
  const wide = m.fitPicture({ width: 2000, height: 1000 }, frame)
  assert.equal(wide.bars, false)
  assert.ok(Math.abs(wide.from[2] / wide.from[3] - 16 / 9) < 1e-9)
  for (const source of [{ width: 390, height: 844 }, { width: 5000, height: 1000 }]) {
    const { from, to, bars } = m.fitPicture(source, frame)
    assert.deepEqual(from, [0, 0, source.width, source.height])
    assert.ok(bars && Math.abs(to[2] / to[3] - source.width / source.height) < 1e-9)
  }
  // The UI must reach viewers uncut, whatever the shape of the window.
  assert.deepEqual(m.fitPicture({ width: 2000, height: 1000 }, frame, true).from, [0, 0, 2000, 1000])
})

test('a server is reached securely, or on this computer', () => {
  assert.equal(m.streamAddress(' https://example.com/whip '), 'https://example.com/whip')
  for (const host of ['localhost', '127.0.0.1', '[::1]']) assert.ok(m.streamAddress(`http://${host}:8889/live/whip`), host)
  for (const wrong of ['', 'live_key', 'http://example.com/whip', 'http://localhost.example.com/', 'rtmp://localhost/app', 'javascript:alert(1)'])
    assert.equal(m.streamAddress(wrong), undefined, wrong)
})

test('an open connection without video is found out, and a paused scene is not', () => {
  const run = (seconds, sample) => {
    const health = new m.StreamHealth()
    for (let s = 0; s <= seconds; s++) health.look({ at: s * 1000, ...sample(s) })
    return [health.flowing, health.stuck]
  }
  assert.deepEqual(run(20, s => ({ made: s * 30, sent: s * 29, heard: s })), [true, undefined])
  assert.deepEqual(run(20, s => ({ made: s * 2, sent: s * 2, heard: s })), [true, undefined])
  assert.deepEqual(run(20, s => ({ made: s * 30, sent: s * 30, heard: undefined })), [true, undefined])
  assert.deepEqual(run(5, s => ({ made: s * 30, sent: 0, heard: s })), [false, undefined])
  assert.deepEqual(run(11, s => ({ made: s * 30, sent: 0, heard: s })), [false, 'sending'])
  assert.deepEqual(run(20, s => ({ made: s * 30, sent: Math.min(s, 8) * 30, heard: s })), [false, 'sending'])
  assert.deepEqual(run(20, s => ({ made: s * 30, sent: s * 30, heard: Math.min(s, 5) })), [true, 'silence'])
  // A struggling encoder keeps the stream, however choppy.
  assert.deepEqual(run(60, s => ({ made: s * 30, sent: s * 2, heard: s })), [true, undefined])
  // Neither is a page that froze, unless the video stays away afterwards.
  const frozen = (after, sent) => {
    const health = new m.StreamHealth()
    for (let s = 0; s <= 10; s++) health.look({ at: s * 1000, made: s * 30, sent: s * 30, heard: s })
    for (let s = 0; s <= after; s++) health.look({ at: (30 + s) * 1000, made: (10 + s) * 30, sent: (10 + s * sent) * 30, heard: 10 })
    return health.stuck
  }
  assert.deepEqual([frozen(0, 0), frozen(5, 1), frozen(12, 0)], [undefined, undefined, 'sending'])
  // One slow second is not a failure.
  assert.deepEqual(run(10, s => ({ made: s * 30, sent: (s < 10 ? s : 9) * 30, heard: s })), [true, undefined])
})

test('a covered window is found by its frames, whatever the page says', () => {
  const rest = new m.PageRest()
  const paint = (from, to, step) => { for (let t = from; t <= to; t += step) rest.paint(t) }
  paint(0, 1000, 16)
  assert.equal(rest.check(1010, false), false)
  assert.equal(rest.check(1010, true), true)
  paint(1016, 2000, 16)
  assert.equal(rest.check(2010, false), false)
  // A slow computer paints four times a second. That is not a covered window.
  for (let t = 2250; t <= 4000; t += 250) {
    rest.paint(t)
    assert.equal(rest.check(t + 240, false), false)
  }
  // One frame a second, as behind another window, never looks like a return.
  for (let s = 5; s < 10; s++) {
    rest.paint(s * 1000)
    assert.equal(rest.check(s * 1000 + 33, false), s > 5 || rest.resting)
    assert.equal(rest.check(s * 1000 + 700, false), true)
  }
  paint(11000, 11100, 16)
  assert.equal(rest.check(11110, false), false)
})

test('the clock reads minutes, then hours, also past a day', () => {
  assert.deepEqual([7, 67, 3753, 93784].map(s => m.clock(0, s * 1000)), ['0:07', '1:07', '1:02:33', '26:03:04'])
})

test('calls come quickly at first, then twice a minute for as long as it takes', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(m.retryWait), [1, 2, 4, 8, 16, 30, 30, 30])
  // The count keeps growing all night, and the wait does not.
  for (const misses of [100, 1023, 1024, 5000]) assert.equal(m.retryWait(misses), 30)
})

test('a call that sent video once is told from one that never did', () => {
  const run = (sent) => {
    const health = new m.StreamHealth()
    for (let s = 0; s <= 20; s++) health.look({ at: s * 1000, made: s * 30, sent: sent(s), heard: s })
    return [health.worked, health.stuck]
  }
  assert.deepEqual(run(() => 0), [false, 'sending'])
  assert.deepEqual(run(s => Math.min(s, 3) * 30), [true, 'sending'])
})
