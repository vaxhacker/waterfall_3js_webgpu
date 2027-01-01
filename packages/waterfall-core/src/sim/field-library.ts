import { fieldRecordings, type FieldRegion } from '@waterfallsim/studio/scene/field-design'
import type { FieldClip } from '@waterfallsim/studio/scene/field-monitor'

/** All cuts are percentages of the usable recording, after folding its
 * leading overlap into the tail. The control loop runs at an exact power
 * of two subdivision of the PCM rate so its period matches to the sample. */
export function fieldWindow(clip: FieldClip, region: FieldRegion) {
  const { sampleRate: rate, length } = clip.buffer
  const head = Math.round(clip.start * rate)
  const from = head + Math.round((length - head) * region.start / 100)
  const end = head + Math.round((length - head) * region.end / 100)
  const shaped = !!(region.start || region.end !== 100 || region.attack || region.release)
  const divisor = !shaped ? 1 : rate >= 64000 ? 8 : rate >= 32000 ? 4 : rate >= 16000 ? 2 : 1
  // With 84003 usable frames at 48 kHz and a shaped cut, rounding down leaves
  // 84000 audio frames and 21000 control frames at 12 kHz. Both repeat every 1.75
  // s. Leaving three unmatched samples would shift the envelope by one millisecond
  // in sixteen loops.
  const frames = Math.floor((end - from) / divisor) * divisor
  return { offset: from / rate, duration: frames / rate, frames: frames / divisor, rate: rate / divisor, shaped }
}

/** Arbitrary cuts need a few milliseconds of protection even with both
 * handles at zero. The uncut recording already has an equal-power seam. */
export function fieldEnvelope(samples: Float32Array, rate: number, region: FieldRegion) {
  const ramp = (percent: number, reverse: boolean) => {
    const n = Math.min(samples.length >> 1, Math.round(Math.max(.006 * rate, samples.length * percent / 100)))
    for (let i = 0; i < n; i++) {
      const x = i / n
      // The derivative of 3x² − 2x³ is 6x(1−x). Both ends have zero slope where
      // the gain meets silence or the flat part. At 12 kHz a 6 ms ramp spans 72
      // steps and sample 36 has gain .5.
      samples[reverse ? samples.length - 1 - i : i] = x * x * (3 - 2 * x)
    }
  }
  samples.fill(1)
  ramp(region.attack, false)
  ramp(region.release, true)
}

function play(ctx: BaseAudioContext, clip: FieldClip, region: FieldRegion, previous?: Playback) {
  const { offset, duration, frames, rate, shaped } = fieldWindow(clip, region)
  const now = ctx.currentTime
  // Keep the current sample across a trim or envelope edit when it is
  // inside the new span. Moving past it cues the new left boundary.
  const position = previous?.clip === clip
    ? previous.offset + (now - previous.started) % previous.duration - offset : 0
  const phase = position >= 0 && position < duration ? position : 0
  const source = ctx.createBufferSource()
  source.buffer = clip.buffer
  source.loop = true
  source.loopStart = offset
  source.loopEnd = offset + duration
  let control: AudioBufferSourceNode | undefined
  let output: AudioNode = source
  if (shaped) {
    const envelope = ctx.createBuffer(1, frames, rate)
    fieldEnvelope(envelope.getChannelData(0), rate, region)
    control = ctx.createBufferSource()
    control.buffer = envelope
    control.loop = true
    const amp = ctx.createGain()
    amp.gain.value = 0
    control.connect(amp.gain)
    source.connect(amp)
    output = amp
  }
  control?.start(now, phase)
  source.start(now, offset + phase)
  return {
    started: now - phase, duration, offset, output, clip, references: 0,
    stop() {
      source.stop()
      control?.stop()
      control?.disconnect()
      source.disconnect()
      output.disconnect()
    },
  }
}

interface Playback {
  started: number
  duration: number
  offset: number
  clip: FieldClip
}

