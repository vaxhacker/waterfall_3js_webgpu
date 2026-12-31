import { isLinearPhase, masterCoefficients, masterDelay, sectionCoefficients } from '@waterfallsim/sdk/audio/mastering'
import { designMoving, isMovingPlan, isSpectralPlan, movingCascade, movingPath, prepareMoving, readyPlan } from '@waterfallsim/sdk/audio/eq/moving-path'
import { masteringLane, prepareMinimum } from '@waterfallsim/sdk/audio/eq/mastering-path'
import { atAudioTime, audioNodes, stereoAnalysers, stereoSpectrum } from '@waterfallsim/sdk/audio/nodes'
import { eqDelay, eqPlan, inputEQDefaults, movingSections, outputEQDefaults, type EQBus, type EQSolo, type Tuning } from '@waterfallsim/sdk/audio/eq/bands'

type Plan = ReturnType<typeof eqPlan>
type Bank = Plan['common']
/** All that one lane goes through beside its moving bands: filters, and the level behind them. */
interface Still { bank: Bank; level: number }

function sameSection(a: Bank[number], b: Bank[number]) {
  return a.type === b.type && a.hz === b.hz && a.q === b.q && a.gain === b.gain && a.around === b.around &&
    (a.analog === b.analog || !!a.analog?.every((v, k) => v === b.analog?.[k]))
}
// Identical shapes keep their history on every knob movement. Topology
// changes get a separate, short crossfade rather than a live type switch.
function sameBank(a: Bank, b: Bank, glides: (from: Bank[number], to: Bank[number]) => boolean) {
  return a.length === b.length && a.every((section, i) => {
    const next = b[i]!
    return section.type === next.type && (sameSection(section, next) || glides(section, next))
  })
}

/** Beside the middle of a filter, where a narrow or steep one changes most. */
const beside = [.8, .91, .96, .985, .995, 1, 1.005, 1.015, 1.04, 1.1, 1.25]
/** Every third of an octave from 20 Hz, for what several filters do together. */
const spread = Array.from({ length: 31 }, (_, i) => 20 * 2 ** (i / 3))
/** -40 dB. Below that a filter lets nothing through that a band could bring back. */
const silence = 1e-4

/** The power that filters let through one after the other. A place is sin² of
 * half its angle: 0 at 0 Hz, 1 at half the rate. */
function through(filters: ReturnType<typeof masterCoefficients>[], places: ArrayLike<number>) {
  const power = new Float64Array(places.length).fill(1)
  for (const [b0, b1, b2, a0, a1, a2] of filters) {
    // |H|² is one square polynomial over another.
    const b = 4 * (b0 * b1 + b1 * b2 + 4 * b0 * b2), a = 4 * (a0 * a1 + a1 * a2 + 4 * a0 * a2)
    const low = (b0 + b1 + b2) ** 2, high = 16 * b0 * b2, below = (a0 + a1 + a2) ** 2, above = 16 * a0 * a2
    for (let i = 0; i < places.length; i++) {
      const s = places[i]!
      power[i]! *= (low - s * (b - s * high)) / (below - s * (a - s * above))
    }
  }
  return power
}
const sine = (hz: number, rate: number) => Math.sin(Math.PI * Math.min(.49, hz / rate)) ** 2

/** What two banks let through, as power, at every place where they can differ.
 * Filters that are the same in both do not count. Nothing for other kinds. */
function compared(a: Bank, b: Bank, rate: number, engine: number) {
  if (a.length !== b.length || a.some(({ type }, i) => type !== b[i]!.type)) return
  const turned = a.flatMap((section, i) => sameSection(section, b[i]!) ? [] : [[section, b[i]!] as const])
  if (!turned.length) return [[1], [1]] as const
  // The parts of a steep band stand beside its middle, where all of them together do most.
  const all = turned.flat(), middles = Array.from(new Set(all.map(({ hz, around = hz }) => around)))
  const places = new Set([...spread, ...all.map(({ hz }) => hz), ...middles.flatMap(hz => beside.map(x => x * hz))])
  // Near half the rate those parts move closer together: they keep their distance from the middle only on the analog scale.
  for (const { hz, around } of all) if (around) places.add(rate / Math.PI * Math.atan(Math.tan(Math.PI * Math.min(.49, around / rate)) * hz / around))
  const angles = Array.from(places, hz => sine(hz, rate))
  const side = (which: 0 | 1) => through(turned.map(pair => sectionCoefficients(pair[which], rate, engine)), angles)
  return [side(0), side(1)] as const
}
/** Next to a filter that is further away than this, in dB, no band may open. It
 * could be heard together with one that still makes room for it. */
const step = 3, ratio = 10 ** (step / 10)
/** Whether two lanes with these levels stay within that step of each other everywhere. */
function close(powers: ReturnType<typeof compared>, first: number, second: number) {
  if (!powers) return false
  const [one, two] = powers
  for (let i = 0; i < one.length; i++) {
    const a = one[i]! * first * first + silence, b = two[i]! * second * second + silence
    if (a > b * ratio || b > a * ratio) return false
  }
  return true
}

/** The time constant of the filters of Classic, and of the level of a lane. */
const glide = .018, levelGlide = .006
/** What is left of a glide at the moments when it is looked at on its way. Two
 * bells that change places are both in the middle at one half. */
const onTheWay = [.9, .75, .6, .5, .4, .25, .1]
/** Between two settings of the same filters, with this part of the way left. */
function between(from: Still, to: Still, left: number): Still {
  // The last ten thousandth, 80 dB below the change, counts as arrived.
  if (left < 1e-4) return to
  const level = to.level + (from.level - to.level) * left ** (glide / levelGlide)
  if (sameBank(from.bank, to.bank, () => false)) return { level, bank: to.bank }
  return { level, bank: to.bank.map((end, i) => {
    const { hz, q, gain } = from.bank[i]!
    // The resonance of a cut glides in dB.
    const width = end.type === 'highpass' || end.type === 'lowpass' ? end.q * (q / end.q) ** left : end.q + (q - end.q) * left
    return { ...end, hz: end.hz + (hz - end.hz) * left, q: width, gain: end.gain + (gain - end.gain) * left }
  }) }
}

/** Where filters are on their way, worked out as the browser does. A glide that
 * was asked for can begin later. */
