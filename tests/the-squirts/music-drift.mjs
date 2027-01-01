// Capture the kernels with the same host switches WaterfallMusic gives its strips.
// The SDK build supplies its isolated install. The release lab uses the checkout.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { db, defaults, modules, rate } from '../music-dsp.mjs'
import { musicSound as host, play } from './gear.mjs'
import { roomPower } from './room-decay.mjs'
import { amplitude } from './fingerprint.mjs'
import { block, source } from './probes.mjs'
import { columns, measure, validate } from './response.mjs'

const scene = '@waterfallsim/studio/scene/'
const paths = {
  analysis: 'dsp-analysis', inn: 'constellation/highmist', cavern: 'constellation/cavern',
  hole: scene + 'blkhole-design', orbit: scene + 'blkhole-processor',
  mist: scene + 'mistbank-design', room: scene + 'mistbank-processor',
  design: scene + 'reverb-design', network: scene + 'room-network',
  space: scene + 'space-design', dub: scene + 'space-insert', cloud: scene + 'spacedub', tape: scene + 'space-echo',
  boards: scene + 'vintage-design', filter: scene + 'vintage-filter', eq: scene + 'vintage-kernel',
  warmth: scene + 'audiowarmer-catalog', heat: scene + 'audiowarmer-processor',
  avenue: scene + 'avenue', channel: scene + 'avenue-kernel', calibration: scene + 'avenue-tuning',
}
const format = 'WaterfallMusic/sound/2'
const round = x => Number(x.toFixed(5)) + 0
const level = x => round(Math.max(-140, db(x)))

function click(frames, side = 'l', peak = .25) {
  const pair = { l: new Float32Array(frames), r: new Float32Array(frames), stop: 1 }
  pair[side][0] = peak
  return pair
}

// A faint precursor can move thousands of samples without moving the main
// reflection. Log onset, energy arrival and peak independently on both ears.
function arrival(x) {
  let peak = 0, total = 0
  for (let i = 0; i < x.length; i++) {
    total += x[i] ** 2
    if (Math.abs(x[i]) > Math.abs(x[peak])) peak = i
  }
  let sum = 0
  const onePercent = total ? x.findIndex(s => {
    sum += s * s
    return sum >= total * .01
  }) : -1
  return {
    first: x.findIndex(s => Math.abs(s) > 1e-6),
    onePercent,
    peak: total ? peak : -1,
  }
}

// RMS of a window in the untrimmed wet capture, zero-based sample frames.
function windowDb({ l, r }, lo, hi) {
  let energy = 0
  for (let i = lo; i < hi; i++) energy += l[i] ** 2 + r[i] ** 2
  return level(Math.sqrt(energy / (2 * (hi - lo))))
}

