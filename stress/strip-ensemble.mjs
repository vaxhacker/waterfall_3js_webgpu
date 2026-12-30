import { launchChrome } from '../tests/launch-chrome.mjs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { appendFileSync } from 'node:fs'
import { devices, fresh, destinations, random, readRack } from './strip-dsp.mjs'
import { generators, deviceBank } from './strip-midi.mjs'
import { patches } from './strip-combos.mjs'
const repeats = process.argv.includes('--repeat')
const dest = process.argv[2],
  randomize = random(1973),
  targets = [...destinations.keys()]
const variants = new Map(
  [...Object.values(devices), ...Object.values(generators), ...deviceBank.values()].map(d => {
    const bag = new Map()
    for (const [key, values] of patches(d, randomize, 30)) {
      bag.set(key, values)
      if (key === 'combo29') break
    }
    return [d.id, bag]
  }),
)
const b = await launchChrome({
  channel: 'chrome',
  headless: true,
  args: ['--disable-gpu', '--mute-audio', '--disable-webgl', '--disable-dev-shm-usage'],
})
const page = await b.newPage({ offline: true, viewport: { width: 1440, height: 925 } })
const errors = []
page.on('pageerror', e => errors.push(e.message.slice(0, 160)))
try {
  await page.goto(pathToFileURL(resolve('.cache/sdk/waterfallmusic.html')).href)
  await page.waitForFunction(() => window.waterfallMusic?.desktop)
  await page.evaluate(() => {
    const proto = OfflineAudioContext.prototype,
      original = proto.startRendering
    window.results = []
    proto.startRendering = async function (...args) {
      const rendered = await original.apply(this, args)
      let peak = 0,
        overs = 0,
        energy = 0,
        invalid = 0
      for (let c = 0; c < rendered.numberOfChannels; c++) {
        const data = rendered.getChannelData(c)
        for (const x of data) {
          if (!Number.isFinite(x)) invalid++
          peak = Math.max(peak, Math.abs(x))
          if (Math.abs(x) > 1) overs++
          energy += x * x
        }
      }
      window.results.push({
        rate: rendered.sampleRate,
        frames: rendered.length,
        peak,
        overs,
        invalid,
        rms: Math.sqrt(energy / (rendered.length * rendered.numberOfChannels)),
      })
      return rendered
    }
  })
  const cases = [
    'base',
    'max',
    'min',
    'split0',
    'split1',
    ...Array.from({ length: 18 }, (_, i) => 'combo' + i),
  ]
  let attacks = 0,
    frames = 0,
    errorsFound = 0,
    pcm = 0,
    output = 0
  for (const [index, mode] of cases.entries()) {
    const get = d => variants.get(d.id).get(mode)
    const rack = {},
      parts = [],
      chain = []
    let k = 40 * index
    for (const d of Object.values(devices)) {
      const slot = {
        ...fresh(d.id),
        on: true,
        patch: get(d),
        source: d.kind === 'effect' ? (index % 3 ? 'Synth' : 'Wf33') : 'Falls',
        level: index === 0 ? 55 : 100,
      }
      if (d.modulate) slot.destinations = Array.from({ length: 4 }, () => targets[k++ % targets.length])
      rack[d.id] = slot
    }
    readRack(rack)
    for (const d of Object.values(generators)) parts.push({ id: d.id, patch: get(d) })
    for (const d of deviceBank.values()) chain.push({ id: d.id, patch: get(d) })
    const data = await page.evaluate(
      async ({ parts, rack, chain, index, repeats }) => {
        const w = window.waterfallMusic,
          p = w.project,
          s = w.sequence
        const length = [12, 16, 9, 7, 13, 17, 23, 24][index % 8]
        p.batch(() => {
          p.receiver.setScene({ ...p.settings, constellation: rack, audioLevel: 100 })
          s.clock([173, 300, 120, 241][index % 4], length)
          for (let c = 1; c <= 16; c++) {
            s.setTrack(c, { channel: c })
            s.setChannel(c, {
              volume: 127,
              expression: 127,
              program: index % 2 ? 127 : 0,
              pan: index ? ((index + c) % 2 ? 127 : 0) : 64,
            })
            for (let step = 1; step <= 24; step++)
              s.setStep(c, step, {
                note: 42 + ((step + 3 * c) % 32),
                velocity: step % 3 ? 127 : 101,
                gate: 100,
              })
            for (const id of s.chain(c).order) s.editChain(c, { remove: id })
            const gen = parts[c - 1]
            if (gen) s.setGenerator(c, { active: gen.id, layer: true, patches: { [gen.id]: gen.patch } })
          }
          for (const [i, { id, patch }] of chain.entries()) {
            const c = 1 + ((i + index) % 16)
            s.editChain(c, { add: id })
            s.editChain(c, { configure: id, patch })
          }
        })
        if (Object.keys(p.settings.constellation).length !== 35) throw Error('incomplete rack')
        const wire = s.messages(),
          open = new Map()
        let attacks = 0,
          prev = 0
        for (const { bytes, seconds, voice } of wire) {
          if (
            !Number.isFinite(seconds) ||
            seconds < prev - 1e-8 ||
            bytes.slice(1).some(b => !Number.isInteger(b) || b < 0 || b > 127)
          )
            throw Error('invalid event')
          prev = seconds
          if (voice === undefined) continue
          const [cmd, n] = bytes,
            key = (cmd & 15) * 128 + n
          if (cmd >> 4 === 9) {
            if (open.has(voice)) throw Error('duplicate')
            open.set(voice, key)
            attacks++
          } else {
            if (open.get(voice) !== key) throw Error('unmatched release')
            open.delete(voice)
          }
        }
        if (open.size) throw Error('unreleased notes')
        // A silent in-memory strip extends the bounce to three passes.
        // No imported file or active device is needed.
        if (repeats) {
          w.transport.loop = false
          const length = Math.floor(3 * s.seconds * 48000)
          p.clips.loadBuffer(0, new AudioBuffer({ numberOfChannels: 2, sampleRate: 48000, length }))
        }
        window.results.length = 0
        const { blob } = await w.encode(),
          a = new Int16Array(await blob.arrayBuffer(), 44)
        let peak = 0,
          rail = 0
        for (const v of a) {
          peak = Math.max(peak, Math.abs(v))
          if (v === 32767 || v === -32768) rail++
        }
        const mix = window.results.findLast(r => r.rate === 48000 && r.frames === a.length / 2)
        if (!mix) throw Error('Missing final PCM')
        if (repeats && Math.abs(mix.frames - 3 * s.seconds * 48000) > 1) throw Error('missing repeats')
        return { length, attacks, messages: wire.length, pcmPeak: peak, rail, mix }
      },
      { parts, rack, chain, index, repeats },
    )
    const r = { index, mode, ...data }
    console.log(mode, r.attacks, r.pcmPeak, r.rail, r.mix.peak, r.mix.overs, r.mix.invalid)
    appendFileSync(dest, JSON.stringify(r) + '\n')
    if (!r.mix.peak || r.mix.overs || r.mix.invalid || r.rail) errorsFound++
    attacks += r.attacks
    frames += r.mix.frames
    pcm = Math.max(pcm, r.pcmPeak)
    output = Math.max(output, r.mix.peak)
  }
  const summary = { count: cases.length, attacks, frames, pcm, output, errorsFound, errors }
  console.log(JSON.stringify(summary))
  appendFileSync(dest, JSON.stringify(summary) + '\n')
  if (errorsFound || errors.length) process.exitCode = 1
} finally {
  await b.close()
}