function course(first: Still, rate: number, engine: number) {
  let at = first, goal = first, since = 0
  const ahead: { to: Still; start: number }[] = []
  const left = (seconds: number) => Math.exp(-seconds / glide)
  function run(now: number) {
    while (ahead.length && ahead[0]!.start <= now) {
      const { to, start } = ahead.shift()!
      at = between(at, goal, left(start - since))
      goal = to
      since = start
    }
    at = between(at, goal, left(now - since))
    since = now
  }
  return {
    aim(to: Still, now: number, start: number) {
      run(now)
      // While the clock stands still, only the last of many edits is ever played.
      if (ahead.at(-1)?.start === start) ahead.pop()
      // Filters that stay as they are need no second look.
      const { bank } = ahead.at(-1)?.to ?? goal
      ahead.push({ to: sameBank(bank, to.bank, () => false) ? { ...to, bank } : to, start })
    },
    /** Whether they play these settings, or nearly, from now on. All that they
     * pass counts, up to a new glide that starts after so many seconds. */
    near(next: Still, now: number, lead: number) {
      run(now)
      const known = new Map<Bank, ReturnType<typeof compared>>()
      const fits = ({ bank, level }: Still) => {
        if (!known.has(bank)) known.set(bank, compared(bank, next.bank, rate, engine))
        return close(known.get(bank), level, next.level)
      }
      let from = at
      if (!fits(from)) return false
      const legs = [{ to: goal, start: now }, ...ahead]
      for (const [i, { to: end, start }] of legs.entries()) {
        const time = (legs[i + 1]?.start ?? Infinity) - start, last = left(time)
        // Without the change they go all the way.
        if (from !== end && !onTheWay.every(rest => rest <= last || fits(between(from, end, rest)))) return false
        if (time < Infinity) from = between(from, end, last)
        else if (!fits(end)) return false
        else from = between(from, end, left(Math.max(0, now + lead - start)))
        if (!fits(from)) return false
      }
      // With it they turn here. The mastering engines do not glide, they get a new path.
      return !!engine || onTheWay.every(rest => fits(between(from, next, rest)))
    },
  }
}

/** The filters that moving bands of a lane have at rest. The still path plays them. */
const restingBank = ({ moving, spectral }: Plan['lanes'][0]) => [...moving, ...spectral]
  .filter(({ gain }) => gain).flatMap(band => movingSections(band, band.gain * band.scale))

// While a dial turns, most filters stay as they are. A matched one takes the longest to design.
const designed = new Map<string, ReturnType<typeof masterCoefficients>>()
function coefficients(section: Bank[number], rate: number, engine: number, doubled = false) {
  const { type, hz, q, gain, analog, around } = section, name = [type, hz, q, gain, analog, around, rate, engine, doubled].join()
  const known = designed.get(name)
  if (known) return known
  if (designed.size > 512) designed.clear()
  const filter = sectionCoefficients(section, rate, engine, doubled)
  designed.set(name, filter)
  return filter
}

/** Whether two plans let through nearly the same at rest, whatever filters they have. */
function alike(a: Plan, b: Plan, rate: number) {
  return a.mode === b.mode && a.engine === b.engine && a.lanes.every((lane, i) => {
    const other = b.lanes[i]!, one = [...a.common, ...lane.filters], two = [...b.common, ...other.filters]
    const places = [...spread, ...[...one, ...two].flatMap(({ hz }) => beside.map(x => x * hz))].map(hz => sine(hz, rate))
    const power = (bank: Bank) => through(bank.map(section => coefficients(section, rate, a.engine)), places)
    return close([power(one), power(two)], lane.level, other.level)
  })
}

/** Whether every band that moves in `next` moves alike in `plan`, whatever it does at rest. */
function movesIn(plan: Plan | undefined, next: Plan) {
  const name = (band: Plan['lanes'][0]['moving'][0]) => JSON.stringify({ ...band, gain: 0 })
  return next.lanes.every((lane, i) => (['moving', 'spectral'] as const).every(kind => {
    const known = plan ? plan.lanes[i]![kind].map(name) : []
    return lane[kind].every(band => known.includes(name(band)))
  }))
}

/** Each occurrence needs its own history, even in a stack of identical bells. */
function match(bank: Bank, past: Bank) {
  const used = new Set<number>()
  return bank.map(section => {
    const index = past.findIndex((old, i) => !used.has(i) && sameSection(section, old))
    if (index >= 0) used.add(index)
    return index
  })
}

/** How much of its start a filter still has in it after one sample. */
function remains([, , , a0, a1, a2]: ReturnType<typeof masterCoefficients>) {
  const root = a1 * a1 - 4 * a0 * a2
  return root < 0 ? Math.sqrt(a2 / a0) : (Math.abs(a1) + Math.sqrt(root)) / (2 * a0)
}

/** Keep a steep slope together, in its designed order. Its slowest pole
 * sets how much ringing the whole band can have. */
function sameSlope(a: Bank[number], b: Bank[number]) {
  return a.type === b.type && (passes(b) || !!b.analog) && (a.around ?? a.hz) === (b.around ?? b.hz)
}
function byDecay(bank: Bank, plan: Plan, rate: number, longestFirst: boolean) {
  const groups: { sections: Bank; radius: number }[] = []
  for (const section of bank) {
    const radius = remains(coefficients(section, rate, plan.engine, plan.oversample))
    const group = groups.at(-1), last = group?.sections[0]
    if (group && last && sameSlope(last, section)) {
      group.sections.push(section)
      group.radius = Math.max(group.radius, radius)
    } else groups.push({ sections: [section], radius })
  }
  groups.sort((a, b) => longestFirst ? b.radius - a.radius : a.radius - b.radius)
  return groups.flatMap(group => group.sections)
}

/** A crossfade before a native filter changes what it hears. Keep the fade
 * after it if the edit changes its input appreciably around its resonance. */
function steadyTail(before: Bank, after: Bank, tail: Bank, rate: number) {
  if (!tail.length) return 0
  const places = tail.map(section => sine(section.hz, rate))
  const power = (bank: Bank) => through(bank.map(section => masterCoefficients(
    section.type.endsWith('shelf') ? { ...section, q: Math.SQRT1_2 } : section, rate)), places)
  const a = power(before), b = power(after)
  // Less than a tenth of a dB. A treble filter that has to move the
  // junction need not take a bass filter behind it along.
  const last = a.findLastIndex((v, i) => Math.abs(v - b[i]!) >= .02 * Math.max(v, b[i]!, silence))
  return tail.length - last - 1
}

/** Seconds until the resting filters of moving bands, and all bells, shelves and
 * notches that cut beside them, have built up so far that all of them together
 * miss less than 1 dB. Only count empty filters. A deep narrow cut in
 * the bass lets its note through until then, and a band that is up at the same
 * place would make that note louder by as much. At most a quarter of a second. */
function settling(plan: Plan, rate: number, kept = new Set<Bank[number]>()) {
  const empty = (bank: Bank) => bank.filter(section => !kept.has(section))
  const dips = empty([...plan.common, ...plan.lanes.flatMap(({ filters }) => filters)]).filter(section =>
    section.type === 'notch' || (section.gain < 0 && !passes(section)))
  const sections = [...plan.lanes.flatMap(lane => {
    const resting = restingBank(lane), found = match(resting, lane.filters)
    return resting.filter((_, i) => !kept.has(lane.filters[found[i]!]!))
  }), ...dips]
  let longest = 0
  for (const section of sections) {
    const filter = coefficients(section, rate, plan.engine), radius = remains(filter)
    // An empty filter plays the sound as it is. Where it does most that is off by this much, against what it plays in the end.
    const missing = Math.max(...Array.from(through([filter], [0, sine(section.hz, rate), 1]), power => {
      // The middle of a notch can come out a little below 0.
      const level = Math.sqrt(Math.max(0, power))
      return Math.abs(1 - level) / Math.max(level, .01)
    }))
    const left = .1 / sections.length / missing
    if (left < 1 && radius > 0) longest = Math.max(longest, Math.log(left) / Math.log(radius) / rate)
  }
  if (longest < .25) for (const lane of plan.lanes) longest = Math.max(longest, closing(plan, lane, rate, kept), rising(plan, lane, rate, kept))
  return Math.min(.25, longest)
}
const passes = ({ type }: Bank[number]) => type === 'highpass' || type === 'lowpass'

