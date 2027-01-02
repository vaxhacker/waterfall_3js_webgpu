import { isLinearPhase, masterCoefficients, masterDelay, matchedEngine, sectionCoefficients } from '@waterfallsim/sdk/audio/mastering'
import { designMoving, isMovingPlan, isSpectralPlan, movingPath, prepareMoving, readyPlan, restingPlan } from '@waterfallsim/sdk/audio/eq/moving-path'
import { masteringLane, prepareMinimum } from '@waterfallsim/sdk/audio/eq/mastering-path'
import { atAudioTime, atRenderStop, audioNodes, stereoAnalysers, stereoSpectrum } from '@waterfallsim/sdk/audio/nodes'
import { eqDelay, eqKey, eqPlan, inputEQDefaults, movingSections, outputEQDefaults, type EQBus, type EQSolo, type Tuning } from '@waterfallsim/sdk/audio/eq/bands'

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
function through(filters: readonly ReturnType<typeof masterCoefficients>[], places: ArrayLike<number>) {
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
  if (from === to || left < 1e-4) return to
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
      const previous = ahead.at(-1)?.to ?? goal
      if (sameBank(previous.bank, to.bank, () => false)) {
        to = previous.level === to.level ? previous : { ...to, bank: previous.bank }
      }
      ahead.push({ to, start })
    },
    /** Whether they play these settings, or nearly, from now on. All that they
     * pass counts, up to a new glide that starts after so many seconds. */
    near(next: Still, now: number, lead: number) {
      run(now)
      // Changing a detector alone leaves the filters and their level in
      // place. A queued edit or a glide in progress still needs every check.
      if (at === goal && !ahead.length && at.level === next.level && sameBank(at.bank, next.bank, () => false)) return true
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
function coefficients(section: Bank[number], rate: number, engine: number) {
  const { type, hz, q, gain, analog, around } = section, name = [type, hz, q, gain, analog, around, rate, engine].join()
  const known = designed.get(name)
  if (known) return known
  if (designed.size > 512) designed.clear()
  const filter = sectionCoefficients(section, rate, engine)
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

/** How much of its start a filter still has in it after one sample. */
function remains([, , , a0, a1, a2]: ReturnType<typeof masterCoefficients>) {
  const root = a1 * a1 - 4 * a0 * a2
  return root < 0 ? Math.sqrt(a2 / a0) : (Math.abs(a1) + Math.sqrt(root)) / (2 * a0)
}

/** Seconds until the resting filters of moving bands, and all bells, shelves and
 * notches that cut beside them, have built up so far that all of them together
 * miss less than 1 dB. A new path starts with empty ones. A deep narrow cut in
 * the bass lets its note through until then, and a band that is up at the same
 * place would make that note louder by as much. At most a quarter of a second. */
function settling(plan: Plan, rate: number) {
  const dips = [...plan.common, ...plan.lanes.flatMap(({ filters }) => filters)].filter(section =>
    section.type === 'notch' || (section.gain < 0 && !passes(section)))
  const sections = [...plan.lanes.flatMap(restingBank), ...dips]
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
  if (longest < .25) for (const lane of plan.lanes) longest = Math.max(longest, closing(plan, lane, rate), rising(plan, lane, rate))
  return Math.min(.25, longest)
}
const passes = ({ type }: Bank[number]) => type === 'highpass' || type === 'lowpass'

/** Seconds until the still boosts of a lane are up to within 1 dB. Without them
 * the sound is only thinner, so a narrow one in the bass gets no more than a
 * moment, and a dial that somebody turns stays quick. */
function rising(plan: Plan, lane: Plan['lanes'][0], rate: number) {
  const boosts = [...plan.common, ...lane.filters].filter(section => section.gain > 0 && !passes(section))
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
function closing(plan: Plan, lane: Plan['lanes'][0], rate: number) {
  if (!plan.common.some(passes) && !lane.filters.some(passes)) return 0
  const still = [...plan.common, ...lane.filters]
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
    const cut = still.filter(section => section.type === type)
    if (!cut.length) continue
    const corner = type === 'highpass' ? Math.max(...cut.map(({ hz }) => hz)) : Math.min(...cut.map(({ hz }) => hz))
    const tones = around.map(k => corner * (type === 'highpass' ? k : 1 / k)).filter(hz => hz > 10 && hz < rate * .45)
    // Twenty points in each turn of the highest tone are enough.
    const clock = rate / Math.max(1, Math.floor(rate / (20 * Math.max(corner, ...tones))))
    // What sits far above only changes the level here, and at once.
    const slow = still.filter(({ hz }) => hz < clock * .2), quick = still.filter(section => !slow.includes(section))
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
  const size = filters.length, state = new Float64Array(4 * size)
  const limit = 1.26 * Math.max(most, level * level * through(filters, [Math.sin(turn / 2) ** 2])[0]!)
  let last = 0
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
    // Only the last crossing matters. Avoid a quarter-second buffer per tone.
    if (!(x * x + y * y <= limit)) last = n + 1
  }
  return last
}

function wetPath(input: AudioNode, output: AudioNode, plan: Plan, moving?: ReturnType<typeof movingPath>) {
  const ctx = input.context
  const { gain, set, filter, initialize, lead } = audioNodes(ctx)
  const entry = gain(1)
  const level = gain(0)
  const nodes: AudioNode[] = [entry, level]
  input.connect(entry)
  level.connect(output)

  // A spectral band and linear phase hold the sound back, and a movement in it
  // with it. What stands behind them has to turn with the sound that it belongs
  // to, or a filter would leave before a band that closed is through.
  const late = moving ? eqDelay(plan, ctx.sampleRate) / ctx.sampleRate : 0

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
      for (let i = 0; i < filters.length; i++) {
        const f = filters[i]!
        const { hz, type, q, gain } = params[i]!
        // Web Audio specifies resonance in dB only on the two cuts.
        // At the cutoff a single low-pass or high-pass has amplitude Q. With Q = 2
        // at 1.2 kHz, 20 log10(2) = 6.02 dB matched the curve. A band-pass with
        // the same Q peaks at unity.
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
    }
    return { end, update, close: undefined }
  }

  // A mastering lane combines the two common cuts and its eight bands
  // before windowing. Cascading separate long kernels would add their delays.
  function source() {
    // Spectral bands that are soloed away still hold their place in time.
    const missing = eqDelay(plan, ctx.sampleRate) - masterDelay(ctx.sampleRate, plan.engine, plan.oversample) - (moving?.frames ?? 0)
    if (moving) return moving.output.connect(track(missing > 0 ? holding(missing) : gain(1)))
    return missing > 0 ? entry.connect(track(holding(missing))) : entry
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
  const common = cascade(start, plan.engine ? [] : plan.common)
  function split(signal: AudioNode, encoded: boolean) {
    const split = ctx.createChannelSplitter(2)
    // The moving bands have already split Mid from Side. A still bank needs its own split.
    const ms = plan.mode === 1 && !encoded
    const primary = gain(ms ? 0.5 : 1)
    const secondary = gain(ms ? 0.5 : 1)
    nodes.push(split, primary, secondary)
    signal.connect(split)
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
  const lanes = plan.mode ? split(common.end, !!moving) : undefined
  const paths = (lanes ?? [common.end]).map((source, i) => {
    const filters = plan.lanes[i]!.filters
    const channels = plan.mode ? 1 : 2
    const bank = plan.engine
      ? masteringLane(source, [...plan.common, ...filters], plan.engine, plan.oversample, channels, nodes)
      : cascade(source, filters, channels)
    const fader = gain(plan.lanes[i]!.level)
    nodes.push(fader)
    bank.end.connect(fader)
    return { bank, fader }
  })
  // Keep the delayed dry signal inside its owning path so an engine
  // transition never mixes the new response with the previous dry tap.
  const frames = eqDelay(plan, ctx.sampleRate)
  const wet = frames ? gain(plan.wet) : level
  const dry = frames ? gain(plan.dry) : undefined
  const aligned = frames ? entry.connect(track(holding(frames))) : entry
  if (dry) {
    aligned.connect(dry).connect(level)
    wet.connect(level)
    nodes.push(dry, wet)
  }
  if (plan.mode) {
    const merge = ctx.createChannelMerger(2)
    nodes.push(merge)
    const a = paths[0]!.fader
    const b = paths[1]!.fader
    a.connect(merge, 0, 0)
    if (plan.mode === 1) {
      const invert = gain(-1)
      nodes.push(invert)
      // L = M + S and R = M - S. Neither path is panned or normalized.
      a.connect(merge, 0, 1)
      b.connect(merge, 0, 0)
      b.connect(invert).connect(merge, 0, 1)
    } else b.connect(merge, 0, 1)
    merge.connect(wet)
  } else paths[0]!.fader.connect(wet)
  const unwatch = moving?.onFailure(() => {
    // Losing either lane invalidates the whole wet image, including any
    // scheduled fades. Leave only the dry share the listener actually set.
    for (const { fader } of paths) fader.disconnect()
  })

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
    near, get plan() { return plan },
    /** These settings, but with the still filters as they are here. The movement
     * can play at once, before a new path is there for the rest. None when the
     * filter of a moving band turns as well, or a still one goes too far. */
    ahead(next: Plan): Plan | undefined {
      // A band whose Range goes to 0 is a still one from then on, with the same filter.
      const has = ({ filters }: Plan['lanes'][0], bank: Bank) => bank.every(section => filters.some(other => sameSection(section, other)))
      if (!moving || moving.failed || !near(next, true) || !paths.every((_, i) =>
        has(next.lanes[i]!, restingBank(plan.lanes[i]!)) && has(plan.lanes[i]!, restingBank(next.lanes[i]!)))) return
      const [first, second] = next.lanes, [one, two] = plan.lanes
      return { ...next, common: plan.common, lanes: [{ ...first, filters: one.filters }, { ...second, filters: two.filters }] }
    },
    /** Whether this path can play these settings. One that is about to take over
     * may also bring its last moving band to rest, and hand over later. Its Mix
     * and Trim are still to come. */
    matches(next: Plan, waits = false) {
      if (moving?.failed) return false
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
        paths.every((_, i) => sameBank(plan.lanes[i]!.filters, next.lanes[i]!.filters, glides(plan.lanes[i]))) &&
        (same || near(next, !waits))
    },
    update(next: Plan, initial: boolean) {
      if (moving?.failed) return
      if (dry && initial) {
        initialize(dry.gain, next.dry)
        initialize(wet.gain, next.wet)
      } else if (dry) {
        set(dry.gain, next.dry, .004, late)
        set(wet.gain, next.wet, .004, late)
      }
      const now = ctx.currentTime
      const goals = courses.length ? stills(next) : []
      for (const [i, filters] of courses.entries()) filters.aim(goals[i]!, now, initial ? now : now + lead)
      // The next edit starts from here.
      plan = next
      moving?.update(next)
      common.update(next.common, initial)
      for (let i = 0; i < paths.length; i++) {
        const { bank, fader } = paths[i]!
        const channel = next.lanes[i]!
        bank.update(channel.filters, initial)
        if (initial) fader.gain.value = channel.level
        else set(fader.gain, channel.level, levelGlide, late)
      }
    },
    level: level.gain, moving,
    disconnect() {
      unwatch?.()
      input.disconnect(entry)
      moving?.output.disconnect(start)
      for (const { bank } of paths) bank.close?.()
      for (const node of nodes) node.disconnect()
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

// Keep the saved key order intact. Only the private graph snapshot groups
// the second curve at the end so linked Stereo can skip it on every tick.
function snapshotKeys(bus: EQBus) {
  const first: string[] = [], side: string[] = []
  for (const key of Object.keys(bus === 'audio' ? outputEQDefaults : inputEQDefaults)) {
    if (key.startsWith(`${bus}EqSide`)) side.push(key)
    else first.push(key)
  }
  return { all: first.concat(side), linked: first.length }
}
const snapshots: Partial<Record<EQBus, ReturnType<typeof snapshotKeys>>> = {}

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
  function create(plan: Plan) {
    if (!isMovingPlan(plan)) return wetPath(input, output, plan)
    // After a large step the old path keeps its own bands. One that opens before
    // the new path is ready would be heard with the filters of the old one.
    const before = active?.moving, moving = before?.plays(plan) && active!.near(plan, true) ? before : movingPath(input, plan, before?.failed ? undefined : before)
    movers.set(moving, (movers.get(moving) ?? 0) + 1)
    moving.watch(view.size > 0)
    return wetPath(input, output, plan, moving)
  }
  const view = views(input, output, () => {
    for (const moving of movers.keys()) moving.watch(view.size > 0)
  })
  snapshots[bus] ??= snapshotKeys(bus)
  const { all, linked } = snapshots[bus]
  const keys = all as (keyof Tuning<B>)[], mode = eqKey(bus, 'Mode')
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
  // would be silent until then. The host stops when the turn of an edit has come. With
  // one that does not, the edit waits until the settings are sent again.
  let postponed = false
  // An older engine without moving bands goes on as it always did, or the lanes of
  // older songs would play other steps than before.
  const stopsFor = (plan: Plan) => plan.engine >= matchedEngine || isMovingPlan(plan)
  let stopping = false
  // When the last fade is over and the next edit may come, and how much later than that
  // the render stopped. The next one makes up for it, or a fast pattern falls behind.
  let over = 0, late = 0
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
    active!.update(plan, false)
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
  // The wet share stays silent without its processor, from the start or after a refusal.
  let muted = false
  let processing = false
  let solo: EQSolo | undefined
  let closed = false
  function update(s: Tuning<B>, force = false) {
    if (closed) return
    const now = ctx.currentTime
    if (retiring.length) collect()
    // The marker may have told this thread or not. Two bounces have to be the same.
    if (!live && stopping && pending && Math.round((now - over) * ctx.sampleRate) >= 0) {
      pending()
      pending = undefined
      if (queued) {
        postponed = true
        late = now - over
      }
      queued = false
    }
    const opening = !latest, first = opening || now === 0
    latest = s
    // Modulation reuses a frame object. Compare values without allocating
    // section arrays for an unrelated water, camera or mixer update.
    let changed = first || force || postponed
    // Mode itself is always compared. Switching lanes reads every dormant
    // edit from the current frame before preparing the new filters.
    const count = s[mode] >= .5 ? keys.length : linked
    for (let i = 0; i < count; i++) {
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
      // Keep the requested dry share while the processor loads. A failed
      // install must never leave a static approximation playing in its place.
      muted ||= first
      if (!loading) {
        const load = prepareMoving(ctx, plan)
        loading = load?.then(loaded => {
          loading = undefined
          muted = !loaded
          if (closed || !latest) return
          if (loaded) return update(latest, true)
          const refused = eqPlan(bus, latest, solo)
          if (!isMovingPlan(refused)) return
          discardDraft()
          newest = readyPlan(ctx, refused)
          play(newest)
        })
        if (loading) ready = Promise.all([ready, loading]).then(() => {})
      }
      // A band that opens while the music plays must not cut it off. The
      // curve goes on at rest, and the band moves once its processor is there.
      plan = live && !muted ? restingPlan(ctx, plan) : able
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
    stopping ||= stopsFor(plan)
    const sameDelay = wait === seconds
    seconds = wait
    // Choosing a lane view alone must not allocate a stereo matrix.
    // Flat delayed audio still needs a clock, but it must not open a
    // parallel return and add a second dry copy to the mix.
    const shaped = !!(plan.wet && (plan.common.length || plan.lanes[0].level !== 1 ||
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
    // A preloaded module can still fail to clone into this worklet. The
    // initial unity route is for a flat graph only. Never leak it on setup.
    if (first && !active && replace && isMovingPlan(plan)) initialize(direct.gain, 0)
    const replacement = replace ? create(plan) : undefined
    // Live devices pull several quanta at once. When the delay stays the
    // same, allow a whole callback for the new graph to begin rendering
    // before counting its own delay. Latency changes follow the mix clock.
    // A bounce has no callbacks to wait for, but its filters start empty too.
    const built = moves && replace ? settling(plan, ctx.sampleRate) : 0
    const warm = !sameDelay || !(plan.engine || moves) ? 0 : live ? Math.max(.012, (ctx as AudioContext).baseLatency || 0, built) : built
    const fill = !first && replace ? wait + warm : 0
    const start = ctx.currentTime + lead + fill
    // A block at most. The fade itself needs its time.
    over = start + .024 - Math.min(late, .003)
    late = 0
    if (fill) {
      turn = start
      const previous = active
      const before = targets.get(direct.gain)
      const next = (stopped: boolean) => {
        pending = undefined
        if (queued && latest) {
          queued = false
          if (stopped) late = ctx.currentTime - over
          if (live || stopped || !(stopping || stopsFor(newest!))) update(latest, true)
          else postponed = true
        }
      }
      const cancel = (stopping ? atRenderStop(ctx, over, () => next(true)) : undefined) ?? atAudioTime(ctx, over, () => next(false))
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
          previous.level.cancelScheduledValues(start)
          targets.delete(previous.level)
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
        fade(active.level, 0, start, false)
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
      if (created && !first) initialize(active.level, 0)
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
    /** Only while the processor of a moving band is on its way. */
    get starting() { return loading },
    get seconds() { return seconds },
    get processing() { return processing || !!draft },
    get observed() { return !!(solo || view.size) },
  }
}