export async function captureMusic(installed) {
  const m = await modules(paths, [], installed)
  const cases = {}
  function render(name, unit, input, changes = new Map(), hz = rate) {
    if (Object.hasOwn(cases, name)) throw Error('Duplicate music probe ' + name)
    const out = play((l, r, a, b, i) => {
      if (changes.has(i)) unit.update(changes.get(i))
      unit.process(i / hz, l, r, a, b)
    }, input)
    const row = measure(input, out, hz)
    validate(row, name)
    const values = Object.fromEntries(columns.map((key, i) => [key, row[i]]))
    const readings = { correlation: round(values.correlation) }
    for (const key of ['peak', 'rms', 'step', 'side', 'low', 'body', 'high']) readings[key + 'Db'] = level(values[key])
    for (const side of ['l', 'r']) {
      const x = out[side]
      readings[side + 'Db'] = level(Math.sqrt(x.reduce((sum, s) => sum + s * s, 0) / x.length))
      // A polarity reversal can leave every magnitude and stereo ratio intact.
      const strongest = x.reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a, 0)
      readings[side + 'Polarity'] = Math.abs(strongest) < 1e-6 ? 0 : Math.sign(strongest)
    }
    cases[name] = readings
    return { readings, out }
  }
  function wet(name, unit, input, changes, hz = rate) {
    const { readings, out } = render(name, unit, input, changes, hz)
    for (const side of ['l', 'r']) {
      for (const [event, i] of Object.entries(arrival(out[side]))) readings[side + '_' + event + 'Frame'] = i
    }
    readings.first80msDb = windowDb(out, 0, .08 * hz)
    readings.last100msDb = windowDb(out, out.l.length - .1 * hz, out.l.length)
    return { readings, out }
  }

  const mist = { ...m.mist.mistbank.defaults, cubicRoomModulation: host.cubicRoomModulation,
    audioTempo: 120, audioMistMix: 100, audioMistDuck: 0, audioMistPre: 0, audioMistClock: 0,
    audioMistValve: 0, audioMistEarlyMotion: 0, audioMistLateMotion: 0, audioMistBypass: 0 }
  for (const hz of [44100, rate, 96000]) {
    for (const pre of [0, 19]) {
      const unit = m.room.makeMistbank(hz, { ...mist, audioMistPre: pre })
      wet(`MISTBANK/${hz}/pre-${pre}`, unit, click(Math.ceil(hz * .4)), undefined, hz)
    }
  }
  // A return can start on the same sample yet build up differently or
  // lose its top octave much sooner. Keep motion and ducking as stored.
  for (const hz of [44100, rate, 96000]) {
    for (const [preset, seconds] of [['Lead in marble', 5], ['Lantern choir', 9]]) {
      const name = `MISTBANK/${hz}/${preset}`
      if (!Object.hasOwn(m.mist.mistbankPresets, preset)) throw Error('Missing preset ' + preset)
      const state = { ...m.mist.mistbank.defaults, ...m.mist.mistbankPresets[preset],
        cubicRoomModulation: host.cubicRoomModulation, audioTempo: 120, audioMistMix: 100, audioMistBypass: 0 }
      const { readings, out } = wet(name, m.room.makeMistbank(hz, state), click(seconds * hz), undefined, hz)
      const decay = band => m.analysis.impulseDecay(roomPower(out, hz, band), hz, 30)
      const full = decay(0)
      if (full.medianMs === null) throw Error(name + ' has no wet return')
      readings.medianMs = round(full.medianMs)
      readings.earlyPercent = round(full.earlyPercent)
      for (const band of [1000, 4000]) {
        const fit = decay(band)
        if (fit.seconds === null) throw Error(`${name} has no reliable T30 at ${band} Hz`)
        readings[`t30_${band}Ms`] = round(fit.seconds * 1000)
      }
    }
  }
  for (const side of ['l', 'r']) for (const diffusion of [0, 1, 100]) {
    const state = { ...mist, audioMistLateLevel: -60, audioMistCross: 0, audioMistEarlySize: 50,
      audioMistEarlyDiffusion: diffusion }
    wet(`MISTBANK/early-${side}-${diffusion}`, m.room.makeMistbank(rate, state), click(16384, side))
  }
  const moving = { ...mist, audioMistLateMotion: 65 }
  const large = { ...moving, audioMistLateSize: 94 }
  const turn = new Map([[6144, large], [6912, moving], [19200, { ...moving, audioMistLateGain: 12 }]])
  wet('MISTBANK/size-reverse-shelf', m.room.makeMistbank(rate, moving), click(2 * rate), turn)
  // A two-second window misses changes far down a feedback loop. Measure the
  // last second and the share after two seconds without assuming a single RT60.
  const tail = { ...mist, audioMistEarlyLevel: -60, audioMistLateSize: 100, audioMistFeedback: 100 }
  const long = wet('MISTBANK/long', m.room.makeMistbank(rate, tail), click(15 * rate))
  long.readings.lastSecondDb = windowDb(long.out, 14 * rate, 15 * rate)
  long.readings.afterTwoSecondsDb = windowDb(long.out, 2 * rate, 15 * rate)
  for (const room of m.design.rooms.filter(r => r.program)) {
    const p = m.design.reverbPresets[room.name]
    const state = { ...p, program: room.program, seconds: p.audioTail || room.seconds,
      denseRoomDiffusion: host.denseRoomDiffusion }
    wet('Reverb/' + room.program, m.network.roomNetwork(rate, state), click(rate))
  }

  // These three kernels take buffers first. Cavern also needs the block clock.
  for (const model of [0, 1, 2, 3]) {
    const state = { ...m.hole.blkhole.defaults, audioHolePre: 0, audioHoleMix: 100, audioHoleDuck: 0,
      audioHoleModel: model, audioHoleBypass: 0 }
    const unit = m.orbit.holeKernel(rate, state)
    wet('BLKH0LE/' + model, { process: (_, ...args) => unit.process(...args) }, click(rate))
  }
  const inn = m.inn.mistKernel(rate)
  inn.update(m.inn.roomPlan({ ...defaults(m.inn.device), pre: 0, pitch: 7 }, rate))
  wet('High Mist Inn/pitched', { process: (_, ...args) => inn.process(...args) }, click(rate))
  const cavern = m.cavern.cavernKernel(rate)
  const plan = m.cavern.circuit({ ...defaults(m.cavern.device), span: 72, feedback: 84 }, rate)
  cavern.receive({ plan, clear: false, tap: false })
  wet('Cavern Clubhouse/feedback', { process: (time, ...args) => cavern.process(...args, time) }, click(rate))

  function dub(state) {
    return m.dub.dubKernel(rate, state, m.cloud.cloudKernel, m.tape.echoKernel,
      m.space.echoTime, m.space.echoTransport(), m.tape.echoParts)
  }
  const base = { ...m.space.dubDefaults, audioTempo: 120, audioDubBypass: 0, audioDubCut: 0,
    audioDubMix: 100, extraOversampling: host.extraOversampling }
  const spacing = Math.round(.143 * rate)
  const tape = { ...base, audioDubModel: 2, audioEchoModel: 0, audioEchoClock: 0, audioEchoTime: 143,
    audioEchoDrive: 55, audioEchoFeedback: 0, audioEchoAge: 0, audioEchoCross: 0, audioEchoDuck: 0,
    audioEchoSpring: 0, audioEchoMode: 10 }
  for (let mode = 0; mode < 12; mode++) {
    const unit = dub({ ...tape, audioEchoMode: mode })
    const { readings, out } = wet('ME-201/selector-' + (mode + 1), unit, click(23040))
    for (let head = 1; head <= 3; head++) {
      const start = head * spacing - 480
      const peak = arrival(out.l.subarray(start, start + 960)).peak
      readings['head' + head + 'Frame'] = peak < 0 ? -1 : peak + start
    }
  }
  const springOnly = { ...tape, audioEchoMode: 11 }
  wet('ME-201/open-at-200ms', dub(springOnly), click(23040), new Map([[9600, tape]]))
  for (const coils of [0, 1]) {
    const state = { ...springOnly, audioEchoCoils: coils, audioEchoSpring: 40 }
    wet('ME-201/spring-' + coils, dub(state), click(rate))
  }
  for (const name of ['Deep space · 1968', 'Machine · Night flight']) {
    const state = { ...base, ...m.space.spacePresets.SPACEDUB[name] }
    const moves = new Map([[rate * 2, { ...state, audioDubRegen: 0 }]])
    const { readings, out } = wet('SPACEDUB/' + name, dub(state), click(4 * rate), moves)
    readings.beforeReleaseDb = windowDb(out, rate * 1.5, rate * 2)
    readings.afterReleaseDb = windowDb(out, rate * 2, rate * 2.5)
  }

  // Calibrate the response against our own quiet impulse. In particular the
  // change with Cut already up cannot be inferred from the Lift-only curve.
  for (const id of ['program', 'programEx', 'console']) {
    const board = m.boards.vintageUnits.find(b => b.id === id)
    const positions = id === 'console'
      ? [-14, 14].flatMap(b => [0, 2].map(bQ => ({ b, bQ, bHz: 966 })))
      : [0, 10].flatMap(dip => [0, 10].map(lift => ({ dip, lift, bass: 60 })))
    for (const setting of positions) {
      const values = { ...m.boards.starting(board), color: 0, ...setting }
      const plan = m.filter.vintagePlan({ id, on: true, values }, rate)
      const n = 8192, peak = .0125
      const name = 'EQ+/' + board.name + '/' + Object.entries(setting).map(([key, v]) => key + '=' + v).join(',')
      const { readings, out } = render(name, m.eq.makeVintage(rate, plan), click(n, 'l', peak))
      // amplitude() pools two channels and scales by 2/N. Only L was excited.
      for (const bin of [9, 13, 42, 165, 322, 1024]) {
        const hz = bin * rate / n
        readings[hz + 'HzDb'] = level(amplitude(out, hz) * n / (Math.SQRT2 * peak))
      }
    }
  }

  // A window over 33 periods rejects phase effects on the settled level.
  // Measure the gliding sidechain separately from the driven compressor.
  const tone = Float32Array.from({ length: 4 * rate }, (_, i) => .25 * Math.sin(2 * Math.PI * 33 * i / rate))
  const burst = source({ rate, seed: 1973, probe: 'overload', field: 'stereo', active: .5, seconds: .6 })
  function dynamics(name, unit, moves) {
    const { readings, out } = render(name, unit, burst, moves)
    readings.loudDb = windowDb(out, 4800, 9600)
    readings.quietDb = windowDb(out, 10880, 16384)
    readings.reentryDb = windowDb(out, 16800, 18000)
  }
  for (const bands of [0, 1]) {
    const state = { ...m.warmth.audiowarmer.defaults, audioWarmBands: bands, audioWarmBypass: 0,
      audioWarmDrive: 12, audioWarmNoise: 0, followSteps: host.followSteps }
    dynamics('AUDIOWARMER/bands-' + bands, m.heat.makeWarmth(rate, state),
      new Map([[6144, { ...state, audioWarmDrive: 24 }], [16384, state]]))
  }
  for (const [profile, tuning] of [['Stock', undefined], ['Next', m.calibration.avenueNext]]) {
    const listen = hz => ({ ...m.avenue.avenueDefaults(), power: 1, quality: 1, LimiterOn: 1,
      Llisten: 1, Rlisten: 1, Lsc: 1, Rsc: 1, LhpOn: 1, RhpOn: 1, Lhp: hz, Rhp: hz })
    const key = m.channel.avenueKernel(rate, listen(25), { tuning })
    const up = 480 * block, down = 960 * block
    const { readings, out } = render(`Avenue/${profile}/sidechain-33Hz`, key,
      { l: tone, r: tone, stop: down }, new Map([[up, listen(48)], [down, listen(25)]]))
    readings.hp25Db = windowDb(out, up - rate, up)
    readings.hp48Db = windowDb(out, down - rate, down)
    readings.returnDb = windowDb(out, 3 * rate, 4 * rate)
    readings.upDb = windowDb(out, up, up + 4096)
    readings.downDb = windowDb(out, down, down + 4096)
    for (const style of [0, 1, 2]) {
      const patch = { ...m.avenue.avenueDefaults(), power: 1, ToneOn: 1, FilterOn: 1, style,
        Lgain0: 4, Rgain2: -3, LhighPass: 2, RlowPass: 3, LimiterOn: 1, LimiterMode: 1,
        Lratio: 77, Rratio: 77, Lmix: 100, Rmix: 100, Lsc: 1, LhpOn: 1, Lhp: 25 }
      dynamics(`Avenue/${profile}/style-${style}`, m.channel.avenueKernel(rate, patch, { tuning }),
        new Map([[6144, { ...patch, Lhp: 48 }], [16384, patch]]))
    }
  }
  return { format, rate, block, cases }
}

