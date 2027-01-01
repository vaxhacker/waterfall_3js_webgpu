import { fourierNode, prepareFourier, workletFourier } from '@waterfallsim/sdk/audio/fourier'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import { fourier, roomHead, roomName, roomSlice, roomSource, separate } from '@waterfallsim/studio/audio/reverb-processor'

const install = audioModule(roomSource)
// Below about 2.4 s the browser's convolver is no slower.
const shortest = 28 * roomSlice
let roomFFT: ReturnType<typeof fourier> | undefined

/** Load the module before the first sound. A browser starts its sound thread
 * again for the first module, which cut a hole of up to 0.19 s in the music. */
export function prepareRooms(ctx: BaseAudioContext) {
  if (ctx.audioWorklet) install(ctx).catch(() => {}) // Rooms do without it.
}

/** The gain a ConvolverNode gives a room when it normalizes one: -58 dB over
 * its loudness, as Chrome has it. The two parts need the gain of the whole. */
export function roomGain(room: AudioBuffer) {
  let energy = 0
  for (let c = 0; c < room.numberOfChannels; c++) {
    for (const value of room.getChannelData(c)) energy += value * value
  }
  const power = Math.sqrt(energy / (room.numberOfChannels * room.length))
  return (10 ** (-58 / 20) / Math.max(0.000125, power || 0)) * (44100 / room.sampleRate)
}

type Parts = { head: AudioBuffer; slices: number; spectra: Float32Array<ArrayBuffer> }
const kept = new WeakMap<AudioBuffer, Promise<Parts | undefined>>()

/** Split a room for the browser's convolver and the cheaper one in
 * audio/reverb-processor.ts. Short rooms, and browsers without audio modules, get
 * undefined and leave the whole room to the browser. Without `wanted` the
 * result is kept as long as the room, so the next scene there starts in it. */
export async function splitRoom(ctx: BaseAudioContext, room: AudioBuffer, normalize: boolean, wanted?: () => boolean) {
  if (room.numberOfChannels > 2 || room.length < shortest || !ctx.audioWorklet) return
  try {
    const [, module] = await Promise.all([install(ctx), prepareFourier()])
    roomFFT ??= workletFourier(fourier)(module)(2 * roomSlice)
  } catch {
    return
  }
  if (wanted) return split(ctx, room, normalize, roomFFT, wanted)
  const parts = kept.get(room) ?? split(ctx, room, normalize, roomFFT)
  kept.set(room, parts)
  return parts
}

async function split(
  ctx: BaseAudioContext, room: AudioBuffer, normalize: boolean, transform: ReturnType<typeof fourier>, wanted?: () => boolean,
): Promise<Parts | undefined> {
  let until = performance.now() + 4
  async function breathe() {
    if (performance.now() < until) return
    await new Promise<void>((resolve) => setTimeout(resolve, 0))
    until = performance.now() + 4
  }
  const gain = normalize ? roomGain(room) : 1
  const left = room.getChannelData(0), right = room.getChannelData(room.numberOfChannels - 1)
  const head = ctx.createBuffer(2, roomHead, room.sampleRate)
  ;[left, right].forEach((ear, c) => {
    const start = head.getChannelData(c)
    for (let i = 0; i < roomHead; i++) start[i] = gain * ear[i]!
  })
  const slices = Math.ceil((room.length - roomHead) / roomSlice), width = 4 * (roomSlice + 1)
  const spectra = new Float32Array(slices * width)
  const re = new Float64Array(2 * roomSlice), im = new Float64Array(2 * roomSlice)
  for (let i = 0; i < slices; i++) {
    await breathe()
    if (wanted && !wanted()) return
    const from = roomHead + i * roomSlice
    re.fill(0)
    im.fill(0)
    re.set(left.subarray(from, from + roomSlice))
    im.set(right.subarray(from, from + roomSlice))
    transform(re, im)
    // Both transforms in roomKernel are unnormalized. Storing gain/N here, with N
    // = 8192, puts a unit tail tap at the same level as a unit head tap. A second
    // division on playback would leave a 20 log10(N) ≈ 78 dB step at the join.
    separate(re, im, spectra, i * width, gain / (2 * roomSlice))
  }
  return { head, slices, spectra }
}

/** Plays everything after the head. If setup fails, the caller can still
 * play the original buffer through a single native convolver. */
export function roomTail(ctx: BaseAudioContext, { slices, spectra }: Parts) {
  let settle!: () => void
  const loaded = new Promise<void>((resolve) => { settle = resolve })
  let pending: AudioWorkletNode | undefined
  try {
    pending = fourierNode(ctx, roomName, {
      numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
      channelCount: 2, channelCountMode: 'explicit', processorOptions: { slices },
    })
    pending.port.onmessage = settle
    // Keep the cached spectra intact. Only transfer this node's own copy.
    const own = spectra.slice()
    pending.port.postMessage(own, [own.buffer])
  } catch {
    pending?.port.close()
    return
  }
  const node = pending
  return {
    node, loaded, settle,
    close() {
      settle()
      node.disconnect()
      node.onprocessorerror = null
      node.port.postMessage('close')
      node.port.close()
    },
  }
}
