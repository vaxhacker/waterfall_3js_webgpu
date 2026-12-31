import { dynamicProcessor, dynamicSource, dynamicTable, sectionTerms, type DynamicBand, type DynamicReading, type DynamicSetup, type DynamicTable } from '@waterfallsim/sdk/audio/dynamic-eq'
import { doubleRateOutput, masterCoefficients, masterCorrection, naturalEngine, type Biquad } from '@waterfallsim/sdk/audio/mastering'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import { movingTerms } from '@waterfallsim/sdk/audio/section-fit'
import { spectralDelay, spectralProcessor, spectralSource, type SpectralBand } from '@waterfallsim/sdk/audio/spectral-eq'
import { bands as places, movingSections, spectralShape, type eqPlan, type MovingBand } from '@waterfallsim/sdk/audio/eq/bands'

type Plan = ReturnType<typeof eqPlan>
const installs = { whole: audioModule(() => dynamicSource() + cascadeSource()), spectral: audioModule(spectralSource) }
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
/** Load the processors and design the filters of these plans. Everything that
 * sets a start time waits for this first, or the first notes play without
 * their movement and many steep bands eat into the time before them. A dial can
 * turn meanwhile, so it reads the plans again until nothing is missing. */
export async function readyToMove(ctx: BaseAudioContext, read: () => readonly Plan[]) {
  for (;;) {
    const plans = read().filter(isMovingPlan)
    if (plans.length && !ctx.audioWorklet) throw Error(eqFailure)
    const loads = plans.flatMap(plan => prepareMoving(ctx, plan) ?? [])
    if (!loads.length) {
      for (const plan of plans) designMoving(plan, ctx.sampleRate)
      return
    }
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
        threshold: band.threshold, attack: band.attack, release: band.release,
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
    if (!watched) return
    data.forEach((reading, i) => {
      const { id } = places[i % places.length]!
      const band = latest.lanes[from + Math.floor(i / places.length) as 0 | 1][kind].find(item => item.id.endsWith(id))
      if (band && reading) readings.set(band.id, reading)
    })
  }
  const processor = new AudioWorkletNode(ctx, dynamicProcessor, {
    processorOptions: { setup: whole(plan), id, after },
    outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit',
  })
  processor.port.onmessage = ({ data }: MessageEvent<DynamicReading[]>) => { show('moving', data) }
  input.connect(processor)
  const nodes: AudioNode[] = [processor], workers = [processor]
  const spectral: { node: AudioWorkletNode; lane: 0 | 1 }[] = []
  let output: AudioNode = processor
  if (isSpectralPlan(plan)) {
    const create = (lane: 0 | 1, channels: number) => {
      const node = new AudioWorkletNode(ctx, spectralProcessor, {
        processorOptions: { bands: single(plan.lanes[lane].spectral), id: id + '/' + lane, after: after + '/' + lane },
        outputChannelCount: [channels], channelCount: channels, channelCountMode: 'explicit',
      })
      node.port.onmessage = ({ data }: MessageEvent<DynamicReading[]>) => { show('spectral', data, lane) }
      spectral.push({ node, lane })
      nodes.push(node)
      workers.push(node)
      return node
    }
    if (plan.mode) {
      const split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2)
      processor.connect(split)
      for (const lane of [0, 1] as const) {
        const node = create(lane, 1)
        split.connect(node, lane)
        node.connect(merge, 0, lane)
      }
      nodes.push(split, merge)
      output = merge
    } else output = processor.connect(create(0, 2))
  }
  let watched = false, known = describe(plan)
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
    plays: (next: Plan) => describe(next) === known,
    /** The same mode, and spectral bands only where there were some. */
    update(next: Plan) {
      const state = describe(next)
      if (state === known) return
      known = state
      latest = next
      forget(next)
      processor.port.postMessage(whole(next))
      for (const { node, lane } of spectral) node.port.postMessage(single(next.lanes[lane].spectral))
    },
    watch(on: boolean) {
      if (on === watched) return
      watched = on
      for (const { port } of workers) port.postMessage(on)
      if (!on) readings.clear()
    },
    close() {
      input.disconnect(processor)
      for (const node of nodes) node.disconnect()
      for (const { port } of workers) {
        port.postMessage('close')
        port.close()
      }
    },
  }
}

const cascadeProcessor = 'cascade-moving-iir'
type Coefficients = Biquad
type Registers = { u: number; v: number; beforeU: number; beforeV: number }

/** As in the mastering processor, keep both phases and every intermediate
 * sample in double precision. Each ear owns its copy, even during the fade. */