/** A fast attack can outrun the ringing of a cut behind it. Let the new
 * movement go through that cut on its own before anyone hears it. */
function opensIntoCut(from: Plan, next: Plan, rate: number) {
  if (!next.engine || isLinearPhase(next.engine)) return false
  return next.lanes.some((lane, i) => lane.moving.some(band => {
    const old = from.lanes[i]!.moving.find(other => other.id === band.id)
    if (band.range * band.scale <= step || !old || band.threshold === undefined ||
      old.threshold === undefined || old.threshold - band.threshold <= step) return false
    const own = match(movingSections(band, band.gain * band.scale), lane.filters)
    const other = lane.filters.filter((_, index) => !own.includes(index))
    const filters = [...next.common, ...other].map(section => coefficients(section, rate, next.engine, next.oversample))
    return through(filters, [sine(band.hz, next.oversample ? 2 * rate : rate)])[0]! < 1 / ratio
  }))
}

function suddenBoost(from: Plan, next: Plan) {
  return next.lanes.some((lane, i) => lane.moving.some(band => {
    const old = from.lanes[i]!.moving.find(other => other.id === band.id)
    return old && band.gain * band.scale - old.gain * old.scale > 2 * step
  }))
}

/** Seconds until the still boosts of a lane are up to within 1 dB. Without them
 * the sound is only thinner, so a narrow one in the bass gets no more than a
 * moment, and a dial that somebody turns stays quick. */
function rising(plan: Plan, lane: Plan['lanes'][0], rate: number, kept: Set<Bank[number]>) {
  const boosts = [...plan.common, ...lane.filters].filter(section => !kept.has(section) && section.gain > 0 && !passes(section))
  let longest = 0
  for (const section of boosts) {
    const filter = coefficients(section, rate, plan.engine)
    const top = Math.sqrt(Math.max(...through([filter], [0, sine(section.hz, rate), 1])))
    const left = .1 / boosts.length * top / Math.max(1e-6, top - 1)
    if (left < 1) longest = Math.max(longest, Math.log(left) / Math.log(remains(filter)) / rate)
  }
  return Math.min(.05, longest)
}

/** Seconds until the low and high cuts of a lane shut out what they should. Below
 * a band that is up, or can open, a tone that they still let through is loud. A
 * resonant one also overshoots. So play the tones around the corner into empty
 * filters, and wait until none is louder than it comes in and than it is in the
 * end. Below a boost of more than 6 dB, which people hear at once, they have to be
 * softer still: 12 dB for each further 6 dB. At most a quarter of a second. */
function closing(plan: Plan, lane: Plan['lanes'][0], rate: number, kept = new Set<Bank[number]>()) {
  const still = [...plan.common, ...lane.filters]
  if (!still.some(section => !kept.has(section) && passes(section))) return 0
  const open = [...lane.moving, ...lane.spectral].flatMap(band => {
    // Scale can turn a band around, so that its cut is a boost.
    const most = Math.max(band.gain * band.scale, Math.max(-30, Math.min(30, band.gain + band.range)) * band.scale)
    return most > 0 ? movingSections(band, most) : []
  })
  const resting = restingBank(lane)
  const raised = still.filter(section => section.gain > 0 && !passes(section) && !resting.some(other => sameSection(section, other)))
  const louder = Math.max(1, plan.wet * lane.level)
  let longest = 0
  for (const type of ['highpass', 'lowpass'] as const) {
    const cut = still.filter(section => !kept.has(section) && section.type === type)
    if (!cut.length) continue
    const corner = type === 'highpass' ? Math.max(...cut.map(({ hz }) => hz)) : Math.min(...cut.map(({ hz }) => hz))
    const tones = around.map(k => corner * (type === 'highpass' ? k : 1 / k)).filter(hz => hz > 10 && hz < rate * .45)
    // Twenty points in each turn of the highest tone are enough.
    const clock = rate / Math.max(1, Math.floor(rate / (20 * Math.max(corner, ...tones))))
    // What sits far above only changes the level here, and at once.
    // A running filter already plays its full response, even in the bass.
    const slow = still.filter(section => !kept.has(section) && section.hz < clock * .2), quick = still.filter(section => !slow.includes(section))
    const filters = slow.map(section => coefficients(section, clock, plan.engine))
    const design = (bank: Bank) => bank.map(section => coefficients(section, rate, plan.engine))
    const places = tones.map(hz => sine(hz, rate)), shut = design(cut)
    // The still filters already hold what a moving band does at rest. It only adds the rest.
    const rest = through(design(resting), places)
    const sent = through(design([...quick, ...open]), places).map((power, i) => power / rest[i]!), boost = through(design([...raised, ...open]), places)
    const end = Math.min(.25, 1.6 * Math.log(.01) / Math.log(Math.max(...shut.map(remains))) / rate)
    tones.forEach((hz, i) => {
      const up = boost[i]! * louder ** 2, most = up > 4 ? (4 / up) ** 2 : 1
      longest = Math.max(longest, late(filters, 2 * Math.PI * hz / clock, Math.sqrt(sent[i]!) * louder, most, Math.ceil(end * clock)) / clock)
    })
    // They get a moment in any case.
    longest = Math.max(longest, Math.min(.012, Math.log(.03) / (Math.log(Math.max(...shut.map(remains))) * rate)))
  }
  return longest
}
/** Tones beside the corner of a low cut, as parts of it. A high cut has them on the other side. */
const around = [.45, .6, .7, .78, .85, .92, 1, 1.1, 1.25]
/** After how many samples a tone that starts now, in empty filters, has a power
 * within 1 dB of `most`, or of what it has in the end. `turn` is its angle per
 * sample, and `level` how loud it arrives. */
function late(filters: readonly ReturnType<typeof masterCoefficients>[], turn: number, level: number, most: number, length: number) {
  const size = filters.length, state = new Float64Array(4 * size), power = new Float64Array(length)
  for (let n = 0; n < length; n++) {
    let x = level * Math.cos(turn * n), y = level * Math.sin(turn * n)
    for (let k = 0; k < size; k++) {
      const [b0, b1, b2, a0, a1, a2] = filters[k]!, at = 4 * k
      const u = (b0 * x + state[at]!) / a0, v = (b0 * y + state[at + 1]!) / a0
      state[at] = b1 * x - a1 * u + state[at + 2]!
      state[at + 1] = b1 * y - a1 * v + state[at + 3]!
      state[at + 2] = b2 * x - a2 * u
      state[at + 3] = b2 * y - a2 * v
      x = u
      y = v
    }
    power[n] = x * x + y * y
  }
  const limit = 1.26 * Math.max(most, level * level * through([...filters], [Math.sin(turn / 2) ** 2])[0]!)
  let last = length - 1
  while (last >= 0 && power[last]! <= limit) last--
  return last + 1
}

interface Stage {
  filter: BiquadFilterNode
  exit: GainNode
  section: Bank[number]
  until: number
  users: number
}
interface ClassicLane {
  first: GainNode
  stages: Stage[]
}
interface ReturnPath {
  entry: AudioNode
  level: GainNode
  wet: GainNode
  dry: GainNode | undefined
  faders: GainNode[]
  nodes: AudioNode[]
  users: number
}
interface History {
  plan: Plan
  rate: number
  lanes: { id: number; sections: Bank }[]
  classic: ClassicLane[]
  mix?: ReturnPath
  delayed?: { node: AudioNode; mover: number; taps: Set<GainNode> }
}

