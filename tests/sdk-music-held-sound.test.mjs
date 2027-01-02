// A held, frozen or locked sound belongs to its song. It has to outlive the output, as
// every Play opens a new one and so does another sample rate or buffer size. The worklets
// run here from their real source, in blocks of 128 frames and with copied messages.
import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { db, defaults, modules, rms } from './music-dsp.mjs'

const m = await modules({
  shelf: '@waterfallsim/studio/scene/held-sound',
  hole: '@waterfallsim/studio/scene/blkhole',
  path: '@waterfallsim/studio/scene/insert-path',
  inserts: '@waterfallsim/studio/scene/insert-design',
  design: '@waterfallsim/studio/scene/blkhole-design',
  sluice: 'constellation/sluice', rifflelive: 'constellation/rifflelive', prismist: 'constellation/prismist',
  highmist: 'constellation/highmist', frosthold: 'constellation/frosthold',
  strips: 'constellation/inserts', bank: 'constellation/bank', copies: 'effect-copies',
  ...Object.fromEntries(['opalfall', 'icesieve', 'bentreed', 'cavern', 'fourotters', 'mangrove', 'spillway', 'sprayglass',
    'threeweirs', 'wildrice'].map(id => [id, 'constellation/' + id])),
  kernel: '@waterfallsim/sdk/audio/kernel', render: '@waterfallsim/sdk/audio/render',
})
const tempo = 120, sixteenth = 15 / tempo // seconds

// Other test files can share this process, so leave its globals as they were.
const names = ['origin', 'AudioWorkletNode', 'AudioWorkletProcessor', 'registerProcessor', 'sampleRate', 'currentTime', 'currentFrame']
const before = names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)])
after(() => {
  for (const [name, was] of before) if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]
})
globalThis.origin = 'null'
globalThis.AudioWorkletNode = class {
  constructor(ctx, name, options = {}) {
    const copy = (data, transfer) => structuredClone(data, { transfer: name === 'wf-prismist' ? transfer : [] })
    const inside = { postMessage: (data, transfer) => outside.onmessage?.({ data: copy(data, transfer) }) }
    const outside = {
      close() {},
      postMessage(data, transfer) {
        inside.onmessage?.({ data: copy(data, transfer) })
        ctx.received?.()
      },
    }
    ctx.nextPort = inside
    ctx.enter()
    ctx.unit = new (ctx.processors.get(name))(structuredClone(options))
    Object.assign(this, ctx.createGain(), { port: outside })
    ctx.worklet = this
  }
}

// Only the worklets make sound here. The nodes around them take any setting.
const nodes = ['Gain', 'ConstantSource', 'Oscillator', 'BiquadFilter', 'Delay', 'ChannelSplitter', 'ChannelMerger', 'StereoPanner', 'WaveShaper']
const params = ['gain', 'offset', 'frequency', 'Q', 'delayTime', 'pan']

/** An output at this sample rate that plays the song, or one file of its export. Without a
 * song it is one of the simulator. */
function openOutput(song, rate, { offline = false, passing } = {}) {
  const param = () => ({ value: 1, setTargetAtTime() {}, cancelScheduledValues() {}, setValueAtTime() {} })
  const ctx = {
    sampleRate: rate, currentTime: 0, state: 'running', processors: new Map(),
    ...Object.fromEntries(nodes.map(name => ['create' + name, () => ({
      ...Object.fromEntries(params.map(key => [key, param()])), connect: to => to, disconnect() {}, start() {}, stop() {}, addEventListener() {}, context: ctx,
    })])),
    createConvolver() {
      const convolver = ctx.createGain()
      ctx.convolvers.push(convolver)
      return convolver
    },
    createBuffer(channels, length, rate) {
      const data = Array.from({ length: channels }, () => new Float32Array(length))
      return { length, sampleRate: rate, duration: length / rate, numberOfChannels: channels, getChannelData: i => data[i] }
    },
    convolvers: [],
    ...(offline && { startRendering() {} }),
  }
  // The globals of an audio thread. In a realm of their own the reverbs run ten times slower.
  ctx.enter = () => Object.assign(globalThis, {
    sampleRate: rate, currentTime: ctx.currentTime, currentFrame: frame,
    AudioWorkletProcessor: class { port = ctx.nextPort },
    registerProcessor: (name, processor) => ctx.processors.set(name, processor),
  })
  ctx.audioWorklet = {
    async addModule(url) {
      ctx.enter()
      new Function(decodeURIComponent(url.slice(url.indexOf(',') + 1)))()
    },
  }
  if (song) m.shelf.ownSounds(ctx, () => song, passing)
  let frame = 0
  /** Play a tone of `hz`, or silence, and return what the left side gives. */
  ctx.play = (seconds, hz = 0, before) => {
    const heard = new Float32Array(128 * Math.round(seconds * rate / 128))
    ctx.enter()
    for (let i = 0; i < heard.length; i += 128, frame += 128) {
      globalThis.currentFrame = frame
      globalThis.currentTime = ctx.currentTime = frame / rate
      before?.(ctx.currentTime)
      const input = Float32Array.from({ length: 128 }, (_, k) => .3 * Math.sin(2 * Math.PI * hz * (frame + k) / rate))
      // The Reverb has a second input, for what it captures.
      ctx.unit.process([[input, input], [input, input]], [[heard.subarray(i, i + 128), new Float32Array(128)]], {})
    }
    return heard
  }
  return ctx
}

/** A device of the music desk, with the steps of a song that starts at once. */
function device(id, patch) {
  return async (ctx, held, strip) => {
    const { device } = m[id], values = on => ({ ...defaults(device), ...patch[0], ...(on ? patch[1] : patch[2]) })
    let now = values(held), step = 0
    const unit = device.create(ctx, ctx.createGain(), strip)
    unit.update(now, 110, tempo)
    await unit.ready
    return {
      play: (seconds, hz) => ctx.play(seconds, hz, time => {
        for (; step * sixteenth < time + .1; step++)
          unit.pulse(now, { step, time: step * sixteenth, seconds: sixteenth, barSteps: 16, swing: 0, root: 110 })
      }),
      hold(on) {
        now = values(on)
        unit.update(now, 110, tempo)
      },
      close: () => unit.close(),
    }
  }
}
async function hole(ctx, held, strip) {
  const frame = on => ({ ...m.design.blkhole.defaults, audioHoleBypass: 0, audioHoleMix: 100, audioHolePre: 0, audioHoleHold: +on })
  const unit = m.hole.blkholeInsert(ctx.createGain(), strip)
  unit.update(frame(held), true)
  await unit.ready
  return { play: ctx.play, hold: (on, changes) => unit.update({ ...frame(on), ...changes }, true), close: () => unit.close() }
}
/** The Reverb among the effects of a strip, with Evolving IR on Live capture. Spectral freeze is heard by itself.
 * Hold capture is a room, and needs a sound that goes through it. */
