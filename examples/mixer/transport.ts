// The desk owns the clips, transport and device. The SDK owns each EQ.
import {
  createEqualizer,
  eqDelay,
  eqPlan,
  outputEQDefaults,
  type OutputEQSettings,
} from '@waterfallsim/sdk/audio/eq'
import { finishMovingRender, readyToMove } from '@waterfallsim/sdk/audio/eq/moving-path'
import { atAudioTime } from '@waterfallsim/sdk/audio/nodes'
import { RenderPage } from '@waterfallsim/sdk/audio/render'
import { wave } from '@waterfallmusic/sdk/wave'

export { wave }

interface Strip {
  load: number
  settings: OutputEQSettings
  volume: number
  pan: number
  printed?: boolean
  buffer?: AudioBuffer
}

const internalOnly = 'This deck accepts internal recordings only.'
const newStrip = (): Strip => ({ load: 0, settings: outputEQDefaults, volume: 0.5, pan: 0 })
/** Independent playback, EQ and buffers for one project. Without `allowFileImport`
 * the deck only holds what its own project has printed. A host with its own audio
 * settings supplies `open` and `resume`, so clips play through the same output.
 * `active` turns false once this playback has been replaced. */
export function createClipDeck({
  allowFileImport = true,
  open = () => new AudioContext({ sampleRate: 48000 }),
  resume = (ctx: AudioContext, _active: () => boolean) => ctx.resume(),
} = {}) {
  const strips: readonly [Strip, Strip] = [newStrip(), newStrip()]
  const events = new EventTarget()
  let device: AudioContext | undefined
  function playbackContext() {
    return device
  }
  let cancelEnd: (() => void) | undefined
  let startTime = 0
  let revision = 0
  let started = false
  const voices = new Map<Strip, ReturnType<typeof connect>>()

  function connect(ctx: BaseAudioContext, strip: Strip, buffer: AudioBuffer) {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const eq = createEqualizer(ctx, 'audio')
    const fader = ctx.createGain()
    const pan = ctx.createStereoPanner()
    pan.channelCountMode = 'explicit'
    pan.pan.value = strip.pan
    eq.update(strip.settings)
    fader.gain.value = strip.volume
    source.connect(eq.input)
    eq.output.connect(pan).connect(fader).connect(ctx.destination)
    return {
      source,
      get seconds() {
        return eq.seconds
      },
      get ready() {
        return eq.ready
      },
      update() {
        const before = eq.seconds
        eq.update(strip.settings)
        pan.pan.setTargetAtTime(strip.pan, ctx.currentTime, 0.008)
        fader.gain.setTargetAtTime(strip.volume, ctx.currentTime, 0.008)
        return before !== eq.seconds
      },
      release() {
        source.disconnect()
        eq.disconnect()
        pan.disconnect()
        fader.disconnect()
      },
    }
  }

  function setStrip(track: 0 | 1, settings: OutputEQSettings, level: number, pan: number, muted: boolean) {
    const strip = strips[track]
    const volume = muted ? 0 : level
    if (strip.volume === volume && strip.pan === pan && strip.settings === settings) return
    strip.settings = settings
    strip.volume = volume
    strip.pan = pan
    return voices.get(strip)?.update()
  }

  // The preview is the peak across channels in each time bin, before processing.
  // Build it once per decode, outside the render and playback loops.
  function waveform(buffer: AudioBuffer) {
    const bins = 320
    const samples = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i))
    let path = ''
    for (let i = 0; i < bins; i++) {
      const left = Math.floor((i * buffer.length) / bins)
      const right = Math.ceil(((i + 1) * buffer.length) / bins)
      let peak = 0
      for (const channel of samples) {
        for (let j = left; j < right; j++) peak = Math.max(peak, Math.abs(channel[j]!))
      }
      const height = Math.max(1, Math.min(48, Math.round(peak * 48)))
      path += `M${i + 0.5} ${50 - height}v${height * 2}`
    }
    return path
  }

  async function loadClip(track: 0 | 1, file: File) {
    if (!allowFileImport) throw Error(internalOnly)
    const strip = strips[track]
    const request = ++strip.load
    // Decoding a file never opens the output device.
    const decoder = new OfflineAudioContext(2, 1, 48000)
    const buffer = await decoder.decodeAudioData(await file.arrayBuffer())
    if (request !== strip.load) throw Error('Clip selection changed')
    return loadBuffer(track, buffer)
  }

  function clipBuffer(track: 0 | 1) {
    // A take that the project printed is there to listen to. It is no clip of the user.
    return strips[track].printed ? undefined : strips[track].buffer
  }

  /** The clips and prints with their channel settings, as they are now. */
  function takes(): readonly [Strip, Strip] {
    return [{ ...strips[0] }, { ...strips[1] }]
  }

  function loadBuffer(track: 0 | 1, buffer: AudioBuffer, printed = false) {
    if (!allowFileImport && !printed) throw Error(internalOnly)
    const strip = strips[track]
    strip.load++
    const path = waveform(buffer)
    stop()
    strip.buffer = buffer
    strip.printed = printed
    events.dispatchEvent(new Event('clips-change'))
    return { duration: buffer.duration, path }
  }

  function clearClip(track: 0 | 1) {
    const strip = strips[track]
    strip.load++
    delete strip.buffer
    events.dispatchEvent(new Event('clips-change'))
  }

  function elapsed() {
    return started && device ? Math.max(0, device.currentTime - startTime) : 0
  }

  function stop() {
    revision++
    cancelEnd?.()
    cancelEnd = undefined
    for (const voice of voices.values()) {
      // A source that still waits for its EQ has nothing to stop.
      if (started) voice.source.stop()
      voice.release()
    }
    started = false
    voices.clear()
    if (device) {
      void device.close()
      device = undefined
    }
  }

  async function play(offset: number, ended: () => void) {
    stop()
    if (!strips.some(strip => strip.buffer && strip.buffer.duration > offset))
      throw Error('No audio after the cursor')
    events.dispatchEvent(new Event('preview'))
    const request = revision
    const ctx = open()
    device = ctx
    try {
      await resume(ctx, () => revision === request)
      if (revision !== request) return
      const heard = () =>
        strips.flatMap(strip =>
          strip.buffer && strip.buffer.duration > offset ? [{ strip, buffer: strip.buffer }] : [],
        )
      const plans = () =>
        revision === request ? heard().map(({ strip }) => eqPlan('audio', strip.settings)) : []
      await readyToMove(ctx, plans)
      if (revision !== request) return
      for (const { strip, buffer } of heard()) voices.set(strip, connect(ctx, strip, buffer))
      // The cursor follows the audible signal. Start slower processors first
      // and keep them connected until the last sample reaches the output.
      // A dial can begin loading another processor while the first one
      // connects, even if its latency is unchanged. Check the current
      // plans for failures and wait for the corresponding graph update.
      const connected = [...voices.values()]
      for (;;) {
        const pending = connected.map(track => track.ready)
        await Promise.all(pending)
        if (revision !== request) return
        await readyToMove(ctx, plans)
        if (revision !== request) return
        if (connected.every((track, i) => track.ready === pending[i])) break
      }
      // A clip can be cleared while its processors load.
      for (const [strip, track] of voices) {
        if (strip.buffer === track.source.buffer) continue
        track.release()
        voices.delete(strip)
      }
      const tracks = [...voices.values()]
      if (!tracks.length) {
        stop()
        ended()
        return
      }
      startTime = ctx.currentTime + 0.05 + Math.max(...tracks.map(track => track.seconds))
      for (const track of tracks) track.source.start(startTime - track.seconds, offset)
      started = true
      const duration = Math.max(...tracks.map(track => track.source.buffer!.duration))
      cancelEnd = atAudioTime(ctx, startTime + duration - offset, () => {
        if (request !== revision) return
        cancelEnd = undefined
        stop()
        ended()
      })
    } catch (error) {
      if (request !== revision) return
      stop()
      throw error
    }
  }

  // Use exactly the same connections as playback. Capture strip values at the
  // start, so an edit while encoding cannot change half the exported file.
  async function mixdown() {
    const frames = Math.max(...strips.map(strip => strip.buffer?.length ?? 0))
    if (!frames) throw Error('Load an audio file first')
    // OfflineAudioContext needs its final length before the first node exists.
    const heard = strips.flatMap(strip =>
      strip.buffer ? [{ strip: { ...strip }, buffer: strip.buffer }] : [],
    )
    const plans = heard.map(({ strip }) => eqPlan('audio', strip.settings))
    const lead = Math.max(...plans.map(plan => (plan.wet ? eqDelay(plan, 48000) : 0)))
    const page = new RenderPage()
    const tracks: ReturnType<typeof connect>[] = []
    try {
      const ctx = await page.open(2, frames + lead, 48000)
      for (const { strip, buffer } of heard) tracks.push(connect(ctx, strip, buffer))
      await Promise.all(tracks.map(track => track.ready))
      // Without its movement the file would not be what plays.
      await readyToMove(ctx, () => plans)
      for (const track of tracks) track.source.start(lead / ctx.sampleRate - track.seconds)
      const audio = await page.during(ctx.startRendering())
      await finishMovingRender(ctx)
      return wave(audio, lead)
    } finally {
      try {
        for (const track of tracks) track.release()
      } finally {
        page.close()
      }
    }
  }

  return {
    events,
    allowFileImport,
    playbackContext,
    setStrip,
    loadClip,
    loadBuffer,
    clipBuffer,
    takes,
    clearClip,
    elapsed,
    stop,
    play,
    mixdown,
  }
}

export type ClipDeck = ReturnType<typeof createClipDeck>
