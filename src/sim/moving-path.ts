import { audioKernelFailure } from '@waterfallsim/sdk/audio/kernel'
import { checkAudioRender, failRender, listenWorklet, renderEnd } from '@waterfallsim/sdk/audio/render'
import { dynamicNode, dynamicSource, dynamicTable, prepareEQ, sectionTerms, type DynamicBand, type DynamicReading, type DynamicSetup, type DynamicTable } from '@waterfallsim/sdk/audio/dynamic-eq'
import { fourierNode, prepareFourier } from '@waterfallsim/sdk/audio/fourier'
import { masterCoefficients } from '@waterfallsim/sdk/audio/mastering'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import { movingTerms } from '@waterfallsim/sdk/audio/section-fit'
import { spectralDelay, spectralProcessor, spectralSource, type SpectralBand } from '@waterfallsim/sdk/audio/spectral-eq'
import { bands as places, movingSections, spectralShape, type eqPlan, type MovingBand } from '@waterfallsim/sdk/audio/eq/bands'

type Plan = ReturnType<typeof eqPlan>
const installWhole = audioModule(dynamicSource)
const installSpectral = audioModule(spectralSource)
const installs = {
  whole: (ctx: BaseAudioContext) => Promise.all([installWhole(ctx), prepareEQ()]),
  spectral: (ctx: BaseAudioContext) => Promise.all([installSpectral(ctx), prepareFourier()]),
}
const installed = { whole: new WeakSet<BaseAudioContext>(), spectral: new WeakSet<BaseAudioContext>() }
type Kind = keyof typeof installs

export const isSpectralPlan = (plan: Plan) => plan.lanes.some(lane => lane.spectral.length)
export const isMovingPlan = (plan: Plan) => isSpectralPlan(plan) || plan.lanes.some(lane => lane.moving.length)
// The whole-band processor also splits the lanes, so it is always there.
const kinds = (plan: Plan): Kind[] => isSpectralPlan(plan) ? ['whole', 'spectral'] : ['whole']

/** Keep the mixer clock and the requested dry share while loading. Muting
 * both lanes preserves latency, whereas setting wet to zero means bypass. */
export function readyPlan(ctx: BaseAudioContext, plan: Plan): Plan {
  if (kinds(plan).every(kind => installed[kind].has(ctx))) return plan
  const silent = (): Plan['lanes'][0] => ({ filters: [], level: 0, moving: [], spectral: [] })
  return { ...plan, common: [], mode: 0, lanes: [silent(), silent()] }
}

/** The same curve with every band that still needs its processor at rest. */
export function restingPlan(ctx: BaseAudioContext, plan: Plan): Plan {
  const whole = installed.whole.has(ctx)
  const lane = (from: Plan['lanes'][0]) => ({ ...from, moving: whole ? from.moving : [], spectral: [] })
  return { ...plan, lanes: [lane(plan.lanes[0]), lane(plan.lanes[1])] }
}

/** Load the complete plan. A partial install cannot drive either ear. */
export function prepareMoving(ctx: BaseAudioContext, plan: Plan) {
  const missing = kinds(plan).filter(kind => !installed[kind].has(ctx))
  if (!missing.length) return
  return Promise.all(missing.map(kind => installs[kind](ctx).then(() => { installed[kind].add(ctx) }))).then(() => true, cause => {
    // The graph barrier may run before readyToMove sees this rejection.
    // Both observers should report a load failure, distinct from a later trap.
    failRender(ctx, 'An EQ', eqFailure)
    audioKernelFailure('Moving EQ', 'worklet preparation failed', cause)
    return false
  })
}

function trigger({ type, hz, q }: MovingBand, rate: number) {
  const shape = type === 'peaking' ? 'bandpass' : type === 'lowshelf' ? 'lowpass' : 'highpass'
  return sectionTerms(masterCoefficients({ type: shape, hz, q: type === 'peaking' ? q : Math.SQRT1_2, gain: 0 }, rate))
}

/** The filters of one band over the gains it can reach, as its engine plays them. */
export function bandTable(band: MovingBand, { engine, oversample }: Pick<Plan, 'engine' | 'oversample'>, rate: number, low = -30, high = 30) {
  const banks = new Map<number, ReturnType<typeof movingSections>>()
  const bank = (db: number) => {
    const sections = banks.get(db) ?? movingSections(band, db)
    banks.set(db, sections)
    return sections
  }
  return dynamicTable(bank(1).length, (k, gains) => movingTerms(gains.map(db => bank(db)[k]!), rate, engine, oversample), low, high)
}

// Finished tables for every EQ on the page, the last one used at the end. The
// largest hold 77 kB, for eight sections. Pressing Play builds each clip's EQ
// again, and two strips have at most 32 bands.
const finished = new Map<string, DynamicTable>()
const most = 128
const curveOf = ({ shape, hz, q, adaptive, mastering }: MovingBand, { engine, oversample }: Plan, rate: number) =>
  [shape, hz, q, adaptive, mastering, engine, oversample, rate].join()