function reverb(latch, mode = 2) {
  return async (ctx, held, strip) => {
    const keys = m.inserts.deviceKeys(strip)
    const frame = on => ({ audioTempo: tempo, [keys.audioReverbBypass]: 0, [keys.audioReverbMix]: 100, [keys.audioIRMode]: mode, [keys[latch]]: +on })
    const gorge = ctx.createBuffer(2, 64, ctx.sampleRate)
    const unit = m.path.insertPath(strip, ['Reverb'], ctx.createGain(), ctx.createGain(), undefined, undefined, { gorge, rooms: new Map(), read: async () => gorge })
    unit.update(frame(held), 0, true, true)
    await unit.ready
    return {
      play(seconds, hz) {
        const heard = ctx.play(seconds, hz)
        if (latch === 'audioIRFreeze') return heard
        // What a click every half second gives: the captured room, over and over.
        const room = ctx.convolvers.findLast(node => node.normalize === false && node.buffer)?.buffer.getChannelData(0)
        return heard.map((_, i) => room ? room[i % room.length] : 0)
      },
      hold: on => unit.update(frame(on), 0, true, true), close: () => unit.close(),
    }
  }
}
// Each with its settings, and what switches its hold on and off.
const devices = {
  sluice: device('sluice', [{ chance: 0 }, { lock: 1 }, { lock: 0 }]),
  pin: device('sluice', [{ chance: 0 }, { pin: 3 }, { pin: 0 }]),
  riffle: device('rifflelive', [{}, { lock: 1 }, { lock: 0 }]),
  'riffle step': device('rifflelive', [{}, { freeze: 3 }, { freeze: 0 }]),
  prismist: device('prismist', [{}, { freeze: 1 }, { freeze: 0 }]),
  highmist: device('highmist', [{ limit: 0 }, { freeze: 1 }, { freeze: 0 }]),
  frosthold: device('frosthold', [{}, { auto: 0 }, { auto: 1 }]),
  BLKH0LE: hole,
  'Hold capture': reverb('audioIRHold'),
  'Spectral freeze': reverb('audioIRFreeze'),
}
const level = x => db(rms(x))
/** The largest move from one sample to the next. */
function step(x) {
  let most = 0
  for (let i = 1; i < x.length; i++) most = Math.max(most, Math.abs(x[i] - x[i - 1]))
  return most
}

/** The loudest whole frequency near 440 Hz. */
function pitch(x, rate) {
  let best = 0, found = 0
  for (let hz = 395; hz <= 485; hz++) {
    let a = 0, b = 0
    for (let i = 0; i < rate; i++) {
      const weight = x[i] * (1 - Math.cos(2 * Math.PI * i / rate))
      a += weight * Math.cos(2 * Math.PI * hz * i / rate)
      b += weight * Math.sin(2 * Math.PI * hz * i / rate)
    }
    if (a * a + b * b > best) [best, found] = [a * a + b * b, hz]
  }
  return found
}

/** Play a tone, hold it and let the song go on in silence. */
async function holdTone(open, song, rate = 48000) {
  const ctx = openOutput(song, rate), unit = await open(ctx, false, 'Wf33')
  unit.play(4.5, 440)
  unit.hold(true)
  unit.play(1.5)
  const heard = unit.play(2)
  unit.close()
  return { heard, before: level(heard) }
}

