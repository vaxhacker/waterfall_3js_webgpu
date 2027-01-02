/**
 * PUMPHOUSE, a fast compressor that can be worked by another channel.
 *
 * The strip comes in through `input`. The channel that it listens to comes in through
 * `key`, which the host connects. Without one it listens to its own strip. The sound
 * itself is in pumphouse-kernel.ts. This file has the dials, the presets, the audio
 * nodes around that kernel and the live readings for the picture.
 */
import { audioModule } from '@waterfallsim/sdk/audio/module'
import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'
import { processorStopped, type StreamPlayer } from '@waterfallmusic/sdk/constellation/voices'
import {
  aheadFrames,
  halfTaps,
  keyFilters,
  pumpKernel,
  pumpScales,
  sliceFrames,
  sliceSize,
  tapsPerSide,
  type PumpReport,
} from '@waterfallmusic/sdk/constellation/pumphouse-kernel'

export const scales = pumpScales()
const taps = halfTaps(tapsPerSide)

const milliseconds = (ms: number) =>
  (ms < 1 ? ms.toFixed(2) : ms < 10 ? ms.toFixed(1) : String(Math.round(ms))) + ' ms'
export const hertz = (hz: number) => (hz < 1000 ? Math.round(hz) + ' Hz' : (hz / 1000).toFixed(1) + ' kHz')

const dials: Dial[] = [
  { key: 'circuit', label: 'Circuit', min: 0, max: 1, step: 1, value: 1, choices: ['Grab', 'Pump'] },
  { key: 'threshold', label: 'Threshold', min: -60, max: 0, step: 0.5, value: -24, unit: ' dB' },
  {
    key: 'ratio',
    label: 'Ratio',
    min: 1,
    max: 20,
    step: 0.1,
    value: 8,
    display: v => Number(v.toFixed(1)) + ':1',
  },
  { key: 'knee', label: 'Knee', min: 0, max: 24, step: 0.5, value: 6, unit: ' dB' },
  { key: 'depth', label: 'Depth', min: 0, max: 48, step: 0.5, value: 18, unit: ' dB' },
  // 37 and 57 are 0.3 ms and 140 ms: shut before the body of a kick, open an eighth later at 120 BPM.
  {
    key: 'attack',
    label: 'Attack',
    min: 0,
    max: 100,
    step: 0.5,
    value: 37,
    display: v => milliseconds(scales.attack(v)),
  },
  { key: 'hold', label: 'Hold', min: 0, max: 200, step: 1, value: 10, unit: ' ms' },
  {
    key: 'release',
    label: 'Release',
    min: 0,
    max: 100,
    step: 0.5,
    value: 57,
    display: v => milliseconds(scales.release(v)),
  },
  { key: 'bend', label: 'Bend', min: -100, max: 100, step: 1, value: 35, unit: '%' },
  {
    key: 'ahead',
    label: 'Lookahead',
    min: 0,
    max: aheadFrames.length - 1,
    step: 1,
    value: 1,
    choices: ['Off', '1 ms', '5 ms', '10 ms'],
  },
  { key: 'auto', label: 'Auto', min: 0, max: 1, step: 1, value: 0, hidden: true },
  { key: 'color', label: 'Color', min: 0, max: 100, step: 1, value: 15, unit: '%' },
  { key: 'output', label: 'Output', min: -24, max: 24, step: 0.5, value: 0, unit: ' dB' },
  { key: 'keyGain', label: 'Gain', min: -24, max: 24, step: 0.5, value: 0, unit: ' dB' },
  {
    key: 'keyLow',
    label: 'Low cut',
    min: 0,
    max: 100,
    step: 0.5,
    value: 0,
    display: v => (v > 0 ? hertz(scales.hertz(v)) : 'Off'),
  },
  {
    key: 'bell',
    label: 'Bell',
    min: 0,
    max: 100,
    step: 0.5,
    value: 20,
    display: v => hertz(scales.hertz(v)),
  },
  { key: 'bellGain', label: 'Bell gain', min: -18, max: 18, step: 0.5, value: 0, unit: ' dB' },
  { key: 'bellWidth', label: 'Bell Q', min: 0.3, max: 8, step: 0.1, value: 1 },
  {
    key: 'keyHigh',
    label: 'High cut',
    min: 0,
    max: 100,
    step: 0.5,
    value: 100,
    display: v => (v < 100 ? hertz(scales.hertz(v)) : 'Off'),
  },
]