/** The table of a band, once it is there for all gains that the band can have. */
function finishedTable(band: MovingBand, plan: Plan, rate: number) {
  const curve = curveOf(band, plan, rate), table = finished.get(curve), { low, high } = reach(band)
  if (!table || table.low > low || table.high < high) return
  finished.delete(curve)
  finished.set(curve, table)
  return table
}
function tableOf(band: MovingBand, plan: Plan, rate: number) {
  const ready = finishedTable(band, plan, rate)
  if (ready) return ready
  const curve = curveOf(band, plan, rate), last = finished.get(curve), { low, high } = reach(band)
  const table = bandTable(band, plan, rate, Math.min(low, last?.low ?? low), Math.max(high, last?.high ?? high))
  finished.delete(curve)
  finished.set(curve, table)
  if (finished.size > most) finished.delete(finished.keys().next().value!)
  return table
}
/** In steps of 3 dB, so that a turn of Gain or Range rarely needs a new table. */
function reach({ gain, range, scale }: MovingBand) {
  const far = Math.max(-30, Math.min(30, gain + range)) * scale, near = gain * scale
  return {
    low: Math.max(-30, 3 * Math.floor(Math.min(near, far, 0) / 3)),
    high: Math.min(30, 3 * Math.ceil(Math.max(near, far, 0) / 3)),
  }
}

/** Design the tables of a plan ahead of time, and return whether all are there.
 * A steep band takes up to tens of milliseconds, eight of them too long to do
 * once a start time is set. Pass a time in milliseconds to stop after it. With
 * 0 it designs nothing and only answers. */
export function designMoving(plan: Plan, rate: number, time = Infinity) {
  const from = performance.now()
  let worked = false
  for (const { moving } of plan.lanes) for (const band of moving) {
    if (finishedTable(band, plan, rate)) continue
    if (!time || (worked && performance.now() - from >= time)) return false
    tableOf(band, plan, rate)
    worked = true
  }
  return true
}

/** One place for each band, so that it keeps its history while others come and go. */
function placed<T>(bands: readonly MovingBand[], make: (band: MovingBand) => T) {
  return places.map(({ id }) => {
    const band = bands.find(item => item.id.endsWith(id))
    return band && make(band)
  })
}

const describe = ({ mode, engine, oversample, lanes }: Plan) => JSON.stringify([mode, engine, oversample, lanes.map(lane => [lane.moving, lane.spectral])])
let paths = 0

export const eqFailure = 'The EQ could not load'

// Preserve the original entry points for clients of the EQ SDK.
export { checkAudioRender as checkMovingRender, finishAudioRender as finishMovingRender } from '@waterfallsim/sdk/audio/render'

/** Load the processors and design the filters of these plans. Everything that
 * sets a start time waits for this first, or the first notes play without
 * their movement and many steep bands eat into the time before them. A dial can
 * turn meanwhile, so it reads the plans again until nothing is missing. Says
 * whether it had to load any, since other things can change in that time. */
export async function readyToMove(ctx: BaseAudioContext, read: () => readonly Plan[]) {
  let waited = false
  for (;;) {
    checkAudioRender(ctx)
    const plans = read().filter(isMovingPlan)
    const loads = plans.flatMap(plan => prepareMoving(ctx, plan) ?? [])
    if (!loads.length) {
      for (const plan of plans) designMoving(plan, ctx.sampleRate)
      return waited
    }
    waited = true
    if ((await Promise.all(loads)).includes(false)) throw Error(eqFailure)
  }
}

/** The bands that move, ahead of the still filters. Still paths with the same
 * moving bands share one. A path with others gets its own and takes over from
 * `before` what the bands have heard, so that each still path hears the
 * movement that belongs to it, also while one fades into the next. The output
 * holds the lanes: both ears in Stereo, otherwise one lane each. */
