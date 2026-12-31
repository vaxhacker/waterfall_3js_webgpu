import { dynamicProcessor, dynamicSource, dynamicTable, sectionTerms, type DynamicBand, type DynamicPast, type DynamicReading, type DynamicSetup, type DynamicTable } from '@waterfallsim/sdk/audio/dynamic-eq'
import { masterCoefficients } from '@waterfallsim/sdk/audio/mastering'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import { movingTerms } from '@waterfallsim/sdk/audio/section-fit'
import { spectralDelay, spectralProcessor, spectralSource, type SpectralBand } from '@waterfallsim/sdk/audio/spectral-eq'
import { bands as places, movingSections, spectralShape, type eqPlan, type MovingBand } from '@waterfallsim/sdk/audio/eq/bands'

type Plan = ReturnType<typeof eqPlan>
const installs = { whole: audioModule(dynamicSource), spectral: audioModule(spectralSource) }
const installed = { whole: new WeakSet<BaseAudioContext>(), spectral: new WeakSet<BaseAudioContext>() }
type Kind = keyof typeof installs

export const isSpectralPlan = (plan: Plan) => plan.lanes.some(lane => lane.spectral.length)
export const isMovingPlan = (plan: Plan) => isSpectralPlan(plan) || plan.lanes.some(lane => lane.moving.length)
// The whole-band processor also splits the lanes, so it is always there.
const kinds = (plan: Plan): Kind[] => isSpectralPlan(plan) ? ['whole', 'spectral'] : ['whole']

/** The bands that can move already. The others rest until their processor has loaded. */
export function readyPlan(ctx: BaseAudioContext, plan: Plan): Plan {
  if (kinds(plan).every(kind => installed[kind].has(ctx))) return plan
  const whole = installed.whole.has(ctx)
  const lane = (from: Plan['lanes'][0]) => ({ ...from, moving: whole ? from.moving : [], spectral: [] })
  return { ...plan, lanes: [lane(plan.lanes[0]), lane(plan.lanes[1])] }
}

/** Load what this plan needs. Until then its bands rest. */
export function prepareMoving(ctx: BaseAudioContext, plan: Plan) {
  const missing = kinds(plan).filter(kind => !installed[kind].has(ctx))
  if (!missing.length || !ctx.audioWorklet) return
  return Promise.all(missing.map(kind => installs[kind](ctx).then(() => { installed[kind].add(ctx) }))).then(() => true, () => false)
}

function trigger({ type, hz, q }: MovingBand, rate: number) {
  const shape = type === 'peaking' ? 'bandpass' : type === 'lowshelf' ? 'lowpass' : 'highpass'
  return sectionTerms(masterCoefficients({ type: shape, hz, q: type === 'peaking' ? q : Math.SQRT1_2, gain: 0 }, rate))
}

/** The filters of one band over the gains it can reach, as its engine plays them. */
export function bandTable(band: MovingBand, { engine, oversample }: Pick<Plan, 'engine' | 'oversample'>, rate: number, low = -30, high = 30) {
  const banks = new Map<number, ReturnType<typeof movingSections>>()
  const bank = (db: number) => {
    let sections = banks.get(db)
    if (!sections) banks.set(db, sections = movingSections(band, db))
    return sections
  }
  let miss = 0
  const make = (follow: boolean) => dynamicTable(bank(1).length, (k, gains) => {
    const result = movingTerms(gains.map(db => bank(db)[k]!), rate, follow ? engine : 0, follow && oversample)
    miss = Math.max(miss, result.miss)
    return result.terms
  }, low, high)
  const table = make(true)
  // Among many thousand extreme bands a section missed by 3 dB at most. Should
  // one ever do worse, the warped filter is always sound, if narrower on top.
  return miss > 6 ? make(false) : table
}

// Finished tables for every EQ on the page, the last one used at the end. The
// largest hold 77 kB, for eight sections. Pressing Play builds each clip's EQ
// again, and two strips have at most 32 bands.
const finished = new Map<string, DynamicTable>()
const most = 128
function recall(curve: string) {
  const table = finished.get(curve)
  if (table) {
    finished.delete(curve)
    finished.set(curve, table)
  }
  return table
}
function remember(curve: string, table: DynamicTable) {
  finished.set(curve, table)
  if (finished.size > most) finished.delete(finished.keys().next().value!)
  return table
}

/** The gains a band can have, in steps of 3 dB so that a turn of Gain or Range rarely needs a new table. */
function reach({ gain, range, scale }: MovingBand) {
  const far = Math.max(-30, Math.min(30, gain + range)) * scale, near = gain * scale
  return {
    low: Math.max(-30, 3 * Math.floor(Math.min(near, far) / 3)),
    high: Math.min(30, 3 * Math.ceil(Math.max(near, far) / 3)),
  }
}
const curveOf = ({ shape, hz, q, adaptive, mastering }: MovingBand, { engine, oversample }: Plan, rate: number, low: number, high: number) =>
  [shape, hz, q, adaptive, mastering, engine, oversample, rate, low, high].join()

