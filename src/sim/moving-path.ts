import { dynamicProcessor, dynamicSource, dynamicTable, sectionTerms, type DynamicBand, type DynamicReading, type DynamicSetup } from '@waterfallsim/sdk/audio/dynamic-eq'
import { masterCoefficients } from '@waterfallsim/sdk/audio/mastering'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import { movingTerms } from '@waterfallsim/sdk/audio/section-fit'
import { spectralDelay, spectralProcessor, spectralSource, type SpectralBand } from '@waterfallsim/sdk/audio/spectral-eq'
import { movingSections, spectralShape, type eqPlan, type MovingBand } from '@waterfallsim/sdk/audio/eq/bands'

type Plan = ReturnType<typeof eqPlan>
const installs = { whole: audioModule(dynamicSource), spectral: audioModule(spectralSource) }
const installed = { whole: new WeakSet<BaseAudioContext>(), spectral: new WeakSet<BaseAudioContext>() }
type Kind = keyof typeof installs

export const isMovingPlan = (plan: Plan) => plan.lanes.some(lane => lane.moving.length || lane.spectral.length)
// The whole-band processor also splits the lanes, so it is always there.
const kinds = (plan: Plan): Kind[] => plan.lanes.some(lane => lane.spectral.length) ? ['whole', 'spectral'] : ['whole']
export const movingReady = (ctx: BaseAudioContext, plan: Plan) => kinds(plan).every(kind => installed[kind].has(ctx))

/** Load what this plan needs. Until then its bands rest. */
export function prepareMoving(ctx: BaseAudioContext, plan: Plan) {
  const missing = kinds(plan).filter(kind => !installed[kind].has(ctx))
  if (!missing.length || !ctx.audioWorklet) return
  return Promise.all(missing.map(kind => installs[kind](ctx).then(() => { installed[kind].add(ctx) }))).then(() => true, () => false)
}

/** What can change without a new processor: everything but the bands that
 * move, their number of sections, and how the lanes are split. */
