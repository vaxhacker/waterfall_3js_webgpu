import { parseArgs } from 'node:util'

const families = ['mixed', 'synth', 'drums', 'effects']
const modes = ['storm', 'windows', 'score', 'mix', 'baseline']
// Focused mixer probes are opt-in. Keep the default 40-case matrix and its seeds stable.
const allModes = [...modes, 'midi', 'audio', 'route']
const omissions = ['Drive', 'Glue', 'AUDIOWARMER', 'Reverb', 'SPACEDUB', 'Avenue', 'Tape', 'all']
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
  --mode storm|windows|score|mix|baseline|midi|audio|route
  --channel 1..16                   target one installed channel in midi mode
  --midi-step pan|volume|repeat     change by one or write the current volume in midi mode
  --settle-ms 0 --gap-ms 0 --drain-ms 0   measured waits before edits, after each round and at the end
  --cadence-ms 100                  schedule bursts by wall time, independent of frame delivery
  --instruments 1..32 --depth 1..8 --rounds 1..10000 --burst 1..128
  --live-rack                       exercise both Wasm rack windows (18..32 instruments, default 32)
  --omit-insert ${omissions.join('|')}   exclude a strip class at setup (except storm and mix)
  --viewport desktop|phone          force a size for all cases
  --timeout 120                     per-case deadline in seconds
  --max-p95 50                      fail if frame gap p95 exceeds this many ms
  --max-gap-ms 150                  fail if any measured frame gap exceeds this many ms
  --min-clock-percent 80            require at least this much audio clock progress vs wall time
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
  const strings = 'browsers preset count seed shard family mode channel midi-step instruments depth rounds burst viewport timeout max-p95 max-gap-ms min-clock-percent max-underruns settle-ms gap-ms cadence-ms drain-ms out'
  const flags = 'debug profile list resume help live-rack'
  const { values: v } = parseArgs({ args, options: Object.fromEntries([
    ...strings.split(' ').map(key => [key, { type: 'string' }]),
    ['omit-insert', { type: 'string', multiple: true }],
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
  if (v['omit-insert']?.length > 1) throw Error('Specify --omit-insert only once')
  const omitInsert = v['omit-insert'] && choice('omit-insert', v['omit-insert'][0], omissions)
  // Device edits sample installed rows, so removing one would change later gestures.
  if (omitInsert && (!v.mode || v.mode === 'storm' || v.mode === 'mix'))
    throw Error('--omit-insert requires an explicit mode other than storm or mix')
  const seed = integer('seed', v.seed ?? 314159, 0, 0xffffffff)
  const count = integer('count', v.count ?? defaults.count, 1, 10000)
  const shard = (v.shard ?? '1/1').split('/')
  if (shard.length !== 2) throw Error('--shard expects index/total')
  const total = integer('shard', shard[1], 1, count)
  const part = integer('shard', shard[0], 1, total)
  if (v.mode !== 'midi' && (v.channel !== undefined || v['midi-step'] !== undefined))
    throw Error('--channel and --midi-step require --mode midi')
  const midiStep = v['midi-step'] === undefined ? undefined : choice('midi-step', v['midi-step'], ['pan', 'volume', 'repeat'])
  const settleMs = integer('settle-ms', v['settle-ms'] ?? 0, 0, 60000)
  const gapMs = integer('gap-ms', v['gap-ms'] ?? 0, 0, 60000)
  const cadenceMs = v['cadence-ms'] === undefined ? undefined : integer('cadence-ms', v['cadence-ms'], 1, 60000)
  if (cadenceMs && gapMs) throw Error('Use either --cadence-ms or --gap-ms')
  const drainMs = integer('drain-ms', v['drain-ms'] ?? 0, 0, 60000)
  const maxGapMs = v['max-gap-ms'] === undefined ? undefined : integer('max-gap-ms', v['max-gap-ms'], 1, 60000)
  const minClockPercent = v['min-clock-percent'] === undefined ? undefined : integer('min-clock-percent', v['min-clock-percent'], 1, 100)
  const cases = []
  // Enumerate every family × edit pattern twice per 40 cases, at opposite sizes.
  // Derive everything from the global index so retries never depend on shard count.
  // Rotate the assignment each block. Four workers should not pin drums to one VM.
  for (let i = 0; i < count; i++) {
    if ((i + Math.floor(i / total)) % total !== part - 1) continue
    const viewport = choice('viewport', v.viewport ?? ((i + Math.floor(i / 20)) % 2 ? 'phone' : 'desktop'), ['phone', 'desktop'])
    const family = choice('family', v.family ?? families[i % families.length], families)
    const mode = choice('mode', v.mode ?? modes[i % modes.length], allModes)
    const instruments = liveRack
      ? integer('instruments', v.instruments ?? 32, 18, 32)
      : integer('instruments', v.instruments ?? defaults.instruments[i % defaults.instruments.length], 1, 32)
    if (mode === 'route' && instruments < 2) throw Error('--mode route requires at least two instruments')
    const tracks = Math.min(16, instruments)
    const channel = v.channel === undefined ? undefined : integer('channel', v.channel, 1, tracks)
    const depth = integer('depth', v.depth ?? defaults.depth[Math.floor(i / 3) % defaults.depth.length], 1, 8)
    const rounds = integer('rounds', v.rounds ?? defaults.rounds, 1, 10000)
    const burst = integer('burst', v.burst ?? defaults.burst, 1, 128)
    const timeout = integer('timeout', v.timeout ?? ({ smoke: 120, stress: 300, soak: 900 })[preset], 1, 3600)
    if (settleMs + (cadenceMs ? cadenceMs * (rounds - 1) : gapMs * rounds) + drainMs >= timeout * 1000)
      throw Error('Requested waits must fit within --timeout')
    const maxP95 = v['max-p95'] === undefined ? null : integer('max-p95', v['max-p95'], 1, 60000)
    const maxUnderruns = v['max-underruns'] === undefined ? null : integer('max-underruns', v['max-underruns'], 0, 1000000)
    const [width, height] = viewport === 'phone' ? [390, 844] : [1440, 900]
    const config = { seed: (seed + i) >>> 0, family, mode, instruments, tracks, depth, rounds, burst, width, height,
      timeout, maxP95, maxUnderruns, debug: v.debug, profile: v.profile }
    if (liveRack) config.liveRack = true
    if (omitInsert) config.omitInsert = omitInsert
    if (channel) config.channel = channel
    if (midiStep) config.midiStep = midiStep
    if (settleMs) config.settleMs = settleMs
    if (gapMs) config.gapMs = gapMs
    if (cadenceMs) config.cadenceMs = cadenceMs
    if (drainMs) config.drainMs = drainMs
    if (minClockPercent) config.minClockPercent = minClockPercent
    if (maxGapMs) config.maxGapMs = maxGapMs
    for (const browser of browsers) {
      const id = [browser, config.seed, family, mode, viewport].join('-') +
        (liveRack ? '-live' : '') + (channel ? '-ch' + channel : '') + (midiStep ? '-' + midiStep : '') +
        (omitInsert ? '-without-' + omitInsert : '') + (cadenceMs ? '-every-' + cadenceMs : '')
      const replay = [
        'node tests/music-stress/run.mjs', '--browsers', browser, '--seed', config.seed, '--family', family,
        '--mode', mode, '--viewport', viewport, '--instruments', instruments, '--depth', depth, '--rounds', rounds,
        '--burst', burst, '--timeout', timeout, ...(maxP95 ? ['--max-p95', maxP95] : []),
        ...(minClockPercent ? ['--min-clock-percent', minClockPercent] : []),
        ...(maxGapMs ? ['--max-gap-ms', maxGapMs] : []),
        ...(channel ? ['--channel', channel] : []), ...(midiStep ? ['--midi-step', midiStep] : []),
        ...(settleMs ? ['--settle-ms', settleMs] : []), ...(gapMs ? ['--gap-ms', gapMs] : []),
        ...(cadenceMs ? ['--cadence-ms', cadenceMs] : []), ...(drainMs ? ['--drain-ms', drainMs] : []),
        ...(maxUnderruns === null ? [] : ['--max-underruns', maxUnderruns]),
        ...(liveRack ? ['--live-rack'] : []),
        ...(omitInsert ? ['--omit-insert', omitInsert] : []),
        ...(v.debug ? ['--debug'] : []), ...(v.profile ? ['--profile'] : []),
      ].join(' ')
      cases.push({ id, browser, config, replay })
    }
  }
  return { cases, part, total, expected: count * browsers.length, list: v.list, out: v.out, resume: v.resume }
}