for (const [name, open] of Object.entries(devices)) {
  test(name + ' goes on with the same held sound in the next output', async () => {
    const song = {}, { heard, before } = await holdTone(open, song)
    assert.ok(before > -45, 'held ' + before)
    const own = pitch(heard, 48000)
    // The same rate again, as for Pause or another buffer size, and then other rates.
    for (const rate of [48000, 44100, 96000, 48000]) {
      const unit = await open(openOutput(song, rate), true, 'Wf33')
      const now = (unit.play(.5), unit.play(2)), later = unit.play(2)
      unit.close()
      assert.ok(Math.abs(level(now) - before) < 1.5, `${rate} Hz: ${level(now)} dB, was ${before}`)
      assert.ok(Math.abs(level(later) - before) < 1.5, `${rate} Hz later: ${level(later)} dB, was ${before}`)
      // Spectral freeze plays the bins of 2048 samples on both sides of the tone. They take
      // turns as the louder one, and each rate has others.
      const [hz, apart] = name === 'Spectral freeze' ? [440, rate / 2048] : [own, 3]
      assert.ok(Math.abs(pitch(now, rate) - hz) <= apart, `${rate} Hz: ${pitch(now, rate)}, was ${own}`)
    }
    // Two songs never share a sound.
    const other = await open(openOutput({}, 48000), true, 'Wf33')
    assert.ok(level(other.play(2)) < -90)
  })

  // A page that closes before the disk has the song packs the samples itself and writes
  // everything else about a recording as JSON.
  test(name + ' goes on from the copy that a closing page leaves', async () => {
    const song = {}, { before } = await holdTone(open, song), heard = []
    const copy = new Map(Array.from(m.shelf.heldSounds(song), ([key, { parts, ...rest }]) =>
      [key, { ...JSON.parse(JSON.stringify(rest)), parts }]))
    const reloaded = {}
    m.shelf.restoreHeldSounds(reloaded, copy)
    for (const scene of [song, reloaded]) {
      const unit = await open(openOutput(scene, 48000), true, 'Wf33')
      unit.play(.5)
      heard.push(level(unit.play(2)))
      unit.close()
    }
    assert.ok(Math.abs(heard[1] - before) < 1.5, `${heard[1]} dB, was ${before}`)
    assert.ok(Math.abs(heard[1] - heard[0]) < .01, `${heard[1]} dB, without a reload ${heard[0]}`)
  })

  test(name + ' forgets its sound once the hold is off', async () => {
    const song = {}
    await holdTone(open, song)
    const released = await open(openOutput(song, 48000), false, 'Wf33')
    released.play(.5)
    released.close()
    const again = await open(openOutput(song, 48000), true, 'Wf33')
    assert.ok(level(again.play(3)) < -90)
  })

  // Undo puts the recording back on the shelf while the same processor plays on. It has to
  // take that one, not hold what it hears at this moment.
  test(name + ' plays its held sound again when Undo brings it back', async () => {
    const song = {}, ctx = openOutput(song, 48000), unit = await open(ctx, false, 'Wf33')
    unit.play(4.5, 440)
    unit.hold(true)
    unit.play(1.5)
    const heard = unit.play(2), before = level(heard)
    const original = m.shelf.heldSounds(song)
    assert.ok(original?.size)
    unit.hold(false)
    const live = unit.play(4.5, 470)
    m.shelf.restoreHeldSounds(song, original)
    // The audio thread does not wait for the host. A block runs after each message.
    const between = []
    ctx.received = () => between.push(...ctx.play(128 / 48000, 470))
    // The transport updates a device on every tick. A captured room can wait for the next one.
    unit.hold(true)
    ctx.received = undefined
    const seam = [...between, ...unit.play(.5, 470)]
    unit.hold(true)
    unit.play(1)
    const again = unit.play(2)
    // No click where the old sound comes in. Hold capture crossfades convolvers, which are
    // only stand-ins here.
    if (name !== 'Hold capture')
      assert.ok(step([live.at(-1), ...seam]) < 4 * Math.max(step(live), step(again)), 'step ' + step([live.at(-1), ...seam]))
    assert.ok(Math.abs(level(again) - before) < 1.5, `${level(again)} dB, was ${before}`)
    assert.ok(Math.abs(pitch(again, 48000) - pitch(heard, 48000)) <= 3, `${pitch(again, 48000)} Hz, was ${pitch(heard, 48000)}`)
    assert.equal(m.shelf.heldSounds(song), original)
    unit.close()
  })

  test(name + ' begins an export with what it holds, in one file only', async () => {
    const song = {}, copy = {}, { before } = await holdTone(open, song)
    m.shelf.copyHeldSounds(song, copy)
    const file = async passing => {
      const unit = await open(openOutput(copy, 48000, { offline: true, passing }), true, 'Wf33')
      // Another tone than the held one comes in.
      unit.play(.5, 470)
      const heard = unit.play(2, 470)
      if (name === 'Hold capture') assert.ok(Math.abs(pitch(heard, 48000) - 440) <= 3)
      return level(heard)
    }
    assert.ok(Math.abs(await file() - before) < 1.5)
    // The file of another strip. What passes through has to stay out of a closed device. But
    // it goes through a captured room, which makes no sound by itself.
    const other = await file(strip => strip === 'Wf33')
    assert.ok(name === 'Hold capture' ? Math.abs(other - before) < 1.5 : other < -90, 'other file ' + other)
    // No file changes what the next one begins with.
    assert.ok(Math.abs(await file() - before) < 1.5)
    // The hold can be released while nothing plays. An export then begins like a new song.
    const plain = await open(openOutput(copy, 48000, { offline: true }), false, 'Wf33')
    const fresh = await open(openOutput({}, 48000, { offline: true }), false, 'Wf33')
    assert.deepEqual(plain.play(1), fresh.play(1))
  })
}

/** Two devices of a kind in one song, as its strips mount them: the first one and a further
 * copy. Each plays in an output of its own here, as only one worklet runs in each. */
function pair(name, song, places) {
  const studio = { BLKH0LE: 'BLKH0LE', 'Hold capture': 'Reverb', 'Spectral freeze': 'Reverb' }[name]
  const latch = name === 'Hold capture' ? 'audioIRHold' : name === 'BLKH0LE' ? 'audioHoleHold' : 'audioIRFreeze'
  const [id, dials] = {
    sluice: ['sluice', [{ chance: 0 }, { lock: 1 }, { lock: 0 }]], riffle: ['rifflelive', [{}, { lock: 1 }, { lock: 0 }]],
    prismist: ['prismist', [{}, { freeze: 1 }, { freeze: 0 }]], highmist: ['highmist', [{ limit: 0 }, { freeze: 1 }, { freeze: 0 }]],
    frosthold: ['frosthold', [{}, { auto: 0 }, { auto: 1 }]],
  }[name] ?? []
  const held = [false, false]
  const slot = index => studio ? studioCopy(index) : {
    ...m.bank.fresh(id), on: true, level: 100, strip: places[index], index,
    patch: { ...defaults(m[id].device), ...dials[0], ...dials[held[index] ? 1 : 2] },
  }
  function studioCopy(index) {
    const copy = m.copies.newNative(places[index], index, studio), keys = m.inserts.deviceKeys(places[index])
    const set = studio === 'Reverb' ? { audioReverbMix: 100, audioIRMode: 2 } : { audioHoleMix: 100, audioHolePre: 0 }
    for (const [key, value] of Object.entries({ ...set, [latch]: +held[index] })) copy.patch[keys[key]] = value
    return copy
  }
  const rack = () => studio ? {} : { [id]: slot(0) }
  const copies = () => ({ 'copy:1': studio ? slot(1) : { module: id, ...slot(1) } })
  return {
    /** Open the output of a Play, or one of an export, for the first device or its copy. */
    async open(index, on, rate = 48000, options) {
      held[index] = on
      const ctx = openOutput(song, rate, options)
      const processors = new m.strips.StripProcessors(rack, () => ({ root: 110, tempo }), () => song, copies)
      const clock = processors.clock(ctx), gorge = ctx.createBuffer(2, 64, rate)
      clock.update({}, 110, tempo)
      clock.begin(0)
      // The first Studio effect of a strip sits in the strip's own path.
      const unit = studio && !index
        ? await { BLKH0LE: hole, Reverb: reverb(latch) }[studio](ctx, on, places[0])
        : processors.order[places[index]].find(({ key }) => key === (index ? 'copy:1' : 'constellation:' + id))
          .create(ctx.createGain(), undefined, { gorge, rooms: new Map(), read: async () => gorge })
      const mounted = unit.hold ? undefined : unit
      mounted?.update(true)
      await mounted?.ready
      let step = 0
      return {
        play(seconds, hz) {
          const heard = ctx.play(seconds, hz, time => {
            for (; step * sixteenth < time + .1; step++)
              clock.pulse({ step, time: step * sixteenth, seconds: sixteenth, barSteps: 16, swing: 0, root: 110 }, {}, time)
          })
          if (name !== 'Hold capture') return heard
          const room = ctx.convolvers.findLast(node => node.normalize === false && node.buffer)?.buffer.getChannelData(0)
          return heard.map((_, i) => room ? room[i % room.length] : 0)
        },
        hold(on) {
          held[index] = on
          if (!mounted) return unit.hold(on)
          mounted.update(true)
          clock.update({}, 110, tempo)
        },
        close: () => unit.close(),
      }
    },
  }
}
for (const name of Object.keys(devices).filter(name => !['pin', 'riffle step'].includes(name)))
  for (const [where, places] of [['one strip', ['Wf33', 'Wf33']], ['two strips', ['Wf33', 'Falls']]])
    // The strip matters to both banks in the same way for all their effects.
    if (where === 'one strip' || ['highmist', 'BLKH0LE'].includes(name)) test(`two of a kind on ${where} each keep what they hold: ${name}`, async () => {
      const song = {}, two = pair(name, song, places), tones = [440, 400]
      const before = []
      for (const [i, hz] of tones.entries()) {
        const unit = await two.open(i, false)
        unit.play(4.5, hz)
        unit.hold(true)
        unit.play(1.5)
        before[i] = unit.play(2)
        assert.ok(level(before[i]) > -45, 'held ' + level(before[i]))
        unit.close()
      }
      /** Both go on with their own sound, each at its own level and pitch. */
      const each = async (song, options) => {
        for (const i of [0, 1]) {
          const unit = await pairOf(song).open(i, true, 48000, options)
          unit.play(.5)
          const now = unit.play(2)
          assert.ok(Math.abs(level(now) - level(before[i])) < 1.5, `${i}: ${level(now)} dB, was ${level(before[i])}`)
          assert.ok(Math.abs(pitch(now, 48000) - pitch(before[i], 48000)) <= 4, `${i}: ${pitch(now, 48000)}, was ${pitch(before[i], 48000)}`)
          unit.close()
        }
      }
      const pairOf = song => pair(name, song, places)
      assert.ok(Math.abs(pitch(before[0], 48000) - pitch(before[1], 48000)) > 10, 'they differ')
      await each(song)
      // An export begins with both.
      const copy = {}
      m.shelf.copyHeldSounds(song, copy)
      await each(copy, { offline: true })
      // One lets go and the other one holds on.
      const free = await two.open(1, false)
      free.play(.5)
      free.close()
      const first = await two.open(0, true)
      first.play(.5)
      assert.ok(Math.abs(level(first.play(2)) - level(before[0])) < 1.5, 'the first one holds on')
      assert.ok(level((await two.open(1, true)).play(1)) < -90, 'the copy let go')
    })

