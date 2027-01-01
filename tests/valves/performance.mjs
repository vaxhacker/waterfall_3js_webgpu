// Run from the repository root. Build each guitar kernel in memory.
// Only streaming process() calls are timed. No audio device or extra checkout.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { build } from 'esbuild'

const usage = 'node tests/valves/performance.mjs --baseline REF [--rate 48000] [--quality 0] [--pairs 7] [--blocks 96] [--mono] [--wasm]'
const cpu = process.threadCpuUsage ?? process.cpuUsage
const frames = 128
const warmupPairs = 2
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })

export function options(args) {
  const text = { type: 'string' }
  const flag = { type: 'boolean', default: false }
  const { values } = parseArgs({
    args,
    options: { baseline: text, rate: text, quality: text, pairs: text, blocks: text, mono: flag, wasm: flag },
  })
  const { baseline, rate = '48000', quality = '0', pairs = '7', blocks = '96' } = values
  if (!baseline?.trim() || baseline.startsWith('-')) throw Error(usage)
  if (!['44100', '48000', '96000'].includes(rate)) throw RangeError('Choose 44100, 48000 or 96000 Hz')
  if (!['0', '1', '2'].includes(quality)) throw RangeError('Use quality 0, 1 or 2')
  function count(key, value, min, max) {
    if (!/^\d+$/.test(value) || +value < min || +value > max)
      throw RangeError(`Choose --${key} from ${min} to ${max}`)
    return Number(value)
  }
  return {
    baseline, mono: values.mono, wasm: values.wasm, rate: Number(rate), quality: Number(quality),
    pairs: count('pairs', pairs, 3, 99), blocks: count('blocks', blocks, 16, 1024),
  }
}

// A private namespace prevents the baseline from falling through to a
// working-tree dependency, even when a module has since moved or disappeared.
async function kernel(commit, wasm) {
  const read = path => commit ? git('show', commit + ':' + path) : readFileSync(path, 'utf8')
  // Resolve each side independently so an older release can still be compared with Core.
  const suite = !commit || git('ls-tree', '--name-only', commit, 'packages/waterfall-core').trim() !== ''
  const music = suite ? 'packages/waterfall-core/music' : 'examples/mixer'
  const source = suite ? 'packages/waterfall-core/src' : 'src'
  const sdk = JSON.parse(read(music + '/package.json'))
  const entry = "export { createProcessor } from '@waterfallmusic/sdk/guitar/kernel'"
  const prepare = "export { prepareTubes, tubeStage } from '@waterfallmusic/sdk/guitar/tubes'"
  const { outputFiles } = await build({
    stdin: { contents: wasm ? entry + '\n' + prepare : entry },
    bundle: true, write: false, minify: true, target: 'es2022', platform: 'node', format: 'esm',
    plugins: [{
      name: 'guitar-sdk',
      setup(builder) {
        builder.onResolve({ filter: /^@waterfallsim\/sdk\/audio\/kernel$/ }, () =>
          ({ path: source + '/audio/kernel.ts', namespace: 'sdk' }))
        builder.onResolve({ filter: /^@waterfallmusic\/sdk\// }, ({ path }) => {
          const target = sdk.exports[path.replace('@waterfallmusic/sdk/', './')]
          if (!target) throw Error('Missing SDK export ' + path)
          return { path: music + target.slice(1), namespace: 'sdk' }
        })
        builder.onLoad({ filter: /.*/, namespace: 'sdk' }, ({ path }) => ({
          contents: read(path),
          loader: 'ts',
        }))
      },
    }],
  })
  const bytes = Buffer.from(outputFiles[0].contents)
  const url = 'data:text/javascript;base64,' + bytes.toString('base64')
  // Keep independent module state even for a control run with identical bytes.
  const { createProcessor, prepareTubes, tubeStage } = await import(url + '#' + (commit ?? 'candidate'))
  if (wasm) {
    // Verify that the selected processor actually executes the SIMD solver.
    // Probe dispatch outside the timed loop, before creating any processors.
    await prepareTubes()
    const probe = {
      tick() { throw Error('WebAssembly SIMD unavailable') },
      circuit: () => ({ kernel: 'cascade', fixed: [], rest: [] }),
    }
    tubeStage(probe, probe)(new Float64Array(1), new Float64Array(1), 1)
  }
  return { createProcessor, sha256: createHash('sha256').update(bytes).digest('hex') }
}

