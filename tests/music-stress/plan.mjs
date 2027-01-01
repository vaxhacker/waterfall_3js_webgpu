import { parseArgs } from 'node:util'

const families = ['mixed', 'synth', 'drums', 'effects']
const modes = ['storm', 'windows', 'score', 'mix', 'baseline']
const presets = {
  smoke: { count: 1, instruments: [2], depth: [2], rounds: 4, burst: 4 },
  stress: { count: 40, instruments: [8, 16, 32], depth: [4, 6, 8], rounds: 6, burst: 8 },
  soak: { count: 20, instruments: [4, 8], depth: [4], rounds: 300, burst: 4 },
}

export const usage = `npm run test:music-stress -- [options]
  --browsers chrome,firefox,opera   default chrome
  --preset smoke|stress|soak        default smoke
  --count 40 --seed 314159          cases per browser and first unsigned seed
  --shard 1/4                       one-based partition of the same cases on every engine
  --family mixed|synth|drums|effects
  --mode storm|windows|score|mix|baseline
  --instruments 1..32 --depth 1..8 --rounds 1..10000 --burst 1..128
  --live-rack                       exercise both Wasm rack windows (18..32 instruments, default 32)
  --viewport desktop|phone          force a size for all cases
  --timeout 120                     per-case deadline in seconds
  --max-p95 50                      fail if frame gap p95 exceeds this many ms
  --max-underruns 0                 require measured underruns at or below this limit
  --profile                         CPU profiles on supported engines
  --debug                           readable app bundle and source map
  --out DIR [--resume]              reuse matching completed results after interruption
  --list                            print plan without building or starting browsers`

function choice(name, value, allowed) {
  if (!allowed.includes(value)) throw Error('--' + name + ' expects ' + allowed.join(', '))
  return value
}

function integer(name, value, low, high) {
  if (!/^\d+$/.test(value) || Number(value) < low || Number(value) > high)
    throw Error('--' + name + ' expects an integer in ' + low + '..' + high)
  return Number(value)
}

export function plan(args) {
  const strings = 'browsers preset count seed shard family mode instruments depth rounds burst viewport timeout max-p95 max-underruns out'
  const flags = 'debug profile list resume help live-rack'
  const { values: v } = parseArgs({ args, options: Object.fromEntries([
    ...strings.split(' ').map(key => [key, { type: 'string' }]),
    ...flags.split(' ').map(key => [key, { type: 'boolean', default: false }]),
  ]) })
  if (v.help) return { help: true }
  const browsers = (v.browsers ?? 'chrome').split(',')
  for (const name of browsers) choice('browsers', name, ['chrome', 'firefox', 'opera'])
  if (new Set(browsers).size !== browsers.length) throw Error('Duplicate browser')
  if (v.out === '' || (v.resume && !v.out)) throw Error('Specify an output directory with --out')
  const preset = choice('preset', v.preset ?? 'smoke', Object.keys(presets))
  const defaults = presets[preset]
  const liveRack = v['live-rack']
  const seed = integer('seed', v.seed ?? 314159, 0, 0xffffffff)
  const count = integer('count', v.count ?? defaults.count, 1, 10000)
  const shard = (v.shard ?? '1/1').split('/')
  if (shard.length !== 2) throw Error('--shard expects index/total')
  const total = integer('shard', shard[1], 1, count)
  const part = integer('shard', shard[0], 1, total)
  const cases = []
  // Enumerate every family × edit pattern twice per 40 cases, at opposite sizes.
  // Derive everything from the global index so retries never depend on shard count.
  // Rotate the assignment each block. Four workers should not pin drums to one VM.
  for (let i = 0; i < count; i++) {
    if ((i + Math.floor(i / total)) % total !== part - 1) continue
    const viewport = choice('viewport', v.viewport ?? ((i + Math.floor(i / 20)) % 2 ? 'phone' : 'desktop'), ['phone', 'desktop'])
    const family = choice('family', v.family ?? families[i % families.length], families)
    const mode = choice('mode', v.mode ?? modes[i % modes.length], modes)
    const instruments = liveRack
      ? integer('instruments', v.instruments ?? 32, 18, 32)
      : integer('instruments', v.instruments ?? defaults.instruments[i % defaults.instruments.length], 1, 32)
    const depth = integer('depth', v.depth ?? defaults.depth[Math.floor(i / 3) % defaults.depth.length], 1, 8)
    const rounds = integer('rounds', v.rounds ?? defaults.rounds, 1, 10000)
    const burst = integer('burst', v.burst ?? defaults.burst, 1, 128)
    const timeout = integer('timeout', v.timeout ?? ({ smoke: 120, stress: 300, soak: 900 })[preset], 1, 3600)
    const maxP95 = v['max-p95'] === undefined ? null : integer('max-p95', v['max-p95'], 1, 60000)
    const maxUnderruns = v['max-underruns'] === undefined ? null : integer('max-underruns', v['max-underruns'], 0, 1000000)
    const [width, height] = viewport === 'phone' ? [390, 844] : [1440, 900]
    const config = { seed: (seed + i) >>> 0, family, mode, instruments, tracks: Math.min(16, instruments), depth, rounds, burst, width, height,
      timeout, maxP95, maxUnderruns, debug: v.debug, profile: v.profile }
    if (liveRack) config.liveRack = true
    for (const browser of browsers) {
      const id = [browser, config.seed, family, mode, viewport].join('-') + (liveRack ? '-live' : '')
      const replay = [
        'node tests/music-stress/run.mjs', '--browsers', browser, '--seed', config.seed, '--family', family,
        '--mode', mode, '--viewport', viewport, '--instruments', instruments, '--depth', depth, '--rounds', rounds,
        '--burst', burst, '--timeout', timeout, ...(maxP95 ? ['--max-p95', maxP95] : []),
        ...(maxUnderruns === null ? [] : ['--max-underruns', maxUnderruns]),
        ...(liveRack ? ['--live-rack'] : []),
        ...(v.debug ? ['--debug'] : []), ...(v.profile ? ['--profile'] : []),
      ].join(' ')
      cases.push({ id, browser, config, replay })
    }
  }
  return { cases, part, total, expected: count * browsers.length, list: v.list, out: v.out, resume: v.resume }
}
