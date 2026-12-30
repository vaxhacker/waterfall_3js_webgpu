import { block, fields, probes, random, source } from './probes.mjs'
import { measure, validate } from './response.mjs'

function shuffled(items, rng) {
  const deck = [...items]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const temp = deck[i]
    deck[i] = deck[j]
    deck[j] = temp
  }
  return deck
}

// Keep trial selection independent of rendering. A single failing row can
// be replayed without constructing or advancing any of the preceding DSPs.
export function* plan(banks, suite, seed) {
  const rng = random(seed)
  const all = Object.keys(banks).flatMap(f => banks[f].map((_, i) => [f, i + 1]))
  const rates = [48000, 44100, 96000, 32000]
  let id = 0
  function trial(chain, probe, field, rate, active, seconds, motion = 'fixed') {
    return { id: ++id, chain, probe, field, rate, active, seconds, motion, seed: Math.floor(rng() * 2 ** 32) }
  }
  for (const part of all) yield trial([part], 'blips', 'stereo', 48000, .31, 1.1)
  // Pair each permutation with its reverse, holding input and seed fixed.
  for (let k = 0; k < (suite === 'quick' ? 2 : 8); k++) {
    const chain = shuffled(all, rng)
    const row = trial(chain, probes[k], fields[k % fields.length], rates[k % 4], .24, .64, k % 2 ? 'jump' : 'sweep')
    const reverse = [...chain].reverse()
    yield row
    yield { ...row, id: ++id, chain: reverse }
    // Fully serial band limits can starve the last quantizer. Also run
    // the same order with a parallel feed to keep exercising later units.
    yield { ...row, id: ++id, feed: .18 }
    yield { ...row, id: ++id, feed: .18, chain: reverse }
  }
  if (suite === 'quick') return
  for (const part of all) {
    for (const [k, probe] of probes.entries()) {
      const motion = probe === 'zipper' ? 'jump' : k === 1 || k === 4 ? 'sweep' : 'fixed'
      yield trial([part], probe, fields[(k + part[1]) % fields.length], rates[(k + part[1]) % 4], .25, .85, motion)
    }
  }
  if (suite === 'survey') return
  // Use precisely the same stimulus and control motion for A → B and B → A.
  // Exercise each probe in both directions, including identical devices with
  // separate history. Let the slowest head speak even on a two-delay chain.
  const signals = probes.filter(name => name !== 'silence')
  for (const [pass, probe] of signals.entries()) {
    for (const [a, left] of all.entries()) for (let b = a; b < all.length; b++) {
      const right = all[b], k = a * 7 + b + pass
      const echoes = Number(left[0] === 'echo') + Number(right[0] === 'echo')
      const row = trial([left, right], probe, fields[k % fields.length], rates[k % 4], .083,
        .155 + .45 * echoes, ['fixed', 'sweep', 'jump'][k % 3])
      yield row
      if (a !== b) yield { ...row, id: ++id, chain: [right, left] }
    }
  }
}

// Put records in signal order. For long stacks only two stereo buffers
// and one active processor have to be resident at once. No normalization,
// gating or clipping between stages. Always monitor the raw interstage peak.
export function render(bench, trial, patches = {}, retain = false) {
  return renderSignal(bench, trial, source(trial), patches, retain)
}

// Process actual device output through the existing model rack. The two
// scratch buffers swap roles after each stage, so own the input planes.
export function renderSignal(bench, trial, input, patches = {}, retain = false) {
  const { rate, chain, seed, motion, probe } = trial
  if (input.l.length !== input.r.length || input.l.length % block || input.stop >= input.l.length)
    throw RangeError('Expected complete stereo blocks with a tail')
  if (trial.feed && input.l.length !== Math.ceil(rate * trial.seconds / block) * block)
    throw RangeError('Dry feed and signal lengths disagree')
  const dry = trial.feed ? source(trial) : null
  let output = { l: new Float32Array(input.l.length), r: new Float32Array(input.l.length), stop: input.stop }
  const rows = []
  for (const [j, [family, id]] of chain.entries()) {
    try {
      const unit = bench.stage(family, id, rate, seed)
      patches[family + '/' + id] ??= unit.settings
      const length = input.l.length
      if (dry && j) {
        for (let i = 0; i < length; i++) {
          input.l[i] += trial.feed * dry.l[i]
          input.r[i] += trial.feed * dry.r[i]
        }
      }
      for (let i = 0; i < length; i += block) {
        if (i < input.stop) {
          if (motion === 'jump' && i % (3 * block) === 0) unit.move((i / (3 * block)) % 2)
          if (motion === 'sweep') unit.move(.5 - .5 * Math.cos(2 * Math.PI * i / input.stop))
        }
        const next = i + block
        unit.process(input.l.subarray(i, next), input.r.subarray(i, next),
          output.l.subarray(i, next), output.r.subarray(i, next), i)
      }
      const row = measure(input, output, rate)
      validate(row, probe)
      if (probe !== 'silence' && (dry || chain.length <= 2) && !row[0]) throw Error('unexpected silence')
      rows.push(row)
      const swap = output
      output = input
      input = swap
    } catch (error) {
      throw Error(`trial ${trial.id} stage ${j + 1} ${family}/${id}: ${error.message}`, { cause: error })
    }
  }
  return { rows, ...(retain && { output: input }) }
}