// Compare in physical units. A channel that disappears has event frame -1,
// so an absent peak cannot pass as a peak on the first sample.
function tolerance(metric) {
  if (metric.endsWith('Frame') || metric.endsWith('Polarity')) return 0
  if (metric === 'medianMs') return 1.5
  if (metric === 'earlyPercent') return .25
  if (metric === 't30_1000Ms' || metric === 't30_4000Ms') return 25
  if (metric === 'correlation') return .01
  if (metric.endsWith('HzDb')) return .05
  if (metric.startsWith('last') || metric === 'afterTwoSecondsDb') return .4
  if (metric.endsWith('Db')) return .2
  throw Error('Unknown Music measurement ' + metric)
}

export function compareMusic(before, after) {
  for (const data of [before, after]) {
    if (data.format !== format || data.rate !== rate || data.block !== block || !Object.keys(data.cases).length)
      throw Error('Incompatible WaterfallMusic sound reference')
  }
  const changes = []
  for (const id of new Set([...Object.keys(before.cases), ...Object.keys(after.cases)])) {
    const a = before.cases[id], b = after.cases[id]
    if (!a || !b) {
      changes.push({ id, metric: 'case', before: !!a, after: !!b })
      continue
    }
    for (const metric of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const x = a[metric], y = b[metric], limit = tolerance(metric)
      if (!Number.isFinite(x) || !Number.isFinite(y)) throw Error(`Invalid measurement ${id} ${metric}`)
      if (metric.endsWith('Db') && Math.max(x, y) < -130) continue
      const delta = round(y - x)
      if (Math.abs(delta) > limit) changes.push({ id, metric, before: x, after: y, delta, tolerance: limit })
    }
  }
  return changes
}

