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
    const inside = { postMessage: data => outside.onmessage?.({ data: structuredClone(data) }) }
    const outside = { close() {}, postMessage: data => inside.onmessage?.({ data: structuredClone(data) }) }
    ctx.nextPort = inside
    ctx.enter()
    ctx.unit = new (ctx.processors.get(name))(structuredClone(options))
    Object.assign(this, ctx.createGain(), { port: outside })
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
  return { play: ctx.play, hold: on => unit.update(frame(on), true), close: () => unit.close() }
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

  test(name + ' forgets its sound once the hold is off', async () => {
    const song = {}
    await holdTone(open, song)
    const released = await open(openOutput(song, 48000), false, 'Wf33')
    released.play(.5)
    released.close()
    const again = await open(openOutput(song, 48000), true, 'Wf33')
    assert.ok(level(again.play(3)) < -90)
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

test('BLKH0LE starts again with the sound of the one that History brought back', async () => {
  const song = {}, name = 'BLKH0LE Wf33'
  const frame = on => ({ ...m.design.blkhole.defaults, audioHoleBypass: 0, audioHoleMix: 100, audioHolePre: 0, audioHoleHold: +on })
  const { before } = await holdTone(hole, song)
  const devices = m.shelf.devicesOf(song), sounds = m.shelf.heldSounds(song)
  // Another one on this strip, which freezes as History goes back to the first.
  m.shelf.retireHeldSounds(song, [name])
  const ctx = openOutput(song, 48000), unit = m.hole.blkholeInsert(ctx.createGain(), 'Wf33')
  unit.update(frame(false), true)
  await unit.ready
  ctx.play(2, 400)
  unit.update(frame(true), true)
  m.shelf.restoreDevices(song, devices)
  m.shelf.restoreHeldSounds(song, sounds)
  ctx.play(1)
  assert.equal(m.shelf.heldSounds(song), sounds, 'its own freeze comes too late')
  // The start of an output needs no fade, so this mutes and opens the strip at once.
  ctx.currentTime = 0
  unit.silence()
  unit.update(frame(true), true)
  await unit.ready
  const heard = ctx.play(2)
  assert.ok(Math.abs(pitch(heard, 48000) - 440) < 3, 'not the 400 Hz of the other one')
  assert.ok(Math.abs(level(heard) - before) < 3)
  unit.close()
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
    const captures = queued.filter(Array.isArray)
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