function wetPath(input: AudioNode, output: AudioNode, plan: Plan, moving?: ReturnType<typeof movingPath>, last?: History) {
  const ctx = input.context
  const history: History = { plan, rate: ctx.sampleRate, lanes: [], classic: [] }
  const running = plan.lanes.map(() => new Set<Bank[number]>())
  const previous = last && last.rate === ctx.sampleRate && last.plan.engine === plan.engine && last.plan.mode === plan.mode &&
    last.plan.oversample === plan.oversample && last.plan.spectral === plan.spectral ? last : undefined
  const { gain, set, filter, initialize, lead } = audioNodes(ctx)
  const frames = eqDelay(plan, ctx.sampleRate)
  const classic = !plan.engine && !!(moving || previous?.mix)
  const shared = classic && previous && previous.plan.wet === plan.wet && previous.plan.dry === plan.dry &&
    plan.lanes.every((lane, i) => lane.level === previous.plan.lanes[i]!.level) ? previous.mix : undefined
  const joins: { from: AudioParam; to: AudioParam }[] = []
  const entry = shared?.entry ?? (moving && !frames ? input : gain(1))
  const level = shared?.level ?? gain(0)
  const nodes: AudioNode[] = []
  const returns: AudioNode[] = [level]
  if (!shared) {
    if (entry !== input) returns.push(input.connect(entry))
    level.connect(output)
  }

  // A spectral band and linear phase hold the sound back, and a movement in it
  // with it. What stands behind them has to turn with the sound that it belongs
  // to, or a filter would leave before a band that closed is through.
  const late = moving ? frames / ctx.sampleRate : 0

  function tune(f: BiquadFilterNode, { hz, type, q, gain }: Bank[number], initial: boolean) {
    // Web Audio specifies resonance in dB only on the two cuts.
    const resonance = type === 'highpass' || type === 'lowpass' ? 20 * Math.log10(q) : q
    const frequency = Math.min(ctx.sampleRate * 0.49, hz)
    if (initial) {
      f.frequency.value = frequency
      f.gain.value = gain
      f.Q.value = resonance
    } else {
      set(f.frequency, frequency, glide, late)
      set(f.gain, gain, glide, late)
      set(f.Q, resonance, glide, late)
    }
  }
  function cascade(start: AudioNode, bank: Bank, channels = 2) {
    let end = start
    const filters = bank.map(({ type }) => {
      const stage = filter(type, 1000)
      // Keep the filter history when a short source ends and its upstream
      // gain node reverts to mono before the tail has decayed.
      stage.channelCountMode = 'explicit'
      stage.channelCount = channels
      nodes.push(stage)
      end = end.connect(stage)
      return stage
    })
    function update(params: Bank, initial: boolean) {
      for (let i = 0; i < filters.length; i++) tune(filters[i]!, params[i]!, initial)
    }
    return { end, update, close: undefined }
  }

  // A mastering lane combines the two common cuts and its eight bands
  // before windowing. Cascading separate long kernels would add their delays.
  function source() {
    // Spectral bands that are soloed away still hold their place in time.
    const missing = frames - masterDelay(ctx.sampleRate, plan.engine, plan.oversample) - (moving?.frames ?? 0)
    if (moving) return moving.output.connect(track(missing > 0 ? holding(missing) : gain(1)))
    return missing > 0 || classic ? entry.connect(track(missing > 0 ? holding(missing) : gain(1))) : entry
  }
  function track<T extends AudioNode>(node: T) {
    nodes.push(node)
    return node
  }
  function holding(frames: number) {
    const delay = ctx.createDelay(frames / ctx.sampleRate + .001)
    delay.channelCountMode = 'explicit'
    delay.channelCount = 2
    delay.delayTime.value = frames / ctx.sampleRate
    return delay
  }
  const start = source()
  // A new spectral processor inherits its detectors but no buffered sound.
  // Keep feeding the copied registers until its first real sample arrives.
  if (moving && plan.spectral && plan.engine && !isLinearPhase(plan.engine))
    history.delayed = { node: start, mover: moving.id, taps: new Set() }
  const prior = history.delayed && previous?.delayed
  let tap: GainNode | undefined
  function filled() {
    if (!prior || !moving || (moving.frames && prior.mover === moving.id)) return start
    const sum = track(gain(1)), next = track(gain(0))
    tap = gain(1)
    prior.node.connect(tap)
    prior.taps.add(tap)
    tap.connect(sum)
    start.connect(next).connect(sum)
    const at = ctx.currentTime + (frames - masterDelay(ctx.sampleRate, plan.engine, plan.oversample)) / ctx.sampleRate
    tap.gain.setValueAtTime(0, at)
    next.gain.setValueAtTime(1, at)
    return sum
  }
  const common = cascade(filled(), plan.engine || classic ? [] : plan.common)
  function split() {
    if (!plan.mode) return [common.end]
    const split = ctx.createChannelSplitter(2)
    // The moving bands have already split Mid from Side.
    const ms = plan.mode === 1 && !moving
    const primary = gain(ms ? 0.5 : 1)
    const secondary = gain(ms ? 0.5 : 1)
    nodes.push(split, primary, secondary)
    common.end.connect(split)
    split.connect(primary, 0)
    if (ms) {
      // M = (L + R) / 2 and S = (L - R) / 2. Duplicate mono before
      // splitting so a microphone produces no phantom Side component.
      const invert = gain(-1)
      nodes.push(invert)
      split.connect(primary, 1)
      split.connect(secondary, 0)
      split.connect(invert, 1).connect(secondary)
    } else split.connect(secondary, 1)
    return [primary, secondary]
  }
  function mastering(source: AudioNode, i: number, sections: Bank, channels: number) {
    const past = plan.spectral && !prior ? undefined : previous?.lanes[i]
    if (!sections.length || (!moving && !past) || isLinearPhase(plan.engine)) {
      return masteringLane(source, sections, plan.engine, plan.oversample, channels, nodes)
    }
    // Only an unbroken prefix has heard the same input. A cut downstream
    // of a removed boost can still hold all the energy of that boost.
    // Put long memories first, even when the bass was added last.
    const before = past?.sections ?? [], ordered = byDecay(sections, plan, ctx.sampleRate, true)
    let count = 0
    while (count < before.length && count < ordered.length && sameSection(before[count]!, ordered[count]!)) count++
    while (count && count < before.length && sameSlope(before[count - 1]!, before[count]!)) count--
    running[i] = new Set(ordered.slice(0, count))
    const bank = movingCascade(source, ordered, ordered.map(section => coefficients(section, ctx.sampleRate, plan.engine, plan.oversample)), plan, channels, nodes, count, past?.id)
    history.lanes[i] = { id: bank.id, sections: ordered }
    return bank
  }
  // Native biquads cannot give away their registers. Leave the unchanged
  // end of the lane connected, and meet just before its first filter.
  function native(source: AudioNode, lane: number, sections: Bank, channels: number, fader: GainNode) {
    const old = shared && previous?.classic[lane]
    const first = track(gain(1))
    source.connect(first)
    const row: ClassicLane = { first, stages: [] }
    history.classic.push(row)
    // Put long memories last here, where the paths can meet. Keep the
    // plan's own order for glides, even when one dial crosses another.
    const ordered = byDecay(sections, plan, ctx.sampleRate, false)
    const indices = ordered.map(section => sections.indexOf(section))
    let count = 0
    if (old) {
      const past = old.stages
      while (count < past.length && count < ordered.length) {
        const stage = past.at(-1 - count)!
        if (stage.until > ctx.currentTime || !sameSection(stage.section, ordered.at(-1 - count)!)) break
        count++
      }
      const before = past.slice(0, past.length - count).map(stage => stage.section)
      count = steadyTail(before, ordered.slice(0, ordered.length - count), ordered.slice(ordered.length - count), ctx.sampleRate)
      row.stages = past.slice(past.length - count)
      running[lane] = new Set(ordered.slice(ordered.length - count))
      for (const stage of row.stages) stage.users++
    }
    const fresh = ordered.slice(0, ordered.length - row.stages.length)
    const target = row.stages[0]?.filter ?? fader
    const changed = fresh.map(section => {
      const node = filter(section.type, 1000)
      node.channelCountMode = 'explicit'
      node.channelCount = channels
      tune(node, section, true)
      const exit = gain(1)
      node.connect(exit)
      return { filter: node, exit, users: 1, section, until: 0 }
    })
    let end = first
    for (const stage of changed) {
      end.connect(stage.filter)
      end = stage.exit
    }
    if (old) {
      const from = old.stages[old.stages.length - row.stages.length - 1]?.exit ?? old.first
      end.gain.value = 0
      joins.push({ from: from.gain, to: end.gain })
    }
    end.connect(target)
    row.stages.unshift(...changed)
    return {
      canGlide(next: Bank) {
        return row.stages.every((stage, i) => stage.users === 1 || sameSection(stage.section, next[indices[i]!]!))
      },
      update(params: Bank, initial: boolean) {
        if (initial) return
        const next = [...plan.common, ...params]
        row.stages.forEach((stage, i) => {
          const section = next[indices[i]!]!
          if (sameSection(section, stage.section)) return
          stage.section = section
          stage.until = ctx.currentTime + lead + late + 10 * glide
          tune(stage.filter, section, false)
        })
      },
      close() {
        for (const stage of row.stages) if (!--stage.users) {
          stage.filter.disconnect()
          stage.exit.disconnect()
        }
      },
    }
  }
  const paths = split().map((source, i) => {
    const filters = plan.lanes[i]!.filters
    const channels = plan.mode ? 1 : 2
    const fader = shared?.faders[i] ?? gain(plan.lanes[i]!.level)
    returns.push(fader)
    if (classic) return { bank: native(source, i, [...plan.common, ...filters], channels, fader), fader }
    const bank = plan.engine
      ? mastering(source, i, [...plan.common, ...filters], channels)
      : cascade(source, filters, channels)
    bank.end.connect(fader)
    return { bank, fader }
  })
  // A common cut has an independent copy in each lane. Both must be warm.
  const kept = new Set([...running[0]!, ...running[1]!])
  if (paths.length > 1) for (const section of plan.common) {
    if (!running.every(lane => lane.has(section))) kept.delete(section)
  }
  // Keep the delayed dry signal inside its owning path so an engine
  // transition never mixes the new response with the previous dry tap.
  const wet = shared?.wet ?? (frames ? gain(plan.wet) : level)
  const dry = shared?.dry ?? (frames ? gain(plan.dry) : undefined)
  if (dry && !shared) {
    const delay = holding(frames)
    entry.connect(delay).connect(dry).connect(level)
    wet.connect(level)
    returns.push(delay, dry, wet)
  }
  if (shared) {
    shared.users++
    history.mix = shared
  } else if (plan.mode) {
    const merge = ctx.createChannelMerger(2)
    returns.push(merge)
    const a = paths[0]!.fader
    const b = paths[1]!.fader
    a.connect(merge, 0, 0)
    if (plan.mode === 1) {
      const invert = gain(-1)
      returns.push(invert)
      // L = M + S and R = M - S. Neither path is panned or normalized.
      a.connect(merge, 0, 1)
      b.connect(merge, 0, 0)
      b.connect(invert).connect(merge, 0, 1)
    } else b.connect(merge, 0, 1)
    merge.connect(wet)
  } else paths[0]!.fader.connect(wet)
  if (classic && !shared) history.mix = { entry, level, wet, dry, faders: paths.map(path => path.fader), nodes: returns, users: 1 }

  // All that one lane goes through. A shelf of Web Audio has one width, whatever its Q says.
  // It also stops all of them just below half the rate.
  const stills = (of: Plan) => paths.map((_, i): Still => ({ level: of.wet * of.lanes[i]!.level,
    bank: [...of.common, ...of.lanes[i]!.filters].map(section => of.engine ? section :
      { ...section, hz: section.analog ? section.hz : Math.min(ctx.sampleRate * .49, section.hz), q: section.type.endsWith('shelf') ? Math.SQRT1_2 : section.q }) }))
  // Only beside moving bands does it matter where a filter is on its way.
  const courses = moving ? stills(plan).map(still => course(still, ctx.sampleRate, plan.engine)) : []
  /** Whether its filters are within a step of this plan by now. Without a delay,
   * Mix and Trim stand outside of the path. They glide, and stay as they are while
   * another path takes over. A band that opens would be heard at the old level. */
  function near(next: Plan, level = false) {
    if (next.mode !== plan.mode || (level && !frames && (Math.abs(next.dry - plan.dry) > .1 ||
      next.wet > plan.wet * 1.125 || plan.wet > next.wet * 1.125))) return false
    const goals = courses.length ? stills(next) : []
    return courses.every((filters, i) => filters.near(goals[i]!, ctx.currentTime, lead))
  }
  return {
    near, history, kept, joins, undo: 0, get plan() { return plan },
    /** These settings, but with the still filters as they are here. The movement
     * can play at once, before a new path is there for the rest. None when the
     * filter of a moving band turns as well, or a still one goes too far. */
    ahead(next: Plan): Plan | undefined {
      // A band whose Range goes to 0 is a still one from then on, with the same filter.
      const has = ({ filters }: Plan['lanes'][0], bank: Bank) => match(bank, filters).every(i => i >= 0)
      if (!moving || !near(next, true) || !paths.every((_, i) =>
        has(next.lanes[i]!, restingBank(plan.lanes[i]!)) && has(plan.lanes[i]!, restingBank(next.lanes[i]!)))) return
      const [first, second] = next.lanes, [one, two] = plan.lanes
      return { ...next, common: plan.common, lanes: [{ ...first, filters: one.filters }, { ...second, filters: two.filters }] }
    },
    /** Whether this path can play these settings. One that is about to take over
     * may also bring its last moving band to rest, and hand over later. Its Mix
     * and Trim are still to come. */
    matches(next: Plan, waits = false) {
      if (plan.engine !== next.engine || plan.oversample !== next.oversample || plan.spectral !== next.spectral ||
        (isMovingPlan(next) ? !moving : !!moving && !waits) || !!moving?.frames !== isSpectralPlan(next) || plan.mode !== next.mode) return false
      // The filters of Classic glide to a new setting. Beside moving bands the
      // still ones do too, but only while the movement stays the same. A band
      // that opens would be heard together with one that still makes room for
      // it. The filter of a moving band has to turn together with its movement,
      // so it never glides, nor does another one that would take its place.
      const same = !moving || moving.plays(next)
      const glides = (lane?: Plan['lanes'][0]) => {
        if (plan.engine || !same) return () => false
        const resting = moving && lane ? restingBank(lane) : []
        // A shelf of Web Audio has one width, whatever its Q says.
        const still = ({ type, hz, q, gain }: Bank[number]) => !resting.some(other =>
          type === other.type && hz === other.hz && gain === other.gain && (type.endsWith('shelf') || q === other.q))
        return (from: Bank[number], to: Bank[number]) => still(from) && still(to)
      }
      // How far the filters are from there takes the longest to find out.
      return sameBank(plan.common, next.common, glides()) &&
        paths.every(({ bank }, i) => sameBank(plan.lanes[i]!.filters, next.lanes[i]!.filters, glides(plan.lanes[i])) &&
          (!('canGlide' in bank) || bank.canGlide([...next.common, ...next.lanes[i]!.filters]))) &&
        (same || near(next, !waits) && !opensIntoCut(plan, next, ctx.sampleRate))
    },
    update(next: Plan, initial: boolean, turn = 0) {
      // A shared return still plays the outgoing path. Keep amendments
      // cancellable with the fade, even behind a spectral delay.
      const later = shared ? Math.max(late, turn - (ctx.currentTime + lead)) : late
      if (dry && initial && !shared) {
        initialize(dry.gain, next.dry)
        initialize(wet.gain, next.wet)
      } else if (dry && !initial) {
        set(dry.gain, next.dry, .004, later)
        set(wet.gain, next.wet, .004, later)
      }
      const now = ctx.currentTime
      const goals = courses.length ? stills(next) : []
      for (const [i, filters] of courses.entries()) filters.aim(goals[i]!, now, initial ? now : now + lead)
      // The next edit starts from here.
      plan = next
      history.plan = next
      moving?.update(next)
      common.update(next.common, initial)
      for (let i = 0; i < paths.length; i++) {
        const { bank, fader } = paths[i]!
        const channel = next.lanes[i]!
        bank.update(channel.filters, initial)
        if (initial && !shared) fader.gain.value = channel.level
        else if (!initial) set(fader.gain, channel.level, levelGlide, later)
      }
    },
    level: level.gain, moving,
    disconnect() {
      if (tap && prior && prior.taps.delete(tap)) {
        prior.node.disconnect(tap)
        tap.disconnect()
      }
      if (history.delayed) {
        for (const tap of history.delayed.taps) tap.disconnect()
        history.delayed.taps.clear()
      }
      moving?.output.disconnect(start)
      if (!moving && classic) entry.disconnect(start)
      for (const { bank } of paths) bank.close?.()
      for (const node of nodes) node.disconnect()
      if (!history.mix || !--history.mix.users) {
        if (entry !== input) input.disconnect(entry)
        for (const node of history.mix?.nodes ?? returns) node.disconnect()
      }
    },
  }
}