test('Hold capture stays closed to what plays after Play, and a new hold takes the newest room', async () => {
  const song = {}, open = devices['Hold capture']
  await holdTone(open, song)
  const unit = await open(openOutput(song, 44100), true, 'Wf33')
  assert.ok(Math.abs(pitch(unit.play(2, 470), 44100) - 440) <= 3)
  // Released, it listens again. The next hold keeps that, also for the next output.
  unit.hold(false)
  unit.play(1.5, 470)
  unit.hold(true)
  unit.close()
  const next = await open(openOutput(song, 48000), true, 'Wf33')
  assert.ok(Math.abs(pitch(next.play(2), 48000) - 470) <= 3)
})

test('Evolving IR on Off ends what the Reverb holds', async () => {
  for (const latch of ['audioIRHold', 'audioIRFreeze']) {
    const song = {}
    await holdTone(reverb(latch), song)
    const off = await reverb(latch, 0)(openOutput(song, 48000), true, 'Wf33')
    off.close()
    const again = await reverb(latch)(openOutput(song, 48000), true, 'Wf33')
    assert.ok(level(again.play(2)) < -90)
  }
})

test('Spectral freeze is kept again after a release that was still fading', async () => {
  const song = {}, open = devices['Spectral freeze'], { before } = await holdTone(open, song)
  const unit = await open(openOutput(song, 48000), true, 'Wf33')
  unit.play(1)
  unit.hold(false)
  // The fade takes a tenth of a second. Within it the old sound freezes again.
  unit.play(.01)
  unit.hold(true)
  assert.ok(Math.abs(level((unit.play(.5), unit.play(2))) - before) < 1.5)
  unit.close()
  const next = await open(openOutput(song, 48000), true, 'Wf33')
  assert.ok(Math.abs(level((next.play(.5), next.play(2))) - before) < 1.5)
})

test('a live room that arrives after Undo does not replace the restored one', async () => {
  const song = {}, ctx = openOutput(song, 48000), unit = await devices['Hold capture'](ctx, false, 'Wf33')
  const { postMessage } = ctx.nextPort
  let late
  ctx.nextPort.postMessage = data => { late = structuredClone(data); postMessage(data) }
  unit.play(4.5, 440)
  unit.hold(true)
  const before = pitch((unit.play(1.5), unit.play(2)), 48000)
  const original = m.shelf.heldSounds(song)
  unit.hold(false)
  unit.play(4.5, 470)
  m.shelf.restoreHeldSounds(song, original)
  unit.hold(true)
  postMessage(late)
  // The transport updates a device on every tick, and the room waits for the next one.
  unit.play(.5, 470)
  unit.hold(true)
  assert.ok(Math.abs(pitch((unit.play(1.5), unit.play(2)), 48000) - before) <= 3)
  assert.equal(m.shelf.heldSounds(song), original)
  // The next release captures live rooms again.
  unit.hold(false)
  assert.ok(Math.abs(pitch((unit.play(4.5, 470), unit.play(2, 470)), 48000) - 470) <= 3)
  unit.close()
})

test('the Reverb keeps and sends nothing without a song, as in the simulator', async () => {
  for (const latch of ['Hold capture', 'Spectral freeze']) {
    const scene = openOutput(undefined, 48000), sent = []
    const unit = await devices[latch](scene, false, 'Falls'), { postMessage } = scene.nextPort
    scene.nextPort.postMessage = data => { sent.push(data); postMessage(data) }
    unit.play(1, 440)
    unit.hold(true)
    assert.ok(level((unit.play(1), unit.play(1))) > -20)
    // Only the captured rooms, each half second.
    assert.deepEqual(sent.map(Array.isArray), [true, true])
    unit.close()
    const next = await devices[latch](openOutput(undefined, 48000), true, 'Falls')
    assert.ok(level(next.play(2)) < -90)
  }
})

