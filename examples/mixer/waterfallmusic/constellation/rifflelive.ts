import { audioModule } from '@waterfallsim/sdk/audio/module'
import { atRate, type HeldSound, soundShelf } from '@waterfallsim/studio/scene/held-sound'
import type { Module, Patch } from '@waterfallmusic/sdk/constellation/types'
import { processorStopped, type StreamPlayer } from '@waterfallmusic/sdk/constellation/voices'
import {
  captureKernel,
  type Command,
  type Page,
  type Trace,
} from '@waterfallmusic/sdk/constellation/riffle-kernel'
import { dials, livePlan, presets, roll, samePlayback } from '@waterfallmusic/sdk/constellation/riffle-map'

// A window draws one device and knows it by its patch, as every copy has a patch of its own.
const traces = new WeakMap<Patch, { value?: Trace }>()
export const readTrace = (patch: Patch) => traces.get(patch)?.value
export const workletSource = () => `
const capture=${captureKernel.toString()}
const dice=${roll.toString()}
registerProcessor('wf-riffle',class extends AudioWorkletProcessor{
 constructor(options){
  super()
  this.open=true
  this.engine=capture(sampleRate,dice,options?.processorOptions?.offline?undefined:value=>this.port.postMessage(value))
  for(const command of options?.processorOptions?.initial??[])this.engine.command(command)
  this.port.onmessage=({data})=>{if(data)this.engine.command(data);else this.open=false}
 }
 process(inputs,outputs){
  if(!this.open)return false
  this.engine.process(inputs[0][0],inputs[0][1],outputs[0][0],outputs[0][1],currentTime)
  const held=this.engine.held()
  if(held)this.port.postMessage({held},held.parts.map(part=>part.buffer))
  return true
 }
})
`
const install = audioModule(workletSource)
/** What was recorded from one strip is not for another one. A page that closes before the disk
 * has the song writes this as JSON, which keeps a list of numbers but not a typed array. */
type Held = HeldSound & { offsets: readonly number[]; strip?: string | undefined }

function create(
  ctx: BaseAudioContext,
  output: AudioNode,
  strip?: string,
  address = 'rifflelive',
): StreamPlayer {
  const input = ctx.createGain()
  input.channelCount = 2
  input.channelCountMode = 'explicit'
  let node: AudioWorkletNode | undefined,
    script: ScriptProcessorNode | undefined,
    closed = false
  const offline = 'startRendering' in ctx
  const meter: { value?: Trace } = {}
  const report = (trace: Trace) => {
    meter.value = trace
  }
  const shelf = soundShelf<Held>(ctx, address, strip)
  let holding = false
  function keep({ parts, offsets }: Page) {
    // In a live desk nothing may come in here while another strip is played. Hold or Freeze
    // would pin that silence, also for the song. 1e-5 is the level at which the kernel
    // throws a silent page away when a song begins.
    if (holding && parts.every(side => side.every(v => Math.abs(v) <= 1e-5))) return
    shelf.keep({ parts, offsets: [...offsets], strip })
  }
  const queue: Command[] = []
  let send = (m: Command) => {
    queue.push(m)
  }
  function fallback() {
    const kernel = captureKernel(ctx.sampleRate, roll, offline ? undefined : report)
    send = kernel.command
    for (const m of queue.splice(0)) send(m)
    script = ctx.createScriptProcessor(512, 2, 2)
    script.onaudioprocess = e => {
      const a = e.inputBuffer,
        b = e.outputBuffer
      kernel.process(
        a.getChannelData(0),
        a.getChannelData(1),
        b.getChannelData(0),
        b.getChannelData(1),
        e.playbackTime - a.length / ctx.sampleRate,
      )
      const page = kernel.held()
      if (page) keep(page)
    }
    input.connect(script)
    script.connect(output)
  }
  let ready: Promise<void> | undefined
  if (!ctx.audioWorklet) fallback()
  else
    ready = install(ctx)
      .then(() => {
        if (closed) return
        const processor = new AudioWorkletNode(ctx, 'wf-riffle', {
          outputChannelCount: [2],
          // A port message may arrive after render quantum zero. The first
          // plan and all cues already scheduled belong to construction.
          processorOptions: { offline, initial: queue.splice(0) },
        })
        processor.onprocessorerror = () => processorStopped(ctx, device.title, output)
        node = processor
        processor.port.onmessage = ({ data }: MessageEvent<Trace | { held: Page }>) => {
          if ('held' in data) keep(data.held)
          else report(data)
        }
        send = m => processor.port.postMessage(m)
        input.connect(processor)
        processor.connect(output)
      })
      .catch(error => {
        // The rack preserves the selected dry level on failure. Do
        // not keep accumulating scheduler messages for a node that never ran.
        queue.length = 0
        send = () => {}
        throw error
      })
  let tempo = 0,
    previous: Patch | undefined
  return {
    input,
    ready,
    stream(_song, device) {
      if (!offline) traces.set(device, meter)
    },
    update(p, _root, bpm) {
      // Undo can bring back another page without moving a dial.
      const restored = shelf.restored()
      if (tempo === bpm && previous && !restored && samePlayback(previous, p)) return
      const first = !previous
      tempo = bpm
      previous = p
      const plan = livePlan(p)
      let held: Page | undefined
      if (!plan.lock && plan.hold < 0) shelf.drop()
      else if (first || restored) {
        // The last output closed with its processor. Its page plays on.
        const sound = shelf.read()
        const scale = ctx.sampleRate / (sound?.rate ?? 1)
        if (sound && sound.strip === strip)
          held = {
            parts: atRate(sound, ctx.sampleRate),
            offsets: Float64Array.from(sound.offsets, n => n * scale),
          }
      }
      send({ plan, tempo: bpm, held })
    },
    foldTail() {
      send({ foldTail: true })
    },
    holdOnly() {
      holding = true
    },
    transportStopped() {
      send({ reset: true })
      delete meter.value
    },
    hear(from) {
      send({ hear: Math.round(from * ctx.sampleRate) })
    },
    inputResumed() {
      send({ reset: true, keepHeld: true })
    },
    pulse(_p, frame) {
      const { time, late = 0, step, seconds, swing = 0, barSteps = 16 } = frame
      const offset = (step % barSteps) % 2 ? swing : 0
      send({ at: Math.round((time - late) * ctx.sampleRate), step, seconds, offset })
    },
    cancelPulses(from) {
      if (!closed) send({ cancelFrom: Math.round(from * ctx.sampleRate) })
    },
    close() {
      closed = true
      delete meter.value
      input.disconnect()
      if (node) {
        node.port.onmessage = null
        node.port.postMessage(null)
        node.port.close()
        node.disconnect()
      }
      if (script) {
        script.onaudioprocess = null
        script.disconnect()
      }
      queue.length = 0
    },
  }
}
export const device: Module = {
  id: 'rifflelive',
  title: 'Riffle',
  viewKeys: ['lane', 'rules', 'scope', 'palette', 'copyFrom'],
  kind: 'effect',
  accent: '#56e6db',
  help: 'Records this strip continuously. The first pass plays through. Draw a new order, reverse a slice or freeze the sound while the other lanes run.',
  dials,
  presets,
  create,
  bufferFrames: 512,
  initialMix: 100,
  // What came at the start of a page of up to 30 s can be the last slice of the next one.
  longestEcho: (p, tempo) => 2 * Math.min(30, (60 * livePlan(p).beats) / tempo),
}