/** Design every table of a plan ahead of time. Steep bands can take a tenth of
 * a second, too long to do once a start time is set. */
export function designMoving(plan: Plan, rate: number) {
  for (const { moving } of plan.lanes) for (const band of moving) {
    const { low, high } = reach(band), curve = curveOf(band, plan, rate, low, high)
    if (!recall(curve)) remember(curve, bandTable(band, plan, rate, low, high))
  }
}

/** One place for each band, so that it keeps its history while others come and go. */
function placed<T>(bands: readonly MovingBand[], make: (band: MovingBand) => T | undefined) {
  return places.map(({ id }) => {
    const band = bands.find(item => item.id.endsWith(id))
    return band && make(band)
  })
}

/** The bands that move, ahead of every still filter. One path serves all the
 * still ones of a mode, also while they fade over, so no other dial ever
 * restarts an envelope. Its output holds the lanes: both ears in Stereo,
 * otherwise one lane each. `before` is the path of the last mode. */
export function movingPath(input: AudioNode, plan: Plan, before?: { ask(give: (past: DynamicPast[][]) => void): void }) {
  const ctx = input.context, rate = ctx.sampleRate, live = !('startRendering' in ctx)
  // The gains each table covers. When a dial asks for less, the band can still
  // be out there on its way back. Keep them until eight times its attack and
  // release after the last such turn, or after a longer Release, when less than
  // a hundredth of a decibel is left.
  const covers = new Map<string, { low: number; high: number; asked: readonly [number, number]; until: number; time: number }>()
  function cover(band: MovingBand) {
    let { low, high } = reach(band), until = 0
    const now = ctx.currentTime, last = covers.get(band.id), asked = [low, high] as const, time = 8 * (band.attack + band.release)
    if (last) {
      const less = low > last.asked[0] || high < last.asked[1], out = now < last.until
      until = less || (out && time > last.time) ? now + time : last.until
      if (now < until) {
        low = Math.min(low, last.low)
        high = Math.max(high, last.high)
      }
    }
    covers.set(band.id, { low, high, asked, until, time })
    return { low, high }
  }

  // What the processor has of each band, and the bands that wait for a table.
  const sent = new Map<string, { curve: string; band: DynamicBand }>(), waiting = new Set<string>()
  /** A band that still waits stays as it was. */
  function whole(next: Plan, may: (id: string) => boolean): DynamicSetup {
    waiting.clear()
    const lane = (bands: readonly MovingBand[]) => placed(bands, band => {
      const { id } = band, { low, high } = cover(band), curve = curveOf(band, next, rate, low, high), old = sent.get(id)
      let table: DynamicTable | undefined
      if (old?.curve !== curve) {
        table = recall(curve) ?? (may(id) ? remember(curve, bandTable(band, next, rate, low, high)) : undefined)
        if (!table) {
          waiting.add(id)
          return old?.band
        }
      }
      const result: DynamicBand = {
        table: undefined, trigger: trigger(band, rate),
        hz: band.hz, gain: band.gain, range: band.range, scale: band.scale,
        threshold: band.threshold, attack: band.attack, release: band.release,
      }
      sent.set(id, { curve, band: result })
      return { ...result, table }
    })
    return { mode: next.mode, lanes: [lane(next.lanes[0].moving), lane(next.lanes[1].moving)] }
  }
  const single = (bands: readonly MovingBand[]) => placed(bands, (band): SpectralBand => ({
    ...spectralShape(band), threshold: band.threshold ?? 'auto', attack: band.attack, release: band.release,
  }))

  const processor = new AudioWorkletNode(ctx, dynamicProcessor, {
    processorOptions: { setup: whole(plan, () => true) },
    outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit',
  })
  input.connect(processor)
  let latest = plan, watched = false, users = 0
  const readings = new Map<string, DynamicReading>()
  /** Readings come by lane and place. One can still arrive after its band has gone. */
  function show(kind: 'moving' | 'spectral', data: readonly (DynamicReading | undefined)[], from: 0 | 1 = 0) {
    if (!watched) return
    data.forEach((reading, i) => {
      const { id } = places[i % places.length]!
      const band = latest.lanes[from + Math.floor(i / places.length) as 0 | 1][kind].find(item => item.id.endsWith(id))
      if (band && reading) readings.set(band.id, reading)
    })
  }
  let give: ((past: DynamicPast[][]) => void) | undefined
  processor.port.onmessage = ({ data }: MessageEvent<DynamicReading[] | { state: DynamicPast[][] }>) => {
    if ('state' in data) {
      give?.(data.state)
      give = undefined
    } else show('moving', data)
  }
  before?.ask(state => { processor.port.postMessage({ state }) })

  function spectralStage() {
    const parts: { node: AudioWorkletNode; lane: 0 | 1 }[] = [], nodes: AudioNode[] = []
    const create = (lane: 0 | 1, channels: number) => {
      const node = new AudioWorkletNode(ctx, spectralProcessor, {
        processorOptions: { bands: single(latest.lanes[lane].spectral) },
        outputChannelCount: [channels], channelCount: channels, channelCountMode: 'explicit',
      })
      node.port.onmessage = ({ data }: MessageEvent<DynamicReading[]>) => { show('spectral', data, lane) }
      if (watched) node.port.postMessage(true)
      parts.push({ node, lane })
      nodes.push(node)
      return node
    }
    let output: AudioNode, first: AudioNode
    if (plan.mode) {
      const split = first = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2)
      for (const lane of [0, 1] as const) {
        const node = create(lane, 1)
        split.connect(node, lane)
        node.connect(merge, 0, lane)
      }
      nodes.push(split, merge)
      output = merge
    } else output = first = create(0, 2)
    processor.connect(first)
    return {
      parts, output, users: 0,
      close() {
        processor.disconnect(first)
        for (const node of nodes) node.disconnect()
        for (const { node: { port } } of parts) {
          port.postMessage('close')
          port.close()
        }
      },
    }
  }
  let stage: ReturnType<typeof spectralStage> | undefined

  // Steep bands take tens of milliseconds to design. One task designs for about
  // ten of them and lets others in. Every band that waits gets its turn. After
  // such a round the next one waits four times as long as this one took, a
  // quarter of a second at most, so a dial or a route that turns takes a fifth
  // of the time. The still EQ follows at once, and at rest this path adds
  // nothing, whatever table it has.
  const round = new Set<string>()
  let spent = 0, due = 0, timer: ReturnType<typeof setTimeout> | undefined
  function send() {
    clearTimeout(timer)
    timer = undefined
    const from = performance.now()
    if (due && from >= due) {
      round.clear()
      spent = due = 0
    }
    let worked = false
    processor.port.postMessage(whole(latest, id => {
      if (live && (due || round.has(id) || (worked && performance.now() - from >= 10))) return false
      round.add(id)
      return worked = true
    }))
    if (!live) return
    const now = performance.now()
    if (worked) spent += now - from
    const more = !due && [...waiting].some(id => !round.has(id))
    if (round.size && !more) due ||= now + Math.min(250, 4 * spent)
    if (waiting.size) timer = setTimeout(send, more ? 0 : due - now)
  }
  const describe = (next: Plan) => JSON.stringify([next.engine, next.oversample, next.lanes.map(lane => [lane.moving, lane.spectral])])
  let known = describe(plan)
  function update(next: Plan) {
    const state = describe(next)
    if (state === known) return
    known = state
    latest = next
    const ids = new Set(next.lanes.flatMap(lane => lane.moving.map(band => band.id as string)))
    for (const id of sent.keys()) if (!ids.has(id)) {
      sent.delete(id)
      covers.delete(id)
    }
    for (const lane of next.lanes) for (const band of lane.spectral) ids.add(band.id)
    for (const id of readings.keys()) if (!ids.has(id)) readings.delete(id)
    send()
    for (const { node, lane } of stage?.parts ?? []) node.port.postMessage(single(next.lanes[lane].spectral))
  }
  function watch(on: boolean) {
    if (on === watched) return
    watched = on
    for (const { port } of [processor, ...stage?.parts.map(item => item.node) ?? []]) port.postMessage(on)
    if (!on) readings.clear()
  }
  function close() {
    clearTimeout(timer)
    input.disconnect(processor)
    processor.disconnect()
    processor.port.postMessage('close')
    processor.port.close()
  }
  return {
    mode: plan.mode, readings, update, watch,
    /** Hand over what the bands have heard. */
    ask(answer: (past: DynamicPast[][]) => void) {
      give = answer
      processor.port.postMessage('state')
    },
    /** Lead the sound into one still path. Close every one of them. The last
     * one closes the processors and returns true. */
    open(spectral: boolean) {
      users++
      if (spectral) (stage ??= spectralStage()).users++
      return {
        readings, update,
        output: spectral ? stage!.output : processor, frames: spectral ? spectralDelay(rate) : 0,
        close() {
          if (spectral && !--stage!.users) {
            stage!.close()
            stage = undefined
          }
          if (--users) return false
          close()
          return true
        },
      }
    },
  }
}
