import { audioKernelFailure, audioStartLimit } from '@waterfallsim/sdk/audio/kernel'
import { fourierNode, hostFourier, prepareFourier } from '@waterfallsim/sdk/audio/fourier'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import { fourier, roomHead, roomName, roomSlice, roomSource, separate } from '@waterfallsim/studio/audio/reverb-processor'

const install = audioModule(roomSource)
// Below about 2.4 s the browser's convolver is no slower.
const shortest = 28 * roomSlice

/** Load the module before the first sound. A browser starts its sound thread
 * again for the first module, which cut a hole of up to 0.19 s in the music. */
export function prepareRooms(ctx: BaseAudioContext) {
  // Speculative only. audioModule retains a failure for the actual selection.
  if (ctx.audioWorklet) void install(ctx).catch(() => {})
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

/** Short and true-stereo responses use the browser's native convolver.
 * Long mono/stereo responses require the selected WebAssembly processor.
 * Only deliberate native routing or a cancelled request may return no parts. */
export async function splitRoom(ctx: BaseAudioContext, room: AudioBuffer, normalize: boolean, wanted?: () => boolean) {
  if (room.numberOfChannels > 2 || room.length < shortest || (wanted && !wanted())) return
  if (!ctx.audioWorklet) throw Error('A long reverb requires AudioWorklet')
  await Promise.all([install(ctx), prepareFourier()])
  const roomFFT = hostFourier(2 * roomSlice)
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

/** The native head and the worklet tail form one response. If either fails,
 * release both. No part of a transferred buffer is safe to replay. */
export function roomTail(ctx: BaseAudioContext, { slices, spectra }: Parts, stopped: (cause: unknown) => void) {
  const node = fourierNode(ctx, roomName, {
    numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
    channelCount: 2, channelCountMode: 'explicit', processorOptions: { slices },
  })
  let finish!: () => void
  const loaded = new Promise<void>(resolve => { finish = resolve })
  let timer: ReturnType<typeof setTimeout> | undefined
  // Pause the live acknowledgement deadline while the browser has
  // suspended the whole graph. Offline exports instead await this reply
  // during their own scheduled suspensions, so keep their deadline active.
  const offline = 'startRendering' in ctx
  function watch() {
    clearTimeout(timer)
    // As long as a program may take to compile. A busy page answers late.
    if (offline || ctx.state === 'running')
      timer = setTimeout(() => stopped(Error('Room processor did not acknowledge spectra')), audioStartLimit)
  }
  function settle() {
    if (!offline) ctx.removeEventListener?.('statechange', watch)
    clearTimeout(timer)
    finish()
  }
  function close() {
    settle()
    node.onprocessorerror = null
    node.port.onmessage = node.port.onmessageerror = null
    node.disconnect()
    try {
      node.port.postMessage('close')
    } catch (cause) {
      audioKernelFailure('Reverb', 'tail release failed', cause)
    } finally {
      node.port.close()
    }
  }
  try {
    // Keep cached spectra intact. Only transfer this node's own copy.
    const own = spectra.slice()
    node.onprocessorerror = stopped
    node.port.onmessage = ({ data }) => {
      if (data === 'loaded') settle()
      else stopped(Error('Room processor refused spectra', { cause: data }))
    }
    node.port.onmessageerror = stopped
    if (!offline) ctx.addEventListener?.('statechange', watch)
    watch()
    node.port.postMessage(own, [own.buffer])
  } catch (cause) {
    close()
    throw cause
  }
  return { node, loaded, close }
}