function cascadeChannel(sections: Coefficients[], take: number) {
  const state = sections.map(([b0, b1, b2, , a1, a2]) => ({ b0, b1, b2, a1, a2, u: 0, v: 0, beforeU: 0, beforeV: 0 }))
  let ringing = false, at = -1
  const block = new Float64Array(256)
  function run(
    time: number, input: Float32Array | undefined, even: Float32Array,
    odd?: Float32Array, past?: { at: number; state: Registers[] },
  ) {
    // Connecting the graph can take a block. Take the history at the first
    // input, even when the old processor ran first in this same block.
    if (past) for (let i = 0; i < take; i++) {
      const stage = state[i]!, old = past.state[i]!
      stage.u = past.at === time ? old.beforeU : old.u
      stage.v = past.at === time ? old.beforeV : old.v
      if (stage.u || stage.v) ringing = true
    }
    // A connected strip can send silence for the whole song.
    if (!ringing) {
      if (!input) return
      let i = 0
      while (i < input.length && !input[i]) i++
      if (i === input.length) return
    }
    at = time
    for (let start = 0; start < even.length; start += 128) {
      const end = Math.min(start + 128, even.length)
      let length = 0
      for (let i = start; i < end; i++) {
        const x = input?.[i] ?? 0
        block[length++] = Number.isFinite(x) ? x : 0
        if (odd) block[length++] = 0
      }
      ringing = false
      for (let i = 0; i < state.length; i++) {
        const stage = state[i]!
        const { b0, b1, b2, a1, a2 } = stage
        let { u, v } = stage
        if (!start) {
          stage.beforeU = u
          stage.beforeV = v
        }
        for (let k = 0; k < length; k++) {
          const x = block[k]!, y = b0 * x + u
          u = b1 * x - a1 * y + v
          v = b2 * x - a2 * y
          block[k] = y
        }
        stage.u = Math.abs(u) < 1e-30 ? 0 : u
        stage.v = Math.abs(v) < 1e-30 ? 0 : v
        if (stage.u || stage.v) ringing = true
      }
      let at = 0
      for (let i = start; i < end; i++) {
        even[i] = block[at++]!
        if (odd) odd[i] = block[at++]!
      }
    }
  }
  return { state, run, get at() { return at } }
}

function cascadeSource() {
  return `
  const channel = ${cascadeChannel.toString()}
  const cascades = new Map()
  registerProcessor('${cascadeProcessor}', class extends AudioWorkletProcessor {
    constructor({processorOptions}) {
      super()
      const { id, after, sections, take, channels } = processorOptions
      this.after = take ? after : undefined
      this.channels = Array.from({length: channels}, () => channel(sections, take))
      cascades.set(id, this.channels)
      this.open = true
      this.port.onmessage = ({data}) => {
        if (data === 'close') {
          cascades.delete(id)
          this.open = false
        }
      }
    }
    process(inputs, outputs) {
      if (!this.open) return false
      const past = this.after && cascades.get(this.after)
      for (let i = 0; i < this.channels.length; i++)
        this.channels[i].run(currentTime, inputs[0][i], outputs[0][i], outputs[1]?.[i], past?.[i])
      if (inputs[0].length || !past) this.after = undefined
      return true
    }
  })`
}

/** Only recursive sections have registers to pass on. The single correction
 * or halfband filter still belongs to the whole lane, as does its delay. */
export function movingCascade(
  source: AudioNode, bank: Plan['common'], sections: Coefficients[], plan: Plan, channels: number, nodes: AudioNode[], take: number, after?: number,
) {
  const ctx = source.context, rate = ctx.sampleRate, id = ++paths
  const processor = new AudioWorkletNode(ctx, cascadeProcessor, {
    processorOptions: { id, after, sections, take, channels },
    numberOfOutputs: plan.oversample ? 2 : 1,
    outputChannelCount: plan.oversample ? [channels, channels] : [channels],
    channelCount: channels, channelCountMode: 'explicit',
  })
  nodes.push(processor)
  source.connect(processor)
  function convolve(taps: Float32Array, output = 0) {
    const node = ctx.createConvolver(), buffer = ctx.createBuffer(1, taps.length, rate)
    buffer.getChannelData(0).set(taps)
    node.normalize = false
    node.buffer = buffer
    node.channelCountMode = 'explicit'
    node.channelCount = channels
    nodes.push(node)
    return processor.connect(node, output)
  }
  let end: AudioNode = processor
  if (plan.oversample) {
    const { even, odd } = doubleRateOutput(rate)
    end = ctx.createGain()
    nodes.push(end)
    convolve(even).connect(end)
    convolve(odd, 1).connect(end)
  } else if (plan.engine === naturalEngine) end = convolve(masterCorrection(bank, rate, sections))
  return {
    id, end, update() {},
    close() {
      processor.port.postMessage('close')
      processor.port.close()
    },
  }
}