test('a held sound keeps its high end at another sample rate', () => {
  const sine = (hz, rate) => Float32Array.from({ length: rate }, (_, i) => Math.sin(2 * Math.PI * hz * i / rate))
  for (const [from, to] of [[48000, 44100], [44100, 48000], [48000, 96000], [96000, 44100]])
    for (const hz of [100, 5000, 15000, 18000]) {
      const [part] = m.shelf.atRate({ rate: from, parts: [sine(hz, from)] }, to), exact = sine(hz, to)
      assert.equal(part.length, to)
      // Both ends lack neighbours, so leave out a millisecond there.
      const edge = to / 1000, error = part.map((x, i) => x - exact[i]).subarray(edge, -edge)
      assert.ok(level(error) < -55, `${hz} Hz from ${from} to ${to}: ${level(error)}`)
    }
  // What the lower rate has no room for must not fold back into the sound.
  const [low] = m.shelf.atRate({ rate: 96000, parts: [sine(30000, 96000)] }, 44100)
  assert.ok(level(low.subarray(44, -44)) < -50)
  const own = [new Float32Array(8)]
  assert.equal(m.shelf.atRate({ rate: 48000, parts: own }, 48000), own)
})

/** Hold or Freeze is on, and the device has no recording yet. The strip hears nothing for
 * six seconds, as on a stopped desk or behind a mute. Then a key is struck, or the mute
 * goes. In the song, and so in an export, silence is a recording like any other. */
async function firstSound(id, hold) {
  const open = async (song, options) => {
    const ctx = openOutput(song, 48000, options), { device } = m[id]
    const unit = device.create(ctx, ctx.createGain(), 'Wf33')
    unit.update({ ...defaults(device), ...hold }, 110, tempo)
    await unit.ready
    return { ctx, unit }
  }
  for (const muted of [false, true]) {
    const song = {}, { ctx, unit } = await open(song)
    unit.hear(Infinity)
    ctx.play(6)
    assert.equal(m.shelf.heldSounds(song), undefined, 'no silence on the shelf')
    assert.equal(m.shelf.finishHeldCopy(song, {}), undefined, 'an export has nothing to wait for')
    if (muted) {
      unit.inputResumed?.()
      unit.hear(ctx.currentTime)
    }
    ctx.play(6, 440)
    const heard = level(ctx.play(2))
    assert.ok(heard > -45, `${muted ? 'after the mute' : 'after the key'}: ${heard} dB`)
    assert.equal(m.shelf.heldSounds(song).size, 1)
    unit.close()
  }
  for (const offline of [false, true]) {
    const song = {}, { ctx, unit } = await open(song, { offline })
    unit.hear(0)
    ctx.play(6)
    assert.equal(!!m.shelf.heldSounds(song)?.size, !offline)
    assert.ok(level(ctx.play(2, 440)) < -90)
    unit.close()
  }
}
test('Riffle pins no silence from before the song, but the silence of the song', () => firstSound('rifflelive', { lock: 1 }))
test('Prismist freezes no silence from before the song, but the silence of the song', () => firstSound('prismist', { freeze: 1 }))

test('Riffle goes on at the same place in the bar', async () => {
  // A burst on the first sixteenth of the page. It has to come back on that step, also
  // if the song resumes in the middle of the bar.
  const song = {}, open = devices.riffle, ctx = openOutput(song, 48000), unit = await open(ctx, false, 'Wf33')
  for (let beat = 0; beat < 8; beat++) { unit.play(sixteenth, 440); unit.play(2 - sixteenth) }
  unit.hold(true)
  unit.play(2)
  unit.close()
  const { device: riffle } = m.rifflelive, places = []
  for (const first of [0, 5]) {
    const ctx = openOutput(song, 48000), patch = { ...defaults(riffle), lock: 1 }
    const unit = riffle.create(ctx, ctx.createGain(), 'Wf33')
    unit.update(patch, 110, tempo)
    await unit.ready
    let step = first
    const heard = ctx.play(4, 0, time => {
      for (; (step - first) * sixteenth < time + .1; step++)
        unit.pulse(patch, { step, time: (step - first) * sixteenth, seconds: sixteenth, barSteps: 16, swing: 0, root: 110 })
    })
    const loud = Array.from({ length: 32 }, (_, i) => level(heard.subarray(6000 * i + 600, 6000 * i + 5400)))
    places.push(loud.flatMap((x, i) => x > -30 ? (i + first) % 16 : []).sort((a, b) => a - b).join())
  }
  assert.equal(places[0].split(',')[0], '0')
  assert.equal(places[1], places[0])
})

test('BLKH0LE restores a freeze after Mix rests the tank within one file only', async () => {
  for (const offline of [false, true]) {
    const song = {}
    const ctx = openOutput(song, 48000, { offline })
    const markers = []
    const create = ctx.createConstantSource
    ctx.createConstantSource = () => {
      const node = create()
      node.stop = at => { if (at) markers.push({ node, at }) }
      return node
    }
    const unit = m.hole.blkholeInsert(ctx.createGain(), 'Wf33')
    const update = async (audioHoleHold, audioHoleMix) => {
      unit.update({ ...m.design.blkhole.defaults, audioHoleBypass: 0, audioHolePre: 0, audioHoleHold, audioHoleMix }, true)
      await unit.ready
    }
    await update(0, 100)
    ctx.play(4.5, 440)
    await update(1, 100)
    assert.ok(rms(ctx.play(2)) > .01)
    const before = ctx.unit
    await update(1, 0)
    ctx.play(.25)
    for (const { node, at } of markers) if (ctx.currentTime >= at) node.onended?.()
    await update(1, 100)
    assert.notEqual(before, ctx.unit)
    assert.ok(rms(ctx.play(2)) > .01)
    unit.close()
    assert.equal(!!m.shelf.heldSounds(song), !offline)
  }
})

test('BLKH0LE keeps a quick Freeze through shutdown and replaces the early copy once settled', async () => {
  for (const rate of [44100, 48000, 96000]) for (const stop of [0, .12, .32]) {
    const song = {}, ctx = openOutput(song, rate), unit = await hole(ctx, false, 'Wf33')
    unit.play(.5, 440)
    const { postMessage } = ctx.nextPort, queued = []
    ctx.nextPort.postMessage = message => queued.push(structuredClone(message))
    unit.hold(true)
    unit.play(stop)
    unit.close()
    const captures = queued.filter(message => message?.parts).map(message => message.parts)
    assert.equal(captures.length, stop < .25 ? 1 : 2, [rate, stop].join(' '))
    // A callback already sent by the processor can arrive after the output closes.
    for (const message of queued) postMessage(message)
    const stored = m.shelf.heldSounds(song)?.get('BLKH0LE Wf33')
    assert.ok(stored)
    assert.deepEqual(stored.parts, captures.at(-1))
    const again = await hole(openOutput(song, rate), true, 'Wf33')
    assert.ok(level(again.play(.25)) > -45)
    again.close()
  }
})