const presets = [
  // Finds the level and the tempo by itself.
  { name: 'Night shift', patch: { auto: 1, depth: 20, hold: 20, bend: 45 } },
  // A kick alone opens the valve. The high cut keeps hats out of the key.
  { name: 'Kick valve', patch: { depth: 24, attack: 20, release: 62, bend: 60, keyHigh: 32, hold: 25 } },
  { name: 'Short stroke', patch: { circuit: 0, depth: 12, attack: 8, hold: 0, release: 35, bend: 0 } },
  { name: 'Big cylinder', patch: { depth: 36, ratio: 20, hold: 60, release: 72, bend: 75, color: 30 } },
  { name: 'Soft bellows', patch: { depth: 8, ratio: 3, knee: 18, attack: 58, release: 70, bend: -25 } },
  {
    name: 'Red gauge',
    patch: { circuit: 0, ratio: 20, threshold: -36, depth: 30, release: 42, bend: 20, color: 70, output: 9 },
  },
  // Listens where a voice is, and not to its rumble or its breath.
  {
    name: 'Foreman talking',
    patch: { depth: 10, ratio: 4, attack: 55, hold: 120, release: 82, bend: 0, keyLow: 36, keyHigh: 78 },
  },
]

/** One channel of everything that the picture shows, straight from the audio thread. */
export interface PumpView {
  /** Slices of the meter, the oldest first: key, input, output and dip, as in the kernel. */
  readonly slices: Float32Array
  /** Counts the slices of all time, for a picture that moves on by what is new. */
  readonly count: number
  /** Frames of audio in one slice, over the sample rate. */
  readonly seconds: number
  readonly threshold: number
  readonly release: number
  /** The sound in the key before its filters, in dB for each bin, or undefined. */
  readonly spectrum: Float32Array | undefined
  readonly rate: number
  /** The key itself is on the output now. */
  readonly listening: boolean
}
interface Station {
  read(): PumpView
  listen(on: boolean): void
}
// A window draws one device and knows it by its patch, as every copy has a patch of its own.
const stations = new WeakMap<Patch, Station>()
/** What the device with this patch does now. Asking also fetches what comes next. */
export const readPump = (patch: Patch) => stations.get(patch)?.read()
/** Hear the key itself, after its gain and filters. Never part of the song. */
export const listenToKey = (patch: Patch, on: boolean) => stations.get(patch)?.listen(on)

const fast = (patch: Patch) => aheadFrames[Math.round(patch.ahead!)] ?? 0

export const pumpSource = () => `
const kernel=${pumpKernel.toString()}
const filters=${keyFilters.toString()}
const scales=(${pumpScales.toString()})()
registerProcessor('wf-pumphouse',class extends AudioWorkletProcessor{
 constructor(){
  super()
  this.engine=kernel(sampleRate,scales,filters,${JSON.stringify(taps)},${JSON.stringify(aheadFrames)},${sliceSize},${sliceFrames})
  this.port.onmessage=({data})=>{
   if(data===null)this.engine=null
   else if(!this.engine)return
   else if(data.patch)this.engine.configure(data.patch)
   else if('outside' in data)this.engine.listenTo(data.outside)
   else if('listen' in data)this.engine.audition(data.listen)
   else{
    const report=this.engine.report()
    this.port.postMessage(report,[report.slices.buffer])
   }
  }
 }
 process([strip,key=[]],[out]){
  if(!this.engine)return false
  this.engine.render(strip[0],strip[1],key[0],key[1],out[0],out[1])
  return true
 }
})
`
const install = audioModule(pumpSource)

type Message = { patch: Patch } | { outside: boolean } | { listen: boolean } | { read: true }

/** Slices that the picture can look back on, near four seconds at 48 kHz. */
export const history = 768