// A separate tap per visible plot. Nothing here connects to speakers or
// capture. Stop both native analysis and JS polling when the view closes.
function plotReader(tap: AudioNode, release: () => void) {
  const ctx = tap.context
  const feed = tap.connect(ctx.createGain())
  // 8192 samples of history at 44.1/48 kHz. Keep the short time-domain
  // window for transients. Only the visible meter pays for a longer FFT.
  const { meters, samples, start, disconnect } = stereoAnalysers(ctx, feed, 0.16)
  const other = new Float32Array(samples.length)
  const spectrum = stereoSpectrum(ctx.sampleRate, samples.length)
  let closed = false
  function read(bins?: Float32Array, left?: Float32Array, right?: Float32Array) {
    if (closed || (ctx.state !== 'running' && !('startRendering' in ctx))) return false
    if (bins || left) meters[0]!.getFloatTimeDomainData(samples)
    if (bins || right) meters[1]!.getFloatTimeDomainData(other)
    if (bins) spectrum(samples, other, bins)
    for (let ear = 0; ear < 2; ear++) {
      const wave = ear ? right : left, data = ear ? other : samples
      if (!wave) continue
      let first = start
      for (let i = 0; i < wave.length; i++) {
        const end = start + Math.round(((i + 1) * (samples.length - start)) / wave.length)
        let peak = 0
        for (let k = first; k < end; k++) if (Math.abs(data[k]!) > Math.abs(peak)) peak = data[k]!
        wave[i] = peak
        first = end
      }
    }
    return true
  }
  function close() {
    if (closed) return
    closed = true
    tap.disconnect(feed)
    feed.disconnect()
    disconnect()
    release()
  }
  return { read, close }
}

