// Every device the deep test can reach, behind one call. The rack holds the
// 48 machines. The master limiter, RIPTIDE and UNDERTOW join them here.
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { block } from './probes.mjs'
import { prepare } from './rack.mjs'

// Bundle the kernels that the rack does not carry, straight from src, so the test
// always runs the code in this checkout.
async function extras() {
  const names = [
    'limiter-design',
    'limiter-processor',
    'riptide-design',
    'riptide-processor',
    'undertow-design',
    'undertow-processor',
  ]
  const { outputFiles } = await build({
    stdin: {
      resolveDir: fileURLToPath(new URL('../../packages/waterfall-core/src/sim/', import.meta.url)),
      contents: names.map(name => `export * from './${name}'`).join('\n'),
    },
    bundle: true,
    minify: true,
    target: 'es2022',
    format: 'esm',
    platform: 'node',
    write: false,
  })
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
}

/** How WaterfallMusic plays these devices: the sound options it sets for all of them,
 * by the names the kernels use. Its own names are in project.ts, and a test compares
 * the two. WaterfallSim sets none. */
export const musicSound = {
  extraOversampling: true,
  differentialCrosstalk: true,
  bandlimitClock: true,
  denseRoomDiffusion: true,
  cubicRoomModulation: true,
  followSteps: true,
  ladderBendsEveryStage: true,
  limiterCountsMainCut: true,
  limiterRecoversInGaps: true,
}

/** Each entry has an id, a name, a family and make(rate), which returns a
 * fresh processor with its own history. With `music` they sound as in WaterfallMusic. */
export async function gear({ music = false } = {}) {
  const hosted = music ? musicSound : {}
  const bench = await prepare({ hosted }),
    m = await extras(),
    list = []
  for (const [family, models] of Object.entries(bench.banks))
    for (const [i, name] of models.entries()) {
      list.push({
        id: `${family}/${i + 1}`,
        name,
        family,
        make: rate => bench.stage(family, i + 1, rate, 1973).process,
      })
    }
  // The limiter kernel takes its settings with every block. `true` applies them at
  // once, without the glide that hides clicks when a person turns a dial.
  const limiter = (id, name, patch) => {
    // The defaults leave the limiter switched off, so switch it on here.
    const s = { ...m.limiter.defaults, audioLimiterBypass: 0, ...patch, ...hosted }
    list.push({
      id,
      name,
      family: 'limiter',
      settings: s,
      make: rate => {
        const { process } = m.limiterKernel(rate, true)
        return (l, r, outL, outR) => process(s, l, r, outL, outR)
      },
    })
  }
  // Same drive and ceiling for all four modes, so they can be compared. The dial
  // for the ceiling ends at -3.5. The program patches follow, with the settings
  // that people actually load.
  for (const [i, name] of m.limiterOptions.audioLimiterAlgorithm.entries()) {
    for (const [k, detail] of [
      [0, ''],
      [2, ', 4x'],
    ])
      limiter(`limiter/${i + 1}${k ? 'x4' : ''}`, name + detail, {
        audioLimiterAlgorithm: i,
        audioLimiterOversample: k,
        audioLimiterGain: 6,
        audioLimiterCeiling: -3.5,
        audioLimiterLink: 100,
      })
  }
  for (const [i, { name, patch }] of m.limiterPresets.entries()) limiter(`program/${i + 1}`, name, patch)
  for (const [family, presets, make] of [
    ['riptide', m.riptidePresets, m.makeRiptide],
    ['undertow', m.undertowPresets, m.makeUndertow],
  ]) {
    for (const [i, [name, patch]] of Object.entries(presets).entries()) {
      const frame = { ...m[family].defaults, ...patch, ...hosted, ...(family === 'riptide' && { audioTempo: 164 }) }
      list.push({
        id: `${family}/${i + 1}`,
        name,
        family,
        make: rate => {
          const { process } = make(rate, frame)
          return (l, r, outL, outR, at) => process(at / rate, l, r, outL, outR)
        },
      })
    }
  }
  return list
}

// Run a signal through a processor in blocks, as the browser does. With `late`,
// play that many frames longer and cut them off the front. Output then lines up
// with the input. The input is copied, so many devices can share it. One bad
// sample anywhere stops the run, also in the part that gets cut off.
export function play(process, x, late = 0) {
  const n = x.l.length,
    whole = Math.ceil((n + late) / block) * block
  const l = new Float32Array(whole),
    r = new Float32Array(whole),
    a = new Float32Array(whole),
    b = new Float32Array(whole)
  l.set(x.l)
  r.set(x.r)
  for (let i = 0; i < whole; i += block) {
    const j = i + block
    process(l.subarray(i, j), r.subarray(i, j), a.subarray(i, j), b.subarray(i, j), i)
    for (let k = i; k < j; k++) if (!Number.isFinite(a[k] + b[k])) throw Error(`nonfinite sample at frame ${k - late}`)
  }
  return { l: a.subarray(late, late + n), r: b.subarray(late, late + n), stop: x.stop }
}

/** Frames of built-in delay, from a quiet click. Filters spread the click, so
 * most of its energy has to sit within half a millisecond of the peak. Zero
 * for noise, echoes and rooms, and for anything later than 10 ms. */
export function delay(make, rate) {
  const x = new Float32Array(8192),
    from = 2048
  x[from] = 0.01
  const { l } = play(make(rate), { l: x, r: x, stop: 8192 })
  let at = 0,
    energy = 0,
    close = 0
  for (let i = 0; i < l.length; i++) {
    energy += l[i] ** 2
    if (Math.abs(l[i]) > Math.abs(l[at])) at = i
  }
  const width = Math.round(0.0005 * rate)
  for (let i = Math.max(0, at - width); i <= at + width; i++) close += (l[i] ?? 0) ** 2
  return at > from && at - from < 0.01 * rate && close > 0.5 * energy ? at - from : 0
}