function cases(quality) {
  const amp = { audioAmpMono: 0, audioAmpQuality: quality, audioAmpGrid: 18 }
  const pedal = { audioPedalQuality: quality, audioPedalType: 1, audioPedalGain: 23, audioPedalWidth: 100 }
  return [
    ['Original', 'Amp', { ...amp, audioAmpCircuit: 0 }],
    ['US narrow Reactive', 'Amp', { ...amp, audioAmpCircuit: 1, audioAmpOutputModel: 1 }],
    ['12AX7', 'Pedal', { ...pedal, audioPedalValve: 1 }],
    ['Plain', 'Pedal', { ...pedal, audioPedalValve: 0 }],
    ['Measured', 'Cabinet', { audioCabMono: 0, audioCabCapture: 1, audioCabSpeaker: 3, audioCabBlend: 38 }],
  ]
}

function input(rate, blocks) {
  return [113, 173].map(hz => Float32Array.from({ length: frames * blocks }, (_, i) => {
    const t = i / rate, phase = 2 * Math.PI * t
    const envelope = 0.08 + 0.7 * Math.exp(-30 * (t % 0.08))
    return envelope * (Math.sin(phase * hz) + 0.25 * Math.sin(phase * (hz * 7 + 31)))
  }))
}

function stream(processor, source, rate) {
  const output = source.map(channel => new Float32Array(channel.length))
  const blocks = Array.from({ length: source[0].length / frames }, (_, i) =>
    output.map(channel => channel.subarray(i * frames, (i + 1) * frames)))
  function pass() {
    output[0].set(source[0])
    output[1].set(source[1])
    const start = cpu()
    for (const block of blocks) processor.process(block[0], block[1])
    const { user, system } = cpu(start)
    return ((user + system) * rate) / (1000 * source[0].length)
  }
  return { output, pass }
}

export function parity(before, after) {
  let samples = 0, changed = 0, maxAbsError = 0
  for (let ear = 0; ear < 2; ear++) {
    const a = before[ear], b = after[ear]
    if (a.length !== b.length) throw Error('Mismatched output lengths')
    for (let i = 0; i < a.length; i++) {
      if (!Number.isFinite(a[i]) || !Number.isFinite(b[i])) throw Error('Non-finite output')
      if (!Object.is(a[i], b[i])) changed++
      maxAbsError = Math.max(maxAbsError, Math.abs(a[i] - b[i]))
    }
    samples += a.length
  }
  return { samples, changed, maxAbsError }
}

function median(values) {
  values.sort((a, b) => a - b)
  const mid = Math.floor(values.length / 2)
  return values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2
}

export function compare(before, after, pairs) {
  const baseline = [], candidate = [], savings = []
  const total = { samples: 0, changed: 0, maxAbsError: 0 }
  for (let i = 0; i < warmupPairs + pairs; i++) {
    const first = i % 2 ? after : before
    const second = i % 2 ? before : after
    const a = first.pass(), b = second.pass()
    // Include startup transients in parity, exclude them from timing.
    const diff = parity(before.output, after.output)
    total.samples += diff.samples
    total.changed += diff.changed
    total.maxAbsError = Math.max(total.maxAbsError, diff.maxAbsError)
    if (i < warmupPairs) continue
    if (!(a > 0 && b > 0)) throw Error('Insufficient CPU timer resolution. Increase --blocks')
    const [base, next] = i % 2 ? [b, a] : [a, b]
    baseline.push(base)
    candidate.push(next)
    savings.push(100 * (1 - next / base))
  }
  return {
    parity: total,
    medianCpuMsPerStereoSecond: { baseline: median(baseline), candidate: median(candidate) },
    medianPairedSavingsPercent: median(savings),
    fasterPairs: savings.filter(percent => percent > 0).length,
  }
}

async function run(args) {
  const { baseline, rate, quality, pairs, blocks, mono, wasm } = options(args)
  const commit = git('rev-parse', '--verify', '--end-of-options', baseline + '^{commit}').trim()
  const before = await kernel(commit, wasm)
  const after = await kernel(undefined, wasm)
  const source = input(rate, blocks)
  if (mono) source[1] = source[0]
  const rows = cases(quality).map(([name, effect, patch]) => {
    const make = sdk => stream(sdk.createProcessor(effect, patch, rate, mono), source, rate)
    return { name, effect, patch, ...compare(make(before), make(after), pairs) }
  })
  return {
    node: process.version, cpuScope: process.threadCpuUsage ? 'thread' : 'process',
    baselineCommit: commit, bundleSha256: { baseline: before.sha256, candidate: after.sha256 },
    rate, quality, mono, wasm, framesPerBlock: frames, blocks, pairs, warmupPairs, rows,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.includes('--help')) console.log(usage)
    else {
      const report = await run(process.argv.slice(2))
      console.log(JSON.stringify(report, null, 2))
      if (report.rows.some(row => row.parity.changed)) process.exitCode = 1
    }
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