interface Read {
  reader: AbortController
  ready: Promise<FieldClip | undefined>
  count: number
}

/** One shelf per mixer. No extra fetch or decoder on the original path.
 * Only the current and previous optional takes are retained between cues. */
export function fieldLibrary(
  ctx: BaseAudioContext,
  original: () => Promise<FieldClip | undefined>,
  join: (buffer: AudioBuffer) => number,
) {
  const pending = new Map<number, Read>()
  const resident = new Map<number, FieldClip>()
  const playing = new Map<number, ReturnType<typeof play>>()
  let decoder: BaseAudioContext | undefined

  async function decode(index: number, signal: AbortSignal) {
    const take = fieldRecordings[index]
    if (!take) return
    const { file, format = 'mp3', channels = 2 } = take
    const embedded = document.getElementById(`field-${file}`)?.textContent
    const mime = format === 'ogg' ? 'ogg' : 'mpeg'
    const url = embedded ? `data:audio/${mime};base64,${embedded}` : `audio/field/${file}.${format}`
    const response = await fetch(url, { signal })
    if (!response.ok) return
    const data = await response.arrayBuffer()
    signal.throwIfAborted()
    decoder ??= ctx.sampleRate <= 48000 ? ctx : new OfflineAudioContext(1, 1, 48000)
    const buffer = await decoder.decodeAudioData(data)
    signal.throwIfAborted()
    if (buffer.duration < 1 || buffer.numberOfChannels !== channels) return
    const clip = { buffer, start: join(buffer), take: index }
    resident.set(index, clip)
    const oldest = resident.keys().next().value
    if (resident.size > 2 && oldest !== undefined) resident.delete(oldest)
    return clip
  }

  function request(index: number) {
    if (!index) return { ready: original(), release() {} }
    const clip = resident.get(index)
    if (clip) {
      resident.delete(index)
      resident.set(index, clip)
      return { ready: Promise.resolve(clip), release() {} }
    }
    // A long-running scene may outlast the two most recently read takes.
    for (const player of playing.values()) {
      if (player.clip.take === index) return { ready: Promise.resolve(player.clip), release() {} }
    }
    let entry = pending.get(index)
    if (!entry) {
      const reader = new AbortController()
      const ready = decode(index, reader.signal).catch(() => undefined).finally(() => {
        if (pending.get(index)?.reader === reader) pending.delete(index)
      })
      entry = { reader, ready, count: 0 }
      pending.set(index, entry)
    }
    const item = entry
    item.count++
    return {
      ready: item.ready,
      release() {
        if (--item.count === 0 && pending.get(index) === item) {
          pending.delete(index)
          item.reader.abort()
        }
      },
    }
  }

  // The next scene can share a read with a live deck. A second selection
  // releases only our interest, leaving the deck's request alone.
  let ahead: { index: number; release: () => void } | undefined
  function prefetch(index: number) {
    if (ahead?.index === index) return
    ahead?.release()
    ahead = undefined
    if (!index) return
    const { ready, release } = request(index)
    const entry = { index, release }
    ahead = entry
    void ready.then(() => {
      if (ahead === entry) {
        ahead = undefined
        release()
      }
    })
  }

  function listen(key: number, clip: FieldClip, region: FieldRegion, target: GainNode, previous?: Playback) {
    // Matching decks connect to a single running loop, so a handoff
    // preserves water movement and both ears of the original waveform.
    const player = playing.get(key) ?? play(ctx, clip, region, previous)
    player.references++
    playing.set(key, player)
    player.output.connect(target)
    return {
      ...player, key,
      disconnect() {
        player.output.disconnect(target)
        target.disconnect()
        if (--player.references === 0) {
          playing.delete(key)
          player.stop()
        }
      },
    }
  }

  return {
    request, listen, prefetch,
    close() {
      prefetch(0)
      for (const item of pending.values()) item.reader.abort()
      pending.clear()
      resident.clear()
    },
  }
}

export type FieldLibrary = ReturnType<typeof fieldLibrary>