export function movingPath(
  input: AudioNode, plan: Plan, previous?: { id: number; mode: number; readings: ReadonlyMap<string, DynamicReading> },
) {
  // Between Mid/Side and Left/Right the lanes change their sound, and what one
  // heard would ring on in the other. There the bands begin anew.
  const other = !!previous?.mode && !!plan.mode && previous.mode !== plan.mode
  const before = other ? undefined : previous
  const ctx = input.context, rate = ctx.sampleRate, id = ++paths, after = before?.id
  const sent = new Map<string, DynamicTable>()
  function whole(next: Plan): DynamicSetup {
    const lane = (bands: readonly MovingBand[]) => placed(bands, (band): DynamicBand => {
      const table = tableOf(band, next, rate), same = sent.get(band.id) === table
      sent.set(band.id, table)
      return {
        table: same ? undefined : table, trigger: trigger(band, rate),
        hz: band.hz, gain: band.gain, range: band.range, scale: band.scale,
        threshold: band.threshold, attack: band.attack, release: band.release, firm: !!band.firm,
      }
    })
    return { mode: next.mode, lanes: [lane(next.lanes[0].moving), lane(next.lanes[1].moving)] }
  }
  const single = (bands: readonly MovingBand[]) => placed(bands, (band): SpectralBand => ({
    ...spectralShape(band), threshold: band.threshold ?? 'auto', attack: band.attack, release: band.release,
  }))

  let latest = plan
  const readings = new Map(before?.readings)
  /** Readings come by lane and place. One can still arrive after its band has gone. */
  function show(kind: 'moving' | 'spectral', data: readonly (DynamicReading | undefined)[], from: 0 | 1 = 0) {
    if (!watched || failed || closed) return
    data.forEach((reading, i) => {
      const { id } = places[i % places.length]!
      const band = latest.lanes[from + Math.floor(i / places.length) as 0 | 1][kind].find(item => item.id.endsWith(id))
      if (band && reading) readings.set(band.id, reading)
    })
  }
  const end = renderEnd(ctx)
  const retire: (() => void)[] = []
  function listen(node: AudioWorkletNode, kind: 'moving' | 'spectral', lane: 0 | 1 = 0) {
    retire.push(listenWorklet<readonly (DynamicReading | undefined)[]>(ctx, node, 'An EQ', data => show(kind, data, lane), () => fail(kind)))
  }
  const processor = dynamicNode(ctx, {
    processorOptions: { setup: whole(plan), id, after, renderEnd: end },
    outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit',
  })
  listen(processor, 'moving')
  const nodes: AudioNode[] = [processor], workers = [processor]
  const spectral: { node: AudioWorkletNode; lane: 0 | 1 }[] = []
  let output: AudioNode = processor
  // Connect the input last. If a lane refuses the cloned module, retire
  // the processors already constructed, including their export barriers.
  try {
    if (isSpectralPlan(plan)) {
      const create = (lane: 0 | 1, channels: number) => {
        const node = fourierNode(ctx, spectralProcessor, {
          processorOptions: { bands: single(plan.lanes[lane].spectral), id: id + '/' + lane, after: after + '/' + lane, renderEnd: end },
          outputChannelCount: [channels], channelCount: channels, channelCountMode: 'explicit',
        })
        listen(node, 'spectral', lane)
        spectral.push({ node, lane })
        nodes.push(node)
        workers.push(node)
        return node
      }
      if (plan.mode) {
        const split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2)
        nodes.push(split, merge)
        processor.connect(split)
        for (const lane of [0, 1] as const) {
          const node = create(lane, 1)
          split.connect(node, lane)
          node.connect(merge, 0, lane)
        }
        output = merge
      } else output = processor.connect(create(0, 2))
    }
    input.connect(processor)
  } catch (cause) {
    failRender(ctx, 'An EQ')
    for (const node of nodes) node.disconnect()
    for (const close of retire) close()
    throw cause
  }
  let watched = false, known = describe(plan)
  let failed = false, closed = false
  const listeners = new Set<() => void>()
  function fail(kind: 'moving' | 'spectral') {
    if (failed || closed) return
    failed = true
    readings.clear()
    // A retiring filter and its successor may still share these processors.
    for (const mute of listeners) mute()
    listeners.clear()
    // The other lane may still be a live source even with its fader gone.
    // Retiring a port twice is safe when the owning graph later closes.
    for (const close of retire) close()
    audioKernelFailure(kind === 'spectral' ? 'Spectral EQ' : 'Dynamic EQ', 'processor stopped')
  }
  function forget(next: Plan) {
    const ids = new Set<string>()
    for (const { moving } of next.lanes) for (const band of moving) ids.add(band.id)
    for (const id of sent.keys()) if (!ids.has(id)) sent.delete(id)
    for (const { spectral } of next.lanes) for (const band of spectral) ids.add(band.id)
    for (const id of readings.keys()) if (!ids.has(id)) readings.delete(id)
  }
  forget(plan)
  return {
    id, mode: plan.mode, output, readings, frames: spectral.length ? spectralDelay(rate) : 0,
    /** Whether a still path of this plan can listen here. */
    plays: (next: Plan) => !failed && describe(next) === known,
    get failed() { return failed },
    onFailure(mute: () => void) {
      if (failed) mute()
      else listeners.add(mute)
      return () => listeners.delete(mute)
    },
    /** The same mode, and spectral bands only where there were some. */
    update(next: Plan) {
      if (failed || closed) return
      const state = describe(next)
      if (state === known) return
      known = state
      latest = next
      forget(next)
      processor.port.postMessage(whole(next))
      for (const { node, lane } of spectral) node.port.postMessage(single(next.lanes[lane].spectral))
    },
    watch(on: boolean) {
      if (failed || closed || on === watched) return
      watched = on
      for (const { port } of workers) port.postMessage(on)
      if (!on) readings.clear()
    },
    close() {
      closed = true
      listeners.clear()
      input.disconnect(processor)
      for (const node of nodes) node.disconnect()
      for (const close of retire) close()
    },
  }
}
