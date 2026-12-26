/**
 * What all decks of one audio context share and never change: noise, recordings,
 * rooms and the builders of the voices. A recording loads when it is first asked for.
 */
import { glassTape } from '../instruments/night-glass/night-glass'
import { sceneFailure } from './audio-module'
import { noiseBuffer } from './audio-nodes'
import { fieldLibrary } from '../instruments/field/field-library'
import type { FieldClip } from '../instruments/field/field-monitor'
import { voiceBuilders } from './voice-rack'

// A short overlap removes the field recording's loop seam. Playback starts
// just after the head that was folded into the tail, including on wraparound.
export function joinLoop(buffer: AudioBuffer) {
  const n = Math.min(Math.floor(buffer.sampleRate * 0.35), Math.floor(buffer.length / 4))
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const samples = buffer.getChannelData(c)
    for (let i = 0; i < n; i++) {
      const theta = (i * Math.PI) / (2 * n)
      const j = samples.length - n + i
      samples[j] = samples[j]! * Math.cos(theta) + samples[i]! * Math.sin(theta)
    }
  }
  return n / buffer.sampleRate
}

let embedded: Record<string, string> | undefined
async function readSound(ctx: BaseAudioContext, file: string, signal: AbortSignal) {
  // In the single-file edition this map contains several MB of encoded audio.
  if (!embedded) {
    const data = document.getElementById('cascade-audio')?.textContent
    if (data) embedded = JSON.parse(data)
  }
  const url = embedded ? embedded[file] : file
  if (!url) throw Error('Missing audio file')
  const response = await fetch(url, { signal })
  if (!response.ok) throw Error(file)
  return ctx.decodeAudioData(await response.arrayBuffer())
}

function reverseSample(ctx: BaseAudioContext, sample: AudioBuffer) {
  const copy = ctx.createBuffer(sample.numberOfChannels, sample.length, sample.sampleRate)
  for (let c = 0; c < sample.numberOfChannels; c++) {
    const track = copy.getChannelData(c)
    track.set(sample.getChannelData(c))
    track.reverse()
  }
  return copy
}

// All overlapping cues share immutable material. The room cache is keyed
// by space, with size and processing still local to each reverb.
export function soundLibrary(ctx: BaseAudioContext) {
  const pending = new AbortController()
  const read = (file: string) => readSound(ctx, file, pending.signal)
  const gorge = noiseBuffer(ctx, true)
  const noise = noiseBuffer(ctx)
  const start = joinLoop(noise)
  // Filtered noise plays in place of a recording that did not load. The next
  // scene asks for it again.
  const failure = sceneFailure(ctx)
  let water: Promise<FieldClip | undefined> | undefined
  let lost = false
  function recording() {
    if (lost && !failure.lasts) water = undefined
    if (water) return water
    lost = false
    water = read('audio/water.wav')
      .then((buffer) => ({ buffer, start: joinLoop(buffer) }))
      .catch(() => {
        failure.note()
        lost = true
        return undefined
      })
    return water
  }
  const fields = fieldLibrary(ctx, recording, joinLoop)
  const reversed = new WeakMap<AudioBuffer, AudioBuffer>()
  function backwards(source: AudioBuffer) {
    let result = reversed.get(source)
    if (!result) {
      result = reverseSample(ctx, source)
      reversed.set(source, result)
    }
    return result
  }
  const rooms = new Map<number, Promise<AudioBuffer>>()
  return {
    read,
    glass: glassTape(ctx, read),
    gorge,
    noise,
    start,
    get recording() {
      return recording()
    },
    fields,
    rooms,
    backwards,
    voices: voiceBuilders(),
    close() {
      fields.close()
      pending.abort()
    },
  }
}

export type SoundLibrary = ReturnType<typeof soundLibrary>