export function movingKey(plan: Plan) {
  const list = (bands: readonly MovingBand[]) => bands.map(band => band.id + ':' + band.shape).join()
  return [plan.mode, plan.engine, plan.oversample, ...plan.lanes.map(lane => list(lane.moving) + '/' + list(lane.spectral))].join('|')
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

/** The bands that move, ahead of every still filter. One path outlives any
 * number of still ones, so turning another dial never restarts an envelope.
 * Its output holds the lanes: both ears in Stereo, otherwise one lane each. */
export function movingPath(input: AudioNode, plan: Plan) {
  const ctx = input.context, rate = ctx.sampleRate
  const tables = new Map<string, string>()
  // The gains each table covers. When a dial asks for less, the band can still
  // be out there on its way back. Keep them until eight releases after the last
  // such turn, or after a longer Release, when less than a hundredth of a
  // decibel is left.
  const covers = new Map<string, { low: number; high: number; asked: readonly [number, number]; until: number; release: number }>()
  function cover({ id, release }: MovingBand, low: number, high: number) {
    const now = ctx.currentTime, last = covers.get(id), asked = [low, high] as const
    let until = 0
    if (last) {
      const less = low > last.asked[0] || high < last.asked[1], out = now < last.until
      until = less || (out && release > last.release) ? now + 8 * release : last.until
      if (now < until) {
        low = Math.min(low, last.low)
        high = Math.max(high, last.high)
      }
    }
    covers.set(id, { low, high, asked, until, release })
    return { low, high }
  }
  function whole(next: Plan): DynamicSetup {
    const lane = (bands: readonly MovingBand[]) => bands.map((band): DynamicBand => {
      // Cover the way from rest to the far end in steps of 3 dB, so that a turn
      // of Gain or Range rarely needs a new table.
      const far = Math.max(-30, Math.min(30, band.gain + band.range)) * band.scale, near = band.gain * band.scale
      const { low, high } = cover(band, Math.max(-30, 3 * Math.floor(Math.min(near, far) / 3)),
        Math.min(30, 3 * Math.ceil(Math.max(near, far) / 3)))
      const curve = [band.hz, band.q, band.adaptive, low, high].join()
      const known = tables.get(band.id) === curve
      tables.set(band.id, curve)
      return {
        table: known ? undefined : bandTable(band, next, rate, low, high),
        trigger: trigger(band, rate),
        hz: band.hz, gain: band.gain, range: band.range, scale: band.scale,
        threshold: band.threshold, attack: band.attack, release: band.release,
      }
    })
    return { mode: next.mode, lanes: [lane(next.lanes[0].moving), lane(next.lanes[1].moving)] }
  }
  const single = (bands: readonly MovingBand[]) => bands.map((band): SpectralBand => ({
    ...spectralShape(band), threshold: band.threshold ?? 'auto', attack: band.attack, release: band.release,
  }))

  const processor = new AudioWorkletNode(ctx, dynamicProcessor, {
    processorOptions: { setup: whole(plan) },
    outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit',
  })
  const nodes: AudioNode[] = [processor]
  const readings = new Map<string, DynamicReading>()
  const spectral: { node: AudioWorkletNode; lane: 0 | 1 }[] = []
  let output: AudioNode = processor
  if (plan.lanes.some(lane => lane.spectral.length)) {
    const create = (lane: 0 | 1, channels: number) => {
      const node = new AudioWorkletNode(ctx, spectralProcessor, {
        processorOptions: { bands: single(plan.lanes[lane].spectral) },
        outputChannelCount: [channels], channelCount: channels, channelCountMode: 'explicit',
      })
      const names = plan.lanes[lane].spectral.map(band => band.id)
      node.port.onmessage = ({ data }: MessageEvent<DynamicReading[]>) => {
        names.forEach((id, i) => { if (data[i]) readings.set(id, data[i]) })
      }
      spectral.push({ node, lane })
      nodes.push(node)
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
  input.connect(processor)

  const ids = plan.lanes.flatMap(lane => lane.moving.map(band => band.id))
  processor.port.onmessage = ({ data }: MessageEvent<DynamicReading[]>) => {
    data.forEach((reading, i) => { readings.set(ids[i]!, reading) })
  }
  // Steep bands take tens of milliseconds to design. While a dial or a route
  // turns one, design at most a fifth of the time. The still EQ follows at
  // once, and at rest this path adds nothing, whatever table it has.
  const live = !('startRendering' in ctx)
  let latest = plan, due = 0, timer: ReturnType<typeof setTimeout> | undefined
  function design() {
    clearTimeout(timer)
    timer = undefined
    const from = performance.now()
    processor.port.postMessage(whole(latest))
    const now = performance.now()
    due = now + 4 * (now - from)
  }
  let watched = false, sent = JSON.stringify(plan.lanes.map(lane => [lane.moving, lane.spectral]))
  return {
    key: movingKey(plan), output, readings, frames: spectral.length ? spectralDelay(rate) : 0,
    update(next: Plan) {
      const state = JSON.stringify(next.lanes.map(lane => [lane.moving, lane.spectral]))
      if (state === sent) return
      sent = state
      latest = next
      const wait = due - performance.now()
      if (!live || wait <= 0) design()
      else timer ??= setTimeout(design, wait)
      for (const { node, lane } of spectral) node.port.postMessage(single(next.lanes[lane].spectral))
    },
    watch(on: boolean) {
      if (on === watched) return
      watched = on
      for (const { port } of [processor, ...spectral.map(item => item.node)]) port.postMessage(on)
      if (!on) readings.clear()
    },
    close() {
      clearTimeout(timer)
      input.disconnect(processor)
      for (const node of nodes) node.disconnect()
      for (const node of [processor, ...spectral.map(item => item.node)]) {
        node.port.postMessage('close')
        node.port.close()
      }
    },
  }
}