// One line per probe keeps a reviewed tuning change local in a diff. Never
// write the baseline from a build, even on the first run or after a failure.
export function serializeMusic({ cases, ...header }) {
  const rows = Object.entries(cases).map(([key, row]) => `    ${JSON.stringify(key)}: ${JSON.stringify(row)}`)
  return JSON.stringify({ ...header, cases: {} }, null, 2).replace('  "cases": {}',
    `  "cases": {\n${rows.join(',\n')}\n  }`) + '\n'
}

export async function checkMusic(root, installed) {
  const reference = JSON.parse(readFileSync(new URL('./music-reference.json', import.meta.url), 'utf8'))
  const actual = await captureMusic(installed)
  writeFileSync(join(root, 'music.json'), serializeMusic(actual), { flag: 'wx' })
  const changes = compareMusic(reference, actual)
  const report = join(root, 'music-changes.json')
  writeFileSync(report, JSON.stringify(changes, null, 2) + '\n', { flag: 'wx' })
  if (changes.length) {
    console.error(changes.slice(0, 5))
    throw Error(`${changes.length} WaterfallMusic sound changes outside tolerance. Inspect ${report}`)
  }
  const count = Object.keys(actual.cases).length
  console.log('WaterfallMusic checked', count, installed ? 'installed' : 'source', 'sound probes in', root)
  return count
}
