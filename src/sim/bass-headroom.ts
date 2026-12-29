import { audioDefaults } from '@waterfallsim/studio/scene/audio-design'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import { guardKnee } from '@waterfallsim/studio/scene/limiter'
import type { VoiceNodes } from '@waterfallsim/studio/scene/voice'

/** Keep the bass inside the linear part of the final guard. */
export const room = guardKnee

/** How far the bass comes down, sample by sample, to fit in the room that the
 * rest of its scene leaves. It is heard `ahead` frames later than it is read
 * here, so the gain is there before the peak is. `floor` is the least gain.
 *
 * Self-contained: this function is serialized into the audio thread. */
export function headroomKernel(rate: number, ahead: number, room: number) {
  // Longer than half a cycle of the lowest note, so the gain never follows the wave.
  const hold = ahead + Math.round(0.025 * rate)
  const release = -Math.expm1(-1 / (0.25 * rate))
  const fall = Math.exp(-1 / (0.05 * rate))
  const recent = new Float64Array(ahead).fill(1)
  let level = 0, target = 1, held = 0, at = 0, sum = ahead
  return (bass: Float32Array[], rest: Float32Array[], floor: number, out: Float32Array) => {
    const [bassL, bassR = bassL] = bass, [restL, restR = restL] = rest
    for (let i = 0; i < out.length; i++) {
      level = Math.max(level * fall, Math.abs(restL?.[i] ?? 0), Math.abs(restR?.[i] ?? 0))
      const peak = Math.max(Math.abs(bassL?.[i] ?? 0), Math.abs(bassR?.[i] ?? 0))
      // The worst case is level + peak × gain ≤ room, even if the two peaks
      // currently have opposite signs. With room .9, level .5 and peak .8, the
      // target is .5. A floor of .8 wins over that target and leaves more for the
      // output guard.
      const fits = peak + level > room ? Math.max(floor, (room - level) / peak) : 1
      if (fits <= target) {
        target = fits
        held = hold
      } else if (held > 0) held--
      else target = target > 1 - 1e-6 ? 1 : target + (1 - target) * release
      // The mean of the last few milliseconds turns each step into a ramp.
      // A target change from 1 to .5 replaces one entry per frame. With ahead=240,
      // the gain reaches .75 after 120 frames and .5 after 240.
      sum += target - recent[at]!
      recent[at] = target
      at = at + 1 === ahead ? 0 : at + 1
      // This sample drives an AudioParam. Web Audio adds it to output.gain's base value
      // of 1, so a zero correction (or a detached worklet) passes the bass unchanged.
      out[i] = sum / ahead - 1
    }
  }
}

declare const sampleRate: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
type Options = { processorOptions: { ahead: number; room: number } }
type Processor = new (options: Options) => AudioWorkletProcessor
declare function registerProcessor(name: string, processor: Processor): void

function register(kernel: typeof headroomKernel, name: string) {
  class Headroom extends AudioWorkletProcessor {
    static get parameterDescriptors() {
      return [{ name: 'floor', defaultValue: 1, minValue: 0, maxValue: 1, automationRate: 'k-rate' }]
    }
    private readonly run: ReturnType<typeof kernel>
    private active = true
    constructor({ processorOptions: { ahead, room } }: Options) {
      super()
      this.run = kernel(sampleRate, ahead, room)
      this.port.onmessage = () => { this.active = false }
    }
    process([bass, rest]: [Float32Array[], Float32Array[]], [[out]]: [[Float32Array]], { floor }: { floor: Float32Array }) {
      if (this.active) this.run(bass, rest, floor[0] ?? 1, out)
      return this.active
    }
  }
  registerProcessor(name, Headroom)
}
const processor = 'bass-headroom'
const install = audioModule(() => `(${register.toString()})(${headroomKernel.toString()}, '${processor}')`)

/** Only a peak that needs room can reduce the bass. Allow the maximum
 * reduction to rise evenly in dB from zero at the default Master level
 * to about 12 dB at full volume. Always keep at least a quarter of the bass. */
function floorAt(level: number) {
  const start = audioDefaults.audioLevel
  const travel = Math.max(0, Math.min(1, (level - start) / (100 - start)))
  return 0.25 ** travel
}

/** Lets the bass through 5 ms late, and holds it back where a raised Master
 * would drive it into the output guard. Only the bass changes. The delay is
 * there from the start, so it never comes or goes under a note. */
export function bassHeadroom({ ctx, gain, initialize, set }: VoiceNodes, bass: AudioNode, rest: AudioNode, destination: AudioNode) {
  const ahead = Math.round(0.005 * ctx.sampleRate)
  const delay = ctx.createDelay(0.01), output = gain(1)
  delay.delayTime.value = ahead / ctx.sampleRate
  bass.connect(delay).connect(output).connect(destination)
  let node: AudioWorkletNode | undefined
  let ready: Promise<void> | undefined
  let floor = 1, closed = false
  function detach() {
    if (!node) return
    bass.disconnect(node)
    rest.disconnect(node)
    node.disconnect()
    node.port.postMessage('close')
    node.port.close()
    node = undefined
  }
  async function start() {
    try {
      await install(ctx)
      if (closed || ctx.state === 'closed') return
      node = new AudioWorkletNode(ctx, processor, {
        numberOfInputs: 2, outputChannelCount: [1], processorOptions: { ahead, room },
      })
      node.onprocessorerror = detach
      const param = node.parameters.get('floor')
      if (param) initialize(param, floor)
      bass.connect(node, 0, 0)
      rest.connect(node, 0, 1)
      node.connect(output.gain)
    } catch {
      // Without audio worklets the guard clips the loudest notes.
      detach()
    }
  }
  return {
    get ready() { return ready },
    update(playing: boolean, level: number) {
      floor = floorAt(level)
      const param = node?.parameters.get('floor')
      if (param) set(param, floor)
      if (playing) ready ??= start()
    },
    close() {
      closed = true
      detach()
      delay.disconnect()
      output.disconnect()
    },
  }
}