// Keep the transfer and its message order, but choose when the host sees it.
function delayPrism(ctx) {
  const port = ctx.nextPort, send = port.postMessage, queued = []
  port.postMessage = (data, transfer = []) => {
    if (data?.reserve) return send(data)
    queued.push(structuredClone(data, { transfer }))
  }
  return () => {
    assert.ok(queued.length > 0)
    send(queued.shift())
  }
}

function copyFreeze(song, signal) {
  const copy = {}
  m.shelf.copyHeldSounds(song, copy)
  return { copy, ready: m.shelf.finishHeldCopy(song, copy, signal) }
}

const prismSound = song => m.shelf.heldSounds(song)?.get('prismist')
const largePrism = device('prismist', [{ size: 3 }, { freeze: 1 }, { freeze: 0 }])

test('Prismist keeps playing while a single allocation request is delayed across retirement', async () => {
  const rate = 96000, song = {}, ctx = openOutput(song, rate)
  const unit = await devices.prismist(ctx, false, 'Wf33')
  unit.play(5.5, 440)
  const port = ctx.nextPort, send = port.postMessage, queue = []
  port.postMessage = (data, transfer = []) => queue.push(structuredClone(data, { transfer }))
  unit.hold(true)
  assert.ok(rms(unit.play(.25)) > .01)
  assert.equal(queue.length, 1)
  assert.ok(queue[0].reserve > 1_900_000)
  const copy = copyFreeze(song)
  unit.close()
  assert.equal(queue.length, 2)
  send(queue[0])
  assert.equal(prismSound(song), undefined)
  send(queue[1])
  await copy.ready
  const recording = prismSound(song)
  assert.equal(recording, prismSound(copy.copy))
  assert.equal(recording.parts[0].length, queue[0].reserve)
  assert.ok(rms(recording.parts[0]) > .01)
})

test('Prismist stops with its cause if the host cannot transfer its destination, and a pending export fails', async t => {
  const song = {}, ctx = openOutput(song, 48000), faults = []
  t.after(m.kernel.onAudioKernelFailure(error => faults.push(error)))
  const unit = await devices.prismist(ctx, false, 'Wf33')
  const port = ctx.nextPort, receive = port.onmessage
  port.onmessage = event => {
    if (event.data?.storage) throw Error('transfer refused')
    receive(event)
  }
  unit.play(1.6, 440)
  unit.hold(true)
  const copy = copyFreeze(song)
  const rejected = assert.rejects(copy.ready, /Freeze changed/)
  unit.play(.2)
  await rejected
  assert.equal(prismSound(copy.copy), undefined)
  assert.equal(faults.length, 1)
  assert.match(faults[0].message, /Prismist.*could not keep the frozen sound/)
  assert.match(faults[0].cause.message, /transfer refused/)
  // The frozen ring may not go on under dials that no longer reach it.
  assert.equal(rms(unit.play(.25)), 0)
  unit.hold(false)
  assert.equal(rms(unit.play(.25, 440)), 0)
  unit.close()
  // The next output starts afresh.
  const next = await devices.prismist(openOutput(song, 48000), false, 'Wf33')
  assert.ok(rms(next.play(4.5, 440)) > 0)
  next.close()
  assert.equal(faults.length, 1)
})

test('Prismist stops with its cause if the host cannot read the ring it hands over', async t => {
  const ctx = openOutput({}, 48000), faults = []
  t.after(m.kernel.onAudioKernelFailure(error => faults.push(error)))
  const unit = await devices.prismist(ctx, false, 'Wf33')
  unit.play(1.6, 440)
  unit.hold(true)
  // The first Freeze of this output is generation 1. Its ring begins at `first`.
  ctx.worklet.port.onmessage({ data: { size: 1024, first: 0, length: 2048, parts: [], generation: 1 } })
  assert.equal(faults.length, 1)
  assert.match(faults[0].message, /Prismist.*could not keep the frozen sound/)
  assert.equal(rms(unit.play(.25)), 0)
  unit.close()
})

// The graph goes on without a processor that crashed, and the render still resolves.
for (const id of ['opalfall', 'prismist', 'icesieve', 'frosthold', 'highmist', 'sluice', 'rifflelive', 'bentreed', 'cavern',
  'fourotters', 'mangrove', 'spillway', 'sprayglass', 'threeweirs', 'wildrice']) test(id + ' makes an export void when it stops on the way', async () => {
  const rack = m[id].device, ctx = openOutput(undefined, 48000, { offline: true })
  const unit = rack.create(ctx, ctx.createGain())
  unit.update(defaults(rack), 110, tempo)
  await unit.ready
  m.render.checkAudioRender(ctx)
  ctx.worklet.onprocessorerror()
  assert.throws(() => m.render.checkAudioRender(ctx), { message: rack.title + ' stopped during export' })
  unit.close()
})

test('a late Prismist storage reply cannot supply a different Freeze', async () => {
  const rate = 48000, song = {}, ctx = openOutput(song, rate)
  const unit = await devices.prismist(ctx, false, 'Wf33')
  const port = ctx.nextPort, receive = port.onmessage, replies = []
  port.onmessage = event => event.data?.storage ? replies.push(event) : receive(event)
  unit.play(1.6, 440)
  unit.hold(true)
  unit.play(.2)
  unit.hold(false)
  unit.play(1.6, 660)
  unit.hold(true)
  unit.play(.2)
  assert.equal(replies.length, 2)
  receive(replies[0])
  unit.play(.2)
  assert.equal(prismSound(song), undefined)
  assert.equal(replies.length, 2)
  receive(replies[1])
  unit.play(.2)
  assert.equal(replies[1].data.storage.byteLength, 0)
  assert.ok(prismSound(song).parts[0].length > 0)
  unit.close()
})

