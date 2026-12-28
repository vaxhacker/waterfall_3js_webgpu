// Offline, level-matched blind packets. The identity key lives outside the
// listening folder. Render metrics are always gathered before audition gain.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { render } from './lab.mjs'
import { random, source } from './probes.mjs'
import { measure } from './response.mjs'

const rate = 48000

function wav({ l, r }, gain) {
  const data = Buffer.alloc(44 + l.length * 4)
  data.write('RIFF')
  data.writeUInt32LE(data.length - 8, 4)
  data.write('WAVEfmt ', 8)
  data.writeUInt32LE(16, 16)
  data.writeUInt16LE(1, 20)
  data.writeUInt16LE(2, 22)
  data.writeUInt32LE(rate, 24)
  data.writeUInt32LE(rate * 4, 28)
  data.writeUInt16LE(4, 32)
  data.writeUInt16LE(16, 34)
  data.write('data', 36)
  data.writeUInt32LE(data.length - 44, 40)
  for (let i = 0; i < l.length; i++) {
    data.writeInt16LE(Math.round(l[i] * gain * 32767), 44 + 4*i)
    data.writeInt16LE(Math.round(r[i] * gain * 32767), 46 + 4*i)
  }
  return data
}

export function auditions(bench, destination, seed, picks = []) {
  const root = resolve(destination), rng = random(seed)
  mkdirSync(root)
  const key = []
  function packet(probe, a, b, motion = 'fixed', stimulus = {}) {
    const id = String(key.length + 1).padStart(2, '0')
    const long = [...a, ...b].some(([f]) => f === 'echo' || f === 'room')
    const config = { id, probe, field: 'stereo', seed, rate, active: .71, seconds: long ? 5.5 : 1.45, motion, ...stimulus }
    const order = rng() < .5 ? [a, b] : [b, a]
    const dry = source(config)
    const outputs = [dry, ...order.map(chain => render(bench, { ...config, chain }, {}, true).output)]
    const raw = outputs.map(o => measure(dry, o, rate))
    // Never truncate an audible tail at a file boundary. Taper the audition
    // copies only. Flag energy at the endpoint in the untapered measurements.
    const truncated = raw.map(r => r[9] > .001)
    const fade = Math.round(rate * .08)
    for (const { l, r } of outputs) {
      for (let i = 0; i < fade; i++) {
        const weight = .5 - .5 * Math.cos(Math.PI * i / fade)
        l[l.length - 1 - i] *= weight
        r[r.length - 1 - i] *= weight
      }
    }
    const rows = outputs.map(o => measure(dry, o, rate))
    if (rows.some(r => r[1] < 1e-6)) throw Error(`Silent candidate in ${id}`)
    // One target RMS for the trio. No sample limiters that could change the
    // attacks being judged. Leave at least 3 dB peak headroom on every file.
    const target = Math.min(.095, ...rows.map(r => .7 * r[1] / r[0]))
    const gains = rows.map(r => target / r[1])
    for (const [i, code] of ['dry', 'X', 'Y'].entries()) {
      const bytes = wav(outputs[i], gains[i])
      // Check the actual quantized samples. A stale gain or a broken encoder
      // would otherwise bias a vote even if the floating-point DSP passed.
      let power = 0, peak = 0
      for (let j = 44; j < bytes.length; j += 2) {
        const x = bytes.readInt16LE(j) / 32767
        power += x * x
        peak = Math.max(peak, Math.abs(x))
      }
      const level = Math.sqrt(power / (2 * outputs[i].l.length))
      if (peak > .70002 || Math.abs(20 * Math.log10(level / target)) > .01)
        throw Error(`Audition level mismatch in ${id}-${code}`)
      writeFileSync(join(root, `${id}-${code}.wav`), bytes)
    }
    key.push({ config, order, rows, raw, truncated, gains, target })
  }

  for (const family of Object.keys(bench.banks)) {
    packet(family === 'vent' ? 'sweep' : 'blips', [[family, 1]], [[family, 4]])
    packet(family === 'room' || family === 'echo' ? 'bloom' : 'zipper', [[family, 5]], [[family, 6]], 'jump')
    packet('whistle', [[family, 2]], [[family, 3]], 'sweep')
  }
  const chain = [['converter', 4], ['vent', 3], ['glue', 4], ['warm', 4], ['echo', 1], ['room', 2], ['tape', 1]]
  packet('blips', chain, [...chain].reverse())
  packet('bloom', chain, [...chain].reverse(), 'sweep')
  packet('zipper', chain, [...chain].reverse(), 'jump')
  // Replay the matched stimulus from the grid. Extend only the silence
  // after the burst so that the last reverb or echo has time to decay.
  for (const { chain, probe, field, seed: trialSeed, active } of picks)
    packet(probe, chain, [...chain].reverse(), 'fixed', { field, active, seed: trialSeed })
  writeFileSync(root + '.key.json', JSON.stringify({ banks: bench.banks, key }, null, 2), { flag: 'wx' })
  console.log(key.length, 'level-matched dry / X / Y trials')
  return key.length
}