export interface EQScope {
  readonly sampleRate: number
  open(pre: boolean): ReturnType<typeof plotReader>
  tap(pre: boolean): { node: AudioNode; close(): void }
  monitor(solo?: EQSolo): void
  /** How far each moving band is out right now, in dB, its level and its
   * threshold. Filled while a view is open. */
  readonly moves?: ReadonlyMap<string, readonly [number, number, number]>
}
export const still: NonNullable<EQScope['moves']> = new Map()

/** Everything that watches one signal before and after a stage. */
function views(input: AudioNode, output: AudioNode, changed = () => {}) {
  const readers = new Set<{ close(): void }>()
  let closed = false
  return {
    get size() { return readers.size },
    tap(pre: boolean) {
      const source = pre ? input : output
      const node = source.context.createGain()
      const tap = { node, close() {
        if (!readers.delete(tap)) return
        changed()
        source.disconnect(node)
        node.disconnect()
      } }
      if (!closed) {
        source.connect(node)
        readers.add(tap)
        changed()
      }
      return tap
    },
    open(pre: boolean) {
      const reader = plotReader(pre ? input : output, () => {
        readers.delete(reader)
        changed()
      })
      if (closed) reader.close()
      else {
        readers.add(reader)
        changed()
      }
      return reader
    },
    close() {
      closed = true
      for (const reader of readers) reader.close()
    },
  }
}

/** The view of a channel without an EQ, so that others can compare with it. */
export function plainScope(input: AudioNode, output: AudioNode): EQScope & { close(): void } {
  const { tap, open, close } = views(input, output)
  return { sampleRate: input.context.sampleRate, moves: still, tap, open, close, monitor() {} }
}