test('Prismist hands an early Freeze to both orders of replacement and to exports during the move', async () => {
  for (const first of ['open', 'close', 'two replacements']) {
    const song = {}, ctx = openOutput(song, 48000)
    const old = await devices.prismist(ctx, false, 'Wf33')
    old.play(1.6, 440)
    const deliver = delayPrism(ctx)
    old.hold(true)
    if (first !== 'close') old.play(512 / 48000)
    const early = copyFreeze(song)
    assert.ok(early.ready)
    let next
    if (first !== 'close') next = await largePrism(openOutput(song, 48000), true, 'Wf33')
    old.close()
    if (first === 'two replacements') {
      next.close()
      next = undefined
    }
    const retiring = copyFreeze(song)
    assert.ok(retiring.ready)
    const opening = next ?? largePrism(openOutput(song, 48000), true, 'Wf33')
    assert.equal(prismSound(song), undefined)
    deliver()
    await Promise.all([early.ready, retiring.ready])
    const restored = await opening
    restored.play(.5)
    assert.ok(rms(restored.play(.6)) > .01, first)
    restored.close()
    const original = prismSound(song)
    assert.equal(original.size, 1024)
    for (const { copy } of [early, retiring]) {
      assert.equal(prismSound(copy), original)
      const file = await devices.prismist(openOutput(copy, 48000, { offline: true }), true, 'Wf33')
      file.play(.5)
      assert.ok(rms(file.play(.6)) > .01)
      file.close()
    }
  }
})

test('Prismist refits the same recording during and after capture without recapturing silence', async () => {
  for (const rate of [48000, 96000]) for (const immediate of [false, true]) {
    const song = {}, ctx = openOutput(song, rate)
    const { device } = m.prismist
    const unit = device.create(ctx, ctx.createGain(), 'Wf33')
    const change = (freeze, size) => unit.update({ ...defaults(device), freeze, size }, 110, tempo)
    change(0, 2)
    await unit.ready
    ctx.play(1.6, 440)
    change(1, 2)
    ctx.play(immediate ? 512 / rate : .2)
    assert.equal(!!prismSound(song), !immediate)
    change(1, 3)
    const original = prismSound(song)
    assert.equal(original.size, 1024)
    ctx.play(.5)
    assert.ok(rms(ctx.play(.6)) > .01)
    assert.equal(prismSound(song), original)
    unit.close()
  }
})

test('Undo keeps its recording through both live and retiring Prismist replies', async () => {
  for (const retire of [false, true]) {
    const song = {}, ctx = openOutput(song, 48000)
    const unit = await devices.prismist(ctx, false, 'Wf33')
    unit.play(1.6, 440)
    unit.hold(true)
    unit.play(.2)
    const original = m.shelf.heldSounds(song)
    assert.ok(original)
    const before = pitch(unit.play(1), 48000)
    unit.hold(false)
    unit.play(1.6, 660)
    const deliver = delayPrism(ctx)
    unit.hold(true)
    unit.play(retire ? 512 / 48000 : .2)
    if (retire) unit.close()
    const pending = copyFreeze(song)
    m.shelf.restoreHeldSounds(song, original)
    deliver()
    await assert.rejects(pending.ready, /Freeze changed/)
    if (!retire) {
      unit.hold(true)
      unit.play(.5)
      assert.ok(Math.abs(pitch(unit.play(1), 48000) - before) < 5)
      unit.close()
    }
    assert.equal(m.shelf.heldSounds(song), original)
    assert.equal(prismSound(pending.copy), undefined)
  }
})

test('a slow Prismist port cannot replace a newer window or a second Freeze', async () => {
  const song = {}, ctx = openOutput(song, 48000)
  const old = await devices.prismist(ctx, false, 'Wf33')
  old.play(1.6, 440)
  const deliver = delayPrism(ctx)
  old.hold(true)
  old.play(.2)
  old.hold(false)
  old.play(1.6, 660)
  old.hold(true)
  deliver()
  assert.equal(prismSound(song), undefined)
  const next = await largePrism(openOutput(song, 48000), true, 'Wf33')
  old.close()
  next.play(1.6, 470)
  const latest = prismSound(song)
  assert.equal(latest.size, 2048)
  deliver()
  assert.equal(prismSound(song), latest)
  next.close()
})

test('Freeze copies are atomic, cancellable and isolated from unrelated recordings', async () => {
  const song = {}, ctx = openOutput(song, 48000)
  const shelf = id => m.shelf.soundShelf(ctx, id)
  const pcm = value => ({ parts: [Float32Array.of(value)] })
  const record = id => shelf(id).capture(() => assert.fail('only one output'))
  const a = record('prismist'), b = record('copy-1')
  shelf('other').keep(pcm(3))
  const abort = new AbortController()
  const canceled = copyFreeze(song, abort.signal), saved = copyFreeze(song)
  abort.abort()
  await assert.rejects(canceled.ready, { name: 'AbortError' })
  shelf('other').keep(pcm(4))
  b.finish(pcm(2))
  assert.equal(m.shelf.heldSounds(saved.copy).size, 1)
  a.finish(pcm(1))
  await saved.ready
  const read = (copy, name) => m.shelf.heldSounds(copy).get(name).parts[0][0]
  assert.deepEqual(['prismist', 'copy-1', 'other'].map(id => read(saved.copy, id)), [1, 2, 3])
  assert.equal(m.shelf.heldSounds(canceled.copy).size, 1)
  for (const reset of [
    () => shelf('again').drop(),
    () => m.shelf.restoreHeldSounds(song),
    () => m.shelf.retireHeldSounds(song, ['again']),
  ]) {
    const late = record('again'), waiting = copyFreeze(song)
    reset()
    late.finish(pcm(5))
    await assert.rejects(waiting.ready, /Freeze changed/)
    assert.equal(shelf('again').read(), undefined)
  }
})

test('Prismist settles a failed install, a close before launch and a dead retiring port', { timeout: 3000 }, async () => {
  for (const failure of ['install', 'close', 'port']) {
    const song = {}, ctx = openOutput(song, 48000)
    if (failure === 'install') ctx.audioWorklet.addModule = async () => { throw Error('install failure') }
    const { device } = m.prismist
    const unit = device.create(ctx, ctx.createGain(), 'Wf33')
    unit.update({ ...defaults(device), freeze: 1 }, 110, tempo)
    const rejected = assert.rejects(copyFreeze(song).ready, /Freeze changed/)
    if (failure === 'install') await assert.rejects(unit.ready, /install failure/)
    if (failure === 'port') {
      await unit.ready
      ctx.nextPort.postMessage = () => {}
    }
    unit.close()
    if (failure === 'close') await unit.ready
    await rejected
    assert.equal(copyFreeze(song).ready, undefined)
  }
})

