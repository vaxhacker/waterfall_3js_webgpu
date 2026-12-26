// Optional listening material. Run with a destination folder outside the
// checkout. No recordings, downloads or site build.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const seconds = 24, rate = 48000, frames = rate * seconds
const turn = 2 * Math.PI
// Clockwise around the room, in a WAV whose channels are FL FR BL BR.
const corner = [0, 1, 3, 2]

/** A damped, moving resonator. Let its end fall across the loop seam. */
function room(seed) {
  const dry = new Float32Array(4 * frames)
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const between = (low, high) => low + (high - low) * random()
  function ring(at, position, hz, level, decay, { glide = 0, travel = 0, attack = .001, bend = 0, hiss = 0, back = false } = {}) {
    const length = Math.ceil(7 * decay * rate)
    const begin = Math.floor(at * rate) + frames
    const change = Math.exp(-4 / (rate * decay))
    const loss = Math.exp(-1 / (rate * decay))
    const rise = Math.exp(-1 / (rate * attack))
    const ratio = between(1.23, 2.57)
    let phase = 0, slope = glide, strength = level, start = 1, air = 0
    for (let i = 0; i < length; i++) {
      phase += turn * hz * (1 + slope) / rate
      slope *= change
      if (hiss) air += .53 * (random() * 2 - 1 - air)
      const tone = Math.sin(phase + bend * Math.sin(phase * ratio))
      const v = strength * (1 - start) * (tone + hiss * air)
      strength *= loss
      start *= rise
      const pan = position + travel * i / length
      const side = Math.floor(pan), angle = (pan - side) * Math.PI / 2
      const frame = 4 * ((begin + (back ? -i : i)) % frames)
      dry[frame + corner[side & 3]] += v * Math.cos(angle)
      dry[frame + corner[(side + 1) & 3]] += v * Math.sin(angle)
    }
  }
  return { dry, random, between, ring }
}

function glassRain() {
  const { dry, random, between, ring } = room(19431)
  // The spray makes two circuits. Larger drops trail it, with a second
  // higher resonance as the air pocket closes.
  for (let i = 0; i < 1560; i++) {
    const t = seconds * random(), near = random() ** 6
    const place = t / 3 + between(-1, 1) * (1.6 - near)
    const hz = between(2300, 5600) * (1 - .87 * near)
    const level = (.017 + .165 * near) * (.64 + .35 * Math.sin(turn * t / 8))
    const life = .003 + .07 * near * random()
    ring(t, place, hz, level, life, { glide: -.22, hiss: .87, attack: .00035, travel: .37 })
    if (near > .65) ring(t + .007, place + .12, hz * 2.18, level * .37, life * 1.9, { glide: -.08, bend: .19 })
  }
  // Soft clusters of very small impacts make up a continuous rear wash.
  for (let i = 0; i < 480; i++) {
    const t = random() * seconds
    ring(t, t / 3 + 2 + between(-.5, .5), between(900, 5700), between(.003, .012), between(.012, .09),
      { glide: .4, hiss: 2, attack: .012, travel: -.9 })
  }
  for (let i = 0; i < 85; i++) {
    const t = random() * seconds
    ring(t, t / 3 - .5, between(78, 225), between(.035, .12), .064, { glide: .42, hiss: .25 })
  }
  return dry
}

function deepVent() {
  const { dry, random, between, ring } = room(7261)
  // Slow pressure surges pass under a bow scraping the lip of a pipe.
  // Reverse some resonances so they swell into the air bursts.
  for (let i = 0; i < 23; i++) {
    const t = i + random(), place = 3 - t / 5
    const hz = between(49, 68)
    ring(t, place, hz, .21, 1.28, { glide: .28, travel: -2.9, attack: .22, bend: .28 })
    for (const mode of [2.13, 4.58, 7.91, 13.4]) {
      ring(t, place + mode, hz * mode, .16 / mode ** .6, between(.22, 1.1),
        { glide: between(-.16, .18), travel: 3.7, attack: .085, bend: .5, back: random() > .5 })
    }
    for (let j = 0; j < 19; j++) {
      ring(t + .24 * random() ** 2, place + .33 * random(), between(170, 1700), between(.003, .028), between(.003, .046),
        { glide: .5, hiss: 2, bend: .84 })
    }
  }
  return dry
}