function create(ctx: BaseAudioContext, output: AudioNode): StreamPlayer {
  const stereo = () => {
    const node = ctx.createGain()
    node.channelCount = 2
    node.channelCountMode = 'explicit'
    return node
  }
  const input = stereo()
  const key = stereo()
  const live = !('startRendering' in ctx)
  let closed = false
  let outside = false
  let current: Patch | undefined
  let disconnect = () => {}
  const pending: Message[] = []
  let send = (message: Message) => {
    pending.push(message)
  }
  function open(dispatch: (message: Message) => void) {
    send = dispatch
    pending.forEach(send)
    pending.length = 0
  }

  // ── What the picture reads ──────────────────────────────────────────────
  const slices = new Float32Array(history * sliceSize)
  let count = 0
  let asked = false
  let listening = false
  let threshold = 0
  let release = 0
  let ear: { node: AnalyserNode; from: AudioNode; bins: Float32Array<ArrayBuffer> } | undefined
  function receive(report: PumpReport) {
    asked = false
    threshold = report.threshold
    release = report.release
    const fresh = report.slices.subarray(-slices.length)
    slices.copyWithin(0, fresh.length)
    slices.set(fresh, slices.length - fresh.length)
    count += report.slices.length / sliceSize
  }
  /** The analyser is only made once a picture looks, and hears what the filters hear. */
  function spectrum() {
    const from = outside ? key : input
    if (!ear) {
      const node = ctx.createAnalyser()
      node.fftSize = 2048
      node.smoothingTimeConstant = 0.7
      ear = { node, from, bins: new Float32Array(node.frequencyBinCount) }
      from.connect(node)
    } else if (ear.from !== from) {
      ear.from.disconnect(ear.node)
      from.connect(ear.node)
      ear.from = from
    }
    ear.node.getFloatFrequencyData(ear.bins)
    return ear.bins
  }
  const station: Station = {
    read() {
      if (!closed && !asked) {
        asked = true
        send({ read: true })
      }
      return {
        slices,
        count,
        seconds: sliceFrames / ctx.sampleRate,
        threshold,
        release,
        spectrum: closed ? undefined : spectrum(),
        rate: ctx.sampleRate,
        listening,
      }
    },
    listen(on) {
      if (closed) return
      listening = on
      send({ listen: on })
    },
  }

  // A script processor has one input, so both stereo sounds travel in one of four channels.
  function buffered() {
    const merger = ctx.createChannelMerger(4)
    const splitters = [input, key].map((node, i) => {
      const splitter = ctx.createChannelSplitter(2)
      node.connect(splitter)
      for (const side of [0, 1]) splitter.connect(merger, side, 2 * i + side)
      return splitter
    })
    const engine = pumpKernel(ctx.sampleRate, scales, keyFilters, taps, aheadFrames, sliceSize, sliceFrames)
    const unit = ctx.createScriptProcessor(512, 4, 2)
    unit.onaudioprocess = ({ inputBuffer: from, outputBuffer: to }) =>
      engine.render(
        from.getChannelData(0),
        from.getChannelData(1),
        from.getChannelData(2),
        from.getChannelData(3),
        to.getChannelData(0),
        to.getChannelData(1),
      )
    merger.connect(unit).connect(output)
    disconnect = () => {
      unit.onaudioprocess = null
      for (const node of [...splitters, merger, unit]) node.disconnect()
    }
    open(message => {
      if ('patch' in message) engine.configure(message.patch)
      else if ('outside' in message) engine.listenTo(message.outside)
      else if ('listen' in message) engine.audition(message.listen)
      else receive(engine.report())
    })
  }
  let ready: Promise<void> | undefined
  if (!ctx.audioWorklet) buffered()
  else
    ready = install(ctx).then(() => {
      if (closed) return
      const node = new AudioWorkletNode(ctx, 'wf-pumphouse', { numberOfInputs: 2, outputChannelCount: [2] })
      node.onprocessorerror = () => processorStopped(ctx, device.title, output)
      node.port.onmessage = ({ data }: MessageEvent<PumpReport>) => receive(data)
      input.connect(node, 0, 0)
      key.connect(node, 0, 1)
      node.connect(output)
      disconnect = () => {
        node.port.postMessage(null)
        node.port.close()
        node.disconnect()
      }
      open(message => node.port.postMessage(message))
    })

  return {
    input,
    key,
    ready,
    /** Comes before each update, with the patch that a window knows this device by. */
    stream(_song, patch) {
      if (live && !closed) stations.set(patch, station)
    },
    keyed(other) {
      if (closed || other === outside) return
      outside = other
      send({ outside })
    },
    update(patch) {
      if (closed || (current && dials.every(d => current![d.key] === patch[d.key]))) return
      current = { ...patch }
      send({ patch: current })
    },
    pulse() {},
    close() {
      if (closed) return
      closed = true
      disconnect()
      input.disconnect()
      key.disconnect()
      ear?.node.disconnect()
      pending.length = 0
      send = () => {}
    },
  }
}

export const device: Module = {
  id: 'pumphouse',
  kind: 'effect',
  title: 'Pumphouse',
  help: 'A fast compressor that ducks a strip under another channel, or under itself.',
  accent: '#ff8a3d',
  sidechain: true,
  bufferFrames: 512,
  initialMix: 100,
  latency: patch => fast(patch) + tapsPerSide,
  // Auto finds both by itself. The picture shows what it found.
  active: (key, patch) => !(patch.auto! >= 0.5 && (key === 'threshold' || key === 'release')),
  dials,
  presets,
  create,
}