test('an export started while the BLKH0LE Freeze is in flight keeps the captured tail', async () => {
  const song = {}, ctx = openOutput(song, 48000), unit = await hole(ctx, false, 'Wf33')
  unit.play(.5, 440)
  const deliver = delayPrism(ctx)
  unit.hold(true)
  const snapshot = copyFreeze(song)
  deliver()
  await snapshot.ready
  const held = m.shelf.heldSounds(song)?.get('BLKH0LE Wf33')
  assert.ok(held)
  assert.equal(m.shelf.heldSounds(snapshot.copy)?.get('BLKH0LE Wf33'), held)
  unit.close()
})

test('an old BLKH0LE reply cannot publish into a second Freeze', async () => {
  const song = {}, ctx = openOutput(song, 48000), unit = await hole(ctx, false, 'Wf33')
  unit.play(.5, 440)
  const deliver = delayPrism(ctx)
  unit.hold(true)
  unit.hold(false)
  unit.play(.25, 220)
  unit.hold(true)
  deliver()
  assert.equal(m.shelf.heldSounds(song)?.has('BLKH0LE Wf33') ?? false, false)
  deliver()
  assert.ok(m.shelf.heldSounds(song)?.has('BLKH0LE Wf33'))
  unit.close()
})

test('editing an already frozen BLKH0LE does not make an export wait for a fresh closing', async () => {
  const song = {}, ctx = openOutput(song, 48000), unit = await hole(ctx, true, 'Wf33')
  unit.hold(true, { audioHoleMix: 75 })
  assert.equal(copyFreeze(song).ready, undefined)
  unit.close()
})

test('BLKH0LE ignores both delayed copies of a replaced Freeze after Undo', async () => {
  for (const retiring of [false, true]) {
    const song = {}, ctx = openOutput(song, 48000), unit = await hole(ctx, false, 'Wf33')
    unit.play(.5, 440)
    unit.hold(true)
    const original = m.shelf.heldSounds(song)
    assert.ok(original?.has('BLKH0LE Wf33'))
    unit.hold(false)
    unit.play(.25, 220)
    const deliver = delayPrism(ctx)
    unit.hold(true)
    unit.play(.32)
    const waiting = assert.rejects(copyFreeze(song).ready, /Freeze changed/)
    if (retiring) unit.close()
    m.shelf.restoreHeldSounds(song, original)
    if (!retiring) unit.hold(true)
    deliver()
    deliver()
    if (retiring) deliver() // close acknowledgement
    await waiting
    assert.equal(m.shelf.heldSounds(song), original)
    if (!retiring) unit.close()
  }
})

test('a refused Prismist recall cannot discard the original recording or stop its sender', async t => {
  const song = {}, ctx = openOutput(song, 48000), faults = []
  t.after(m.kernel.onAudioKernelFailure(error => faults.push(error)))
  const original = await devices.prismist(ctx, false, 'Wf33')
  original.play(1.6, 440)
  const deliver = delayPrism(ctx)
  original.hold(true)
  original.play(.2)
  const file = copyFreeze(song)
  const other = openOutput(song, 48000)
  const receiver = await largePrism(other, true, 'Wf33')
  const port = other.nextPort, receive = port.onmessage
  port.onmessage = event => {
    if (event.data?.held) throw Error('receiver refused')
    receive(event)
  }
  deliver()
  await file.ready
  const stored = prismSound(song)
  assert.ok(stored, 'the song must keep the recording')
  assert.equal(stored, prismSound(file.copy))
  assert.equal(faults.length, 1)
  assert.match(faults[0].cause.message, /receiver refused/)
  assert.equal(rms(receiver.play(.5, 440)), 0)
  assert.ok(rms(original.play(.5)) > .01)
  const third = await devices.prismist(openOutput(song, 48000), true, 'Wf33')
  third.play(.5)
  assert.ok(rms(third.play(.6)) > .01)
  original.close()
  receiver.close()
  third.close()
})

test('a broken retiring Prismist port settles a waiting export immediately', async t => {
  const faults = []
  t.after(m.kernel.onAudioKernelFailure(error => faults.push(error)))
  for (const broken of ['request', 'ring']) {
    const song = {}, ctx = openOutput(song, 48000)
    const unit = await devices.prismist(ctx, false, 'Wf33')
    unit.play(1.6, 440)
    delayPrism(ctx)
    unit.hold(true)
    const pending = assert.rejects(copyFreeze(song).ready, /Freeze changed/)
    const port = ctx.worklet.port
    if (broken === 'request') port.postMessage = () => { throw Error('closed port') }
    unit.close()
    if (broken === 'ring') port.onmessage({ data: { size: 1024, first: 0, length: 2048, parts: [], generation: 1 } })
    assert.equal(port.onmessage, null)
    await pending
    assert.equal(prismSound(song), undefined)
  }
  assert.equal(faults.length, 2)
  assert.match(faults[0].cause.message, /closed port/)
})

test('a delayed Highmist Freeze respects both thaw and Undo', async () => {
  for (const action of ['undo', 'thaw', 'refreeze']) {
    const undo = action === 'undo'
    const song = {}, ctx = openOutput(song, 48000)
    const unit = await devices.highmist(ctx, false, 'Wf33')
    unit.play(4.5, 440)
    unit.hold(true)
    unit.play(1.5)
    const original = m.shelf.heldSounds(song)
    assert.ok(original?.has('highmist'))
    unit.hold(false)
    unit.play(4.5, 470)
    const deliver = delayPrism(ctx)
    unit.hold(true)
    unit.play(1.5)
    if (undo) m.shelf.restoreHeldSounds(song, original)
    unit.hold(undo)
    if (action === 'refreeze') unit.hold(true)
    deliver()
    if (undo) assert.ok(m.shelf.heldSounds(song) === original)
    else assert.ok(!m.shelf.heldSounds(song)?.has('highmist'))
    unit.close()
  }
})

test('a broken BLKH0LE close request releases the pending Freeze immediately', async t => {
  const song = {}, ctx = openOutput(song, 48000), faults = []
  t.after(m.kernel.onAudioKernelFailure(error => faults.push(error)))
  const unit = await hole(ctx, false, 'Wf33')
  unit.play(.5, 440)
  delayPrism(ctx)
  unit.hold(true)
  const pending = assert.rejects(copyFreeze(song).ready, /Freeze changed/)
  const port = ctx.worklet.port
  port.postMessage = () => { throw Error('closed port') }
  unit.close()
  assert.equal(port.onmessage, null)
  await pending
  assert.equal(faults.length, 1)
  assert.match(faults[0].cause.message, /closed port/)
})