function relayFrost() {
  const { dry, random, between, ring } = room(808003)
  // A contact rattles faster as it settles. A coil on the far side
  // answers the impacts. Each contact has a different resonant peak.
  for (let i = 0; i < 74; i++) {
    let t = random() * seconds
    const place = i % 4 + .25 * random(), hz = between(480, 3100)
    const level = between(.04, .23)
    let gap = between(.019, .14)
    ring(t, place, between(61, 140), level, .038, { glide: 2.2, bend: .77, travel: -.45 })
    for (let j = 0; j < 11; j++) {
      ring(t, place + j * .041, hz, level * .84 ** j, .004 + gap * .12,
        { attack: .00018, glide: .26, bend: .5, hiss: .85 })
      t += gap
      gap *= .71
    }
    ring(t + .04, place + 2, hz * .38, level * .29, between(.035, .17),
      { glide: -.15, bend: 1.6, travel: between(-2, 2), back: random() < .4 })
    for (let j = 0; j < 8; j++) {
      const low = between(165, 440)
      ring(t + j * .008, place - .2 * j, low, level * .23, .033,
        { glide: between(-.54, .47), bend: 3, hiss: .5, back: j < 4 })
    }
  }
  return dry
}

/** Four unequal delays feed one another through an orthogonal matrix.
 * Warm up over the same loop so the tail is present on the first sample. */
function diffuse(samples, feedback) {
  const lines = [1493, 2081, 2549, 3163].map(n => new Float32Array(n))
  const state = new Float64Array(4), mix = new Float64Array(4)
  const warm = 6 * rate
  for (let n = 0; n < frames + warm; n++) {
    const offset = 4 * ((n + frames - warm) % frames)
    for (let ch = 0; ch < 4; ch++) {
      const line = lines[ch]
      state[ch] += .38 * (line[n % line.length] - state[ch])
    }
    const [a, b, c, d] = state
    mix[0] = a + b + c + d
    mix[1] = a - b + c - d
    mix[2] = a + b - c - d
    mix[3] = a - b - c + d
    for (let ch = 0; ch < 4; ch++) {
      const line = lines[ch]
      line[n % line.length] = samples[offset + ch] + .5 * feedback * mix[ch]
      if (n >= warm) samples[offset + ch] += .31 * state[ch]
    }
  }
  return samples
}

/** WAVE_FORMAT_EXTENSIBLE makes the speaker positions explicit. Without
 * the mask, some players put streams 3 and 4 at the centre and back centre. */
function wave(samples) {
  const bytes = Buffer.alloc(68 + samples.length * 3)
  bytes.write('RIFF')
  bytes.writeUInt32LE(bytes.length - 8, 4)
  bytes.write('WAVEfmt ', 8)
  bytes.writeUInt32LE(40, 16)
  bytes.writeUInt16LE(0xfffe, 20)
  bytes.writeUInt16LE(4, 22)
  bytes.writeUInt32LE(rate, 24)
  bytes.writeUInt32LE(12 * rate, 28)
  bytes.writeUInt16LE(12, 32)
  bytes.writeUInt16LE(24, 34)
  bytes.writeUInt16LE(22, 36)
  bytes.writeUInt16LE(24, 38)
  bytes.writeUInt32LE(0x33, 40)
  // KSDATAFORMAT_SUBTYPE_PCM
  Buffer.from('0100000000001000800000aa00389b71', 'hex').copy(bytes, 44)
  bytes.write('data', 60)
  bytes.writeUInt32LE(bytes.length - 68, 64)
  for (let i = 0; i < samples.length; i++) bytes.writeIntLE(Math.round(8388607 * samples[i]), 68 + i * 3, 3)
  return bytes
}

const sounds = [
  ['glass-rain', glassRain, .87, .03],
  ['deep-vent', deepVent, .91, .046],
  ['relay-frost', relayFrost, .82, .03],
]
const destination = process.argv[2]
if (process.argv.length !== 3 || !destination || destination.startsWith('-')) {
  console.error('Usage: node build/quad-sounds.mjs <output folder>')
  process.exit(destination === '--help' ? 0 : 1)
}
const path = name => join(destination, name + '.wav')
mkdirSync(destination, { recursive: true })
for (const [name] of sounds) {
  if (existsSync(path(name))) throw Error('Already exists: ' + path(name))
}
for (const [name, generate, feedback, rms] of sounds) {
  const file = path(name)
  const samples = diffuse(generate(), feedback)
  let sum = 0
  for (const v of samples) sum += v * v
  if (!Number.isFinite(sum) || sum <= 0) throw Error('Invalid sound in ' + name)
  const gain = rms / Math.sqrt(sum / samples.length)
  for (let i = 0; i < samples.length; i++) samples[i] = .65 * Math.tanh(gain * samples[i] / .65)
  writeFileSync(file, wave(samples), { flag: 'wx' })
  console.log(file)
}