// Own the entire wet branch. The permanent, unity dry wire is the only
// signal path when flat or bypassed. An input instance feeds detection only.
export function createEqualizer<B extends EQBus>(
  ctx: BaseAudioContext, bus: B, deferred?: () => Tuning<B> | undefined,
) {
  const { gain, initialize, lead } = audioNodes(ctx)
  const input = gain(1)
  const output = gain(1)
  const direct = gain(1)
  input.channelCountMode = 'explicit'
  input.channelCount = 2
  input.connect(direct).connect(output)

  // Still paths with the same moving bands share them, so turning another dial
  // costs nothing here. Bands close with the last path that listens to them.
  const movers = new Map<ReturnType<typeof movingPath>, number>()
  function discard(path: ReturnType<typeof wetPath>) {
    path.disconnect()
    const { moving } = path
    if (!moving) return
    const left = movers.get(moving)! - 1
    if (left) movers.set(moving, left)
    else {
      movers.delete(moving)
      moving.close()
    }
  }
  function create(plan: Plan, first: boolean) {
    const history = !first && (active?.moving || isMovingPlan(plan)) ? active?.history : undefined
    if (!isMovingPlan(plan)) return wetPath(input, output, plan, undefined, history)
    // After a large step the old path keeps its own bands. One that opens before
    // the new path is ready would be heard with the filters of the old one.
    const before = active?.moving, moving = before?.plays(plan) && active!.near(plan, true) ? before : movingPath(input, plan, before)
    movers.set(moving, (movers.get(moving) ?? 0) + 1)
    moving.watch(view.size > 0)
    return wetPath(input, output, plan, moving, history)
  }
  const view = views(input, output, () => {
    for (const moving of movers.keys()) moving.watch(view.size > 0)
  })
  const keys = Object.keys(bus === 'audio' ? outputEQDefaults : inputEQDefaults) as (keyof Tuning<B>)[]
  const snapshot = new Float64Array(keys.length)
  const retiring: { at: number; path: ReturnType<typeof wetPath> }[] = []
  let release: (() => void) | undefined
  function collect() {
    let next = retiring[0]
    while (next && next.at <= ctx.currentTime) {
      discard(next.path)
      retiring.shift()
      next = retiring[0]
    }
    if (next && !release) {
      // The input detector has no speaker route. Keep even the silent
      // cleanup marker on the analyser branch that pulls this EQ.
      release = atAudioTime(ctx, next.at, () => {
        release = undefined
        collect()
      }, bus === 'chain' ? output : ctx.destination)
    }
  }
  /** Seconds that a path is kept after the next one began to take over. */
  const leaving = .064
  let opened = -1
  let seconds = 0
  // When the path that waits begins to take over.
  let turn = 0
  let pending: (() => void) | undefined
  let queued = false
  // Rendering a file runs ahead of this thread. Between two of its stops a fade is
  // late before it is made, and a processor starts only at the next stop, so its path
  // would be silent until then. The settings are sent again at each stop. An edit whose
  // turn has come waits for that.
  let postponed = false
  const targets = new WeakMap<AudioParam, number>()
  function fade(param: AudioParam, value: number, start: number, first: boolean) {
    if (!first && targets.get(param) === value) return
    targets.set(param, value)
    if (first) initialize(param, value)
    else param.setTargetAtTime(value, start, .004)
  }
  let active: ReturnType<typeof wetPath> | undefined
  let latest: Tuning<B> | undefined, newest: Plan | undefined
  // Steep moving bands take tens of milliseconds to design. While it plays, do
  // that ten milliseconds at a time and a third of the time at most, and leave
  // the sound as it is until all of them are there. A plan that is half done
  // comes before a newer one, or a route that never rests would never be heard.
  const live = !('startRendering' in ctx)
  let draft: Plan | undefined, drafting: ReturnType<typeof setTimeout> | undefined
  let spent = 0, due = 0
  function design() {
    drafting = undefined
    const from = performance.now()
    if (from < due) {
      drafting = setTimeout(finish, due - from)
      return false
    }
    const done = designMoving(draft!, ctx.sampleRate, 10), now = performance.now()
    spent += now - from
    if (!done) {
      drafting = setTimeout(finish, 0)
      return false
    }
    due = now + Math.min(250, 2 * spent)
    spent = 0
    draft = undefined
    return true
  }
  function finish() {
    const plan = draft!
    if (!design()) return
    if (pending && fits(plan)) amend(plan)
    else play(plan)
    if (pending) {
      queued = true
      if (newest && newest !== plan) forward(newest)
    } else if (latest) update(latest, true)
  }
  /** Whether a path that is about to take over can have this movement now. The
   * one that still plays may listen to the same bands. */
  function fits(plan: Plan, waits = !!pending) {
    return !!active?.matches(plan, waits) && (!active.moving || active.moving.plays(plan) ||
      retiring.every(({ path }) => path.moving !== active!.moving || path.near(plan, true)))
  }
  /** Whether a plan that has not been heard yet is no longer wanted, because
   * these settings are what plays now, or nearly. Without moving bands a short
   * step is still heard, only later. */
  function withdrawn(plan: Plan) {
    const last = retiring.at(-1), before = last?.at === turn + leaving ? last.path : undefined
    if (ctx.currentTime >= turn || !(isMovingPlan(plan) || active?.moving || before?.moving)) return false
    if (before?.matches(plan)) return true
    // A movement that is still wanted may wait there too. Each new edit would hold it back.
    if (!movesIn(before?.plan, plan)) return false
    const [first, second] = plan.lanes
    const now = before?.plan ?? { ...plan, common: [], lanes: [{ ...first, filters: [], level: 1 }, { ...second, filters: [], level: plan.mode ? 1 : 0 }] }
    return alike(now, plan, ctx.sampleRate) && !alike(now, active!.plan, ctx.sampleRate)
  }
  /** Give new settings to the path that is about to take over. Without a delay
   * its Mix and Trim stand outside of it, in the fade that is still to come. */
  function amend(plan: Plan) {
    if (!seconds) {
      const start = Math.max(turn, ctx.currentTime + lead)
      fade(active!.level, plan.wet, start, false)
      fade(direct.gain, plan.dry, start, false)
    }
    active!.update(plan, false, turn)
  }
  /** Movement alone needs no new path. A step of a pattern would be over before
   * a filter in the bass has built up. */
  function forward(plan: Plan) {
    const part = fits(plan) ? plan : active?.ahead(plan)
    // What was being designed belongs to settings that are gone. It would play
    // until the new path is there, even if it has been taken back.
    if (!part || !fits(part)) discardDraft()
    else if (active?.moving && (!live || drafted(part))) amend(part)
  }
  /** What plays next makes an older plan pointless. It must not come back later. */
  function discardDraft() {
    clearTimeout(drafting)
    draft = undefined
    spent = 0
  }
  function drafted(plan: Plan) {
    // Bands that go on as they are need no tables.
    if ((active?.moving?.plays(plan) && (active.matches(plan) || active.near(plan))) || designMoving(plan, ctx.sampleRate, 0)) {
      discardDraft()
      return true
    }
    if (draft) {
      // Nothing plays an older plan while a path waits for its turn, so go on
      // with the newest. A band that was taken back must not come out after all.
      if (!spent || pending) draft = plan
      return false
    }
    draft = plan
    // There is time until then. Leave the edit itself quick.
    if (!pending) return design()
    drafting = setTimeout(finish, 0)
    return false
  }
  let ready: Promise<void> | undefined
  let loading: Promise<void> | undefined
  let processing = false
  let solo: EQSolo | undefined
  let closed = false
  function update(s: Tuning<B>, force = false) {
    if (closed) return
    const now = ctx.currentTime
    if (retiring.length) collect()
    // The marker may have told this thread or not. Two bounces have to be the same.
    if (!live && pending && now >= turn + .024) {
      pending()
      pending = undefined
      postponed ||= queued
      queued = false
    }
    const opening = !latest, first = opening || now === 0
    latest = s
    // Modulation reuses a frame object. Compare values without allocating
    // section arrays for an unrelated water, camera or mixer update.
    let changed = first || force || postponed
    for (let i = 0; i < keys.length; i++) {
      const value = s[keys[i]!]
      if (snapshot[i] !== value) {
        snapshot[i] = value
        changed = true
      }
    }
    if (!changed) return
    postponed = false
    let plan = eqPlan(bus, s, solo)
    if (plan.engine && !isLinearPhase(plan.engine) && plan.wet) ready ??= prepareMinimum(ctx)
    const able = isMovingPlan(plan) ? readyPlan(ctx, plan) : plan
    if (able !== plan) {
      // Play the same curve at rest and hand over when the processor has loaded.
      if (!loading) {
        const load = prepareMoving(ctx, plan)
        loading = load?.then(loaded => {
          loading = undefined
          if (loaded && !closed && latest) update(latest, true)
        })
        if (loading) ready = Promise.all([ready, loading]).then(() => {})
      }
      plan = able
    }
    newest = plan
    const wait = eqDelay(plan, ctx.sampleRate) / ctx.sampleRate
    // A knob drag can send dozens of kernel edits during one Max delay.
    // Finish the current handoff, then apply just the most recent frame.
    // A bypass or latency change must follow the mixer clock immediately.
    // Minimum phase at 1× and bypass both report zero frames. Never
    // queue a dry request behind a same-delay filter being primed.
    if (pending && !first && plan.wet && wait === seconds && !force) {
      if (withdrawn(plan)) {
        pending()
        pending = undefined
        queued = false
        discardDraft()
      } else {
        forward(plan)
        queued = true
        return
      }
    }
    // A new delay cannot wait, because the mixer counts on it from now on.
    if (!live || opening || wait !== seconds) discardDraft()
    else if (!drafted(plan)) return
    play(plan, first)
  }
  function play(plan: Plan, first = ctx.currentTime === 0) {
    const now = ctx.currentTime, wait = eqDelay(plan, ctx.sampleRate) / ctx.sampleRate
    if (pending) {
      pending()
      pending = undefined
      queued = false
    }
    // The path after the last moving band waits like the ones before it.
    const moves = isMovingPlan(plan) || !!active?.moving
    const sameDelay = wait === seconds
    seconds = wait
    // Choosing a lane view alone must not allocate a stereo matrix.
    // Flat delayed audio still needs a clock, but it must not open a
    // parallel return and add a second dry copy to the mix.
    const shaped = !!(plan.wet && (plan.common.length ||
      plan.lanes.some(lane => lane.filters.length || lane.moving.length || lane.spectral.length || (plan.mode && lane.level !== 1))))
    const process = !!wait || shaped
    processing = shaped || Math.abs(plan.dry + plan.wet - 1) > 1e-8
    const replace = process && !active?.matches(plan)
    if (replace && !first) {
      const part = active?.ahead(plan)
      if (part && fits(part, true)) active!.update(part, false)
    }
    // Build the silent replacement before scheduling the old path out.
    // Kernel design and connecting two lanes can span an output callback.
    // A start measured before construction can mute the only ready path.
    const replacement = replace ? create(plan, first) : undefined
    const joins = replacement?.joins
    // Live devices pull several quanta at once. When the delay stays the
    // same, allow a whole callback for the new graph to begin rendering
    // before counting its own delay. Latency changes follow the mix clock.
    // A sudden boost can be taken back in the next frame. Preserve at most
    // one glide of the old undo window, without holding up small dial steps.
    const built = moves && replacement ? settling(plan, ctx.sampleRate, replacement.kept) : 0
    const held = replacement?.kept.size && active ? active.undo : 0
    if (replacement) replacement.undo = Math.min(glide, Math.max(built, held))
    const undo = held && active && suddenBoost(active.history.plan, plan) ? held : 0
    // A bounce needs no callback, but a fast attack into a cut still has
    // to go through on the new path before the fade.
    const attack = !live && replacement && active?.moving && opensIntoCut(active.history.plan, plan, ctx.sampleRate)
    const warm = !sameDelay || !(plan.engine || moves) ? 0 : live ? Math.max(.012, (ctx as AudioContext).baseLatency || 0, built)
      : attack ? Math.max(.012, built) : built
    const fill = !first && replace ? wait + Math.max(warm, undo) : 0
    const start = ctx.currentTime + lead + fill
    if (fill) {
      turn = start
      const previous = active
      const before = targets.get(direct.gain)
      const cancel = atAudioTime(ctx, start + .024, () => {
        pending = undefined
        if (queued && latest) {
          queued = false
          if (live) update(latest, true)
          else postponed = true
        }
      })
      // A bypass, solo release or new resolution may supersede the edit
      // before its kernel is ready. Revoke both halves of the future fade.
      // Otherwise a stale mute can silence the dry wire well after bypass.
      pending = () => {
        cancel()
        if (ctx.currentTime >= start) return
        if (active) discard(active)
        active = previous
        direct.gain.cancelScheduledValues(start)
        if (before !== undefined) targets.set(direct.gain, before)
        if (previous) {
          // Mix or Trim may have been amended while the lanes waited.
          const mix = joins?.length && previous.history.mix
          if (mix) {
            mix.dry?.gain.cancelScheduledValues(start)
            mix.wet.gain.cancelScheduledValues(start)
            for (const fader of mix.faders) fader.gain.cancelScheduledValues(start)
          }
          for (const param of [previous.level, ...(joins ?? []).map(join => join.from)]) {
            param.cancelScheduledValues(start)
            targets.delete(param)
          }
          if (retiring.at(-1)?.path === previous) retiring.pop()
        }
        opened = -1
      }
    }
    if (active && (!process || replace)) {
      // A suspended clock can still receive edits. Discard an unplayed
      // replacement instead of queuing more fades at the same time.
      if (first || (!fill && opened === now)) discard(active)
      else {
        if (joins?.length) for (const { from } of joins) fade(from, 0, start, false)
        else fade(active.level, 0, start, false)
        retiring.push({ path: active, at: start + leaving })
        // The last edit may be followed by no further updates.
        collect()
      }
      active = undefined
    }
    const dry = wait ? 0 : plan.dry + (process ? 0 : plan.wet)
    fade(direct.gain, dry, start, first)
    if (process) {
      const created = !active
      if (created) opened = now
      active ??= replacement!
      active.update(plan, first || created)
      if (joins?.length) for (const { to } of joins) fade(to, 1, start, false)
      else if (created && !first) initialize(active.level, 0)
      fade(active.level, wait ? 1 : plan.wet, start, first)
    }
  }
  const scope: EQScope = {
    sampleRate: ctx.sampleRate,
    get moves() { return active?.moving?.readings ?? still },
    tap: view.tap, open: view.open,
    monitor(next) {
      if (closed || solo === next) return
      solo = next
      // Audition can make an otherwise inaudible frequency or Q audible.
      // Pull a skipped flat frame before opening the solo path.
      const current = deferred?.() ?? latest
      if (current) update(current, true)
    },
  }
  function disconnect() {
    if (closed) return
    closed = true
    release?.()
    pending?.()
    discardDraft()
    view.close()
    for (const { path } of retiring) discard(path)
    retiring.length = 0
    if (active) discard(active)
    for (const node of [input, direct, output]) node.disconnect()
  }
  return {
    input, output, update, scope, disconnect,
    get ready() { return ready },
    get seconds() { return seconds },
    get processing() { return processing || !!draft },
    get observed() { return !!(solo || view.size) },
  }
}
