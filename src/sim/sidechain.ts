import { MusicContrast, MusicWindow } from './music-follow'
import { stereoAnalysers } from './audio-nodes'
import { tabAudio, tabFailure } from './sidechain-capture'
import { compressor, compressorDefaults, inputCompressor } from './input-compressor'
import type { Settings } from './settings'
import { GateEnvelope } from './sidechain-envelope'
import { createEqualizer, inputEQAdvice, inputEQControls, inputEQDefaults } from './equalizer'

import { manualSensitivity } from './music-follow'
export const detectorDefaults = {
  ...manualSensitivity,
  chainDepth: 22,
  chainGain: 6,
  chainGate: -54,
  chainPeak: 0,
  chainTransient: 0,
  chainAdsr: 0,
  chainThreshold: -24,
  chainHysteresis: 6,
  chainAttack: 25,
  chainHold: 0,
  chainDecay: 150,
  chainSustain: 48,
  chainRelease: 310,
  chainLow: 35,
  chainHigh: 9000,
  chainCurve: 1,
}
export const contactDefaults = {
  senseDrops: 1,
  senseStone: 1,
  senseSplash: 0.8,
  senseObjects: 1,
  senseRain: 0,
  senseRadius: 0,
  senseX: 0,
  senseZ: 1.8,
}
export const chainDefaults = {
  ...detectorDefaults,
  ...inputEQDefaults,
  ...contactDefaults,
  ...compressorDefaults,
}
export type ContactKind = 'senseDrops' | 'senseStone' | 'senseSplash' | 'senseObjects' | 'senseRain'
export interface WaterInput {
  impact(s: ChainSettings, kind: ContactKind, strength: number, x: number, z: number): void
  sampleWater(s: ChainSettings, dt: number): void
}
export const impactPresets = {
  'Every skip': {
    ...contactDefaults,
    senseDrops: 0,
    senseObjects: 0,
    senseSplash: 0,
    chainAttack: 3,
    chainHold: 26,
    chainRelease: 320,
    chainDepth: 40,
    chainAdsr: 65,
  },
  'Droplet taps': {
    ...contactDefaults,
    senseStone: 0,
    senseDrops: 1.8,
    senseObjects: 0,
    senseSplash: 0,
    chainAttack: 4,
    chainHold: 10,
    chainRelease: 115,
    chainAdsr: 23,
    chainDepth: 32,
  },
  'Rain on tin': {
    ...contactDefaults,
    senseRain: 1.4,
    senseDrops: 0,
    senseObjects: 0,
    senseStone: 0,
    senseSplash: 0,
    chainAttack: 2,
    chainHold: 15,
    chainRelease: 173,
    chainAdsr: 12,
    chainDepth: 35,
  },
  'All impacts': {
    ...contactDefaults,
    senseRain: 0.45,
    chainAttack: 6,
    chainHold: 12,
    chainRelease: 235,
    chainDepth: 32,
    chainAdsr: 0,
  },
}
type ChainSettings = typeof chainDefaults
export type ChainDesign = typeof detectorDefaults
export const chainKeys = Object.keys(detectorDefaults) as (keyof ChainDesign)[]
export const chainControls = {
  ...inputEQControls,
  ...compressor.controls,
  senseDrops: ['Drop sensitivity', 0, 4, 0.01, '×'],
  senseStone: ['Skip sensitivity', 0, 4, 0.01, '×'],
  senseSplash: ['Splash sensitivity', 0, 4, 0.01, '×'],
  senseObjects: ['Object sensitivity', 0, 4, 0.01, '×'],
  senseRain: ['Rain sensitivity', 0, 4, 0.01, '×'],
  senseRadius: ['Pickup radius', 0, 24, 0.1, 'm'],
  senseX: ['Pickup X', -12, 12, 0.01, 'm'],
  senseZ: ['Pickup Z', -24, 44, 0.01, 'm'],
  chainDepth: ['Sidechain depth', -100, 100, 0.1, '%'],
  chainAdapt: ['Auto sensitivity', 0, 100, 1, '%'],
  chainMemory: ['Loudness memory', 0.25, 8, 0.05, 's'],
  chainWindow: ['Music window', 6, 96, 6, 'ms'],
  chainGain: ['Input trim', -36, 48, 0.1, 'dB'],
  chainGate: ['Noise floor', -90, -6, 1, 'dB'],
  chainPeak: ['Peak blend', 0, 100, 1, '%'],
  chainTransient: ['Transient focus', 0, 100, 1, '%'],
  chainAdsr: ['ADSR mix', 0, 100, 1, '%'],
  chainThreshold: ['Trigger threshold', -84, 0, 1, 'dB'],
  chainHysteresis: ['Gate hysteresis', 0, 36, 1, 'dB'],
  chainAttack: ['Attack time', 1, 1500, 1, 'ms'],
  chainDecay: ['Decay time', 1, 4000, 1, 'ms'],
  chainSustain: ['Sustain level', 0, 100, 1, '%'],
  chainHold: ['Gate hold', 0, 1500, 1, 'ms'],
  chainRelease: ['Release time', 5, 4000, 1, 'ms'],
  chainLow: ['Low cut', 10, 6000, 1, 'Hz'],
  chainHigh: ['High cut', 50, 20000, 1, 'Hz'],
  chainCurve: ['Level curve', 0.2, 3, 0.01, '×'],
} as const
export const chainAdvice: Record<keyof typeof chainDefaults, string> = {
  ...inputEQAdvice,
  ...compressor.advice,
  chainCompress:
    'Level the microphone or local file before analysis. Mix and water impacts bypass compression. The original sound stays private.',
  senseDrops: 'Listen to simulated drops entering the river and pool, including pour and splash droplets.',
  senseStone: 'Catch stone skips and the final plunge. Stronger impacts open the envelope farther.',
  senseSplash: 'Detect the initial impulse from Splash. Drop sensitivity controls the returning spray.',
  senseObjects: 'Follow impacts from dropped objects like balls and doors.',
  senseRain: 'Follow simulated rain, drizzle and hail strikes on the pool.',
  senseRadius:
    'Listen across the whole scene at zero. Raise to isolate a circle with a soft falloff near its edge.',
  senseX: 'Move the pickup left or right in world metres. Use the probe to read a position.',
  senseZ: 'Move the pickup upstream with negative values or toward the foreground with positive values.',
  chainDepth: 'Scale the input envelope. Negative depth turns peaks into dips.',
  chainAdapt: 'Follow changes in the song’s level before trim. The noise floor suppresses the quietest background. Zero restores fixed sensitivity.',
  chainMemory: 'How slowly sensitivity rises after a loud section. Use a few seconds to keep quieter verses gentle.',
  chainWindow: 'With Auto sensitivity, average each band over this much sound. Short windows catch hats, longer windows smooth bass.',
  chainGain: 'Amplify the analysis signal without changing the speaker volume.',
  chainGate: 'Ignore sound below this threshold after input trim and transient focus.',
  chainPeak: 'At zero, follow average energy (RMS). Raise this to catch short peaks like finger snaps.',
  chainTransient: 'Turn down steady sounds. At 100%, only bursts above the recent level get through.',
  chainAdsr:
    'Blend the continuous level follower with a triggered envelope. Zero bypasses ADSR. At 100% only the envelope drives your routes.',
  chainThreshold: 'Start an attack when the input reaches this level and clears the noise floor.',
  chainHysteresis:
    'How far the input must fall below threshold to close the gate. Raise it to avoid repeated triggers.',
  chainAttack: 'Time for ADSR to reach its peak. Also smooths the rise of the continuous follower.',
  chainDecay: 'Time for ADSR to fall from its peak to the sustain level.',
  chainSustain: 'Level held after decay while the gate stays open. Set zero for a single pulse.',
  chainHold: 'Keep the gate open across short gaps. Also hold peaks in the continuous follower.',
  chainRelease:
    'Time for ADSR to fade once the gate closes. Also smooths the fall of the continuous follower.',
  chainLow: 'Remove rumble before measuring energy.',
  chainHigh: 'Reduce treble to follow the bass. If the cuts cross, the band opens between them.',
  chainCurve: 'Lower values bring out quiet sounds. Raise this to isolate the loudest peaks.',
}

function target(s: ChainDesign, input: number) {
  const floor = 10 ** (s.chainGate / 20)
  return Math.max(0, Math.min(1, (input - floor) / (1 - floor))) ** s.chainCurve
}

function smooth(s: ChainDesign, level: number, previous: number, dt: number) {
  const time = level > previous ? s.chainAttack : s.chainRelease
  return previous + (level - previous) * -Math.expm1((-1000 * Math.max(0, dt)) / time)
}

export function follow(s: ChainDesign, rms: number, previous: number, dt: number) {
  return smooth(s, target(s, rms * 10 ** (s.chainGain / 20)), previous, dt)
}

// Runtime state belongs to a single connected source. Older scenes have
// zero peak blend, transient focus, hold and ADSR mix, preserving the RMS response.
export class ChainFollower {
  readonly envelope = new GateEnvelope()
  private readonly music = new MusicContrast()
  private average = 0
  private hold = 0
  private continuous = 0
  level = 0
  input = 0

  sample(s: ChainDesign, rms: number, peak: number, dt: number) {
    if (dt <= 0) return this.level
    const energy = rms + (peak - rms) * (s.chainPeak / 100)
    // Subtract a slow-moving baseline before trim and clipping. Onsets can
    // still stand out against a loud backing track. Reset faster in the gaps.
    const excess = this.music.shape(s, energy, this.average, dt)
    const memory = energy > this.average ? 0.14 : 0.07
    this.average += (energy - this.average) * -Math.expm1(-dt / memory)
    this.input = excess * 10 ** (s.chainGain / 20)
    const triggered = this.envelope.sample(s, this.input, dt)
    const next = target(s, this.input)
    if (next >= this.continuous) this.hold = s.chainHold / 1000
    else {
      // A render frame can straddle the start of the release.
      this.hold = Math.min(this.hold, s.chainHold / 1000)
      const held = Math.min(this.hold, dt)
      this.hold -= held
      dt -= held
    }
    this.continuous = smooth(s, next, this.continuous, dt)
    this.level = this.continuous + (triggered - this.continuous) * (s.chainAdsr / 100)
    return this.level
  }
}

function micFailure(error: unknown) {
  const name = error && typeof error === 'object' && 'name' in error ? error.name : ''
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Microphone access is blocked. Open the site controls beside the address bar and allow or reset Microphone. Reload, then choose Connect mic. If still blocked, check microphone access for your browser in system settings.'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No microphone found. Plug one in or select another input in your device settings, then choose Connect mic.'
    case 'NotReadableError':
    case 'AbortError':
      return 'The microphone could not start. Close other apps using it, check your input device, then choose Connect mic.'
    default:
      return 'Microphone unavailable. Check your browser and system microphone settings, then choose Connect mic.'
  }
}

// Analysis has a separate graph. Never route the microphone or file to
// the speakers, the recording bus or the saved scene.
function analysisGraph(source: AudioNode, settings: ChainSettings, external: boolean) {
  const ctx = source.context
  const high = ctx.createBiquadFilter()
  const low = ctx.createBiquadFilter()
  high.type = 'highpass'
  low.type = 'lowpass'
  high.Q.value = low.Q.value = -3
  const eq = createEqualizer(ctx, 'chain')
  // Duplicate mono before splitting so a single microphone keeps its
  // calibrated level. Stereo channels contribute power independently.
  low.channelCountMode = 'explicit'
  low.channelCount = 2
  const { meters, samples, start, disconnect } = stereoAnalysers(ctx, low, 0.155)
  let history: MusicWindow | undefined
  const insert = external ? inputCompressor(eq.output, high) : undefined
  if (!external) eq.output.connect(high)
  let lowCut = 0
  let highCut = 0
  function update(s: ChainSettings, initial = false) {
    eq.update(s)
    insert?.update(s)
    const lo = Math.min(s.chainLow, s.chainHigh, ctx.sampleRate / 2)
    const hi = Math.min(Math.max(s.chainLow, s.chainHigh), ctx.sampleRate / 2)
    if (initial) {
      high.frequency.value = lo
      low.frequency.value = hi
    } else {
      if (lowCut !== lo) high.frequency.setTargetAtTime(lo, ctx.currentTime, 0.012)
      if (highCut !== hi) low.frequency.setTargetAtTime(hi, ctx.currentTime, 0.012)
    }
    lowCut = lo
    highCut = hi
  }
  update(settings, true)
  high.connect(low)
  source.connect(eq.input)
  // A suspended real-time context returns its last block indefinitely.
  // Offline renders deliberately inspect each completed block at a suspension.
  const live = () => ctx.state === 'running' || 'startRendering' in ctx
  return {
    source,
    sample(s: ChainSettings, follower: ChainFollower, dt: number) {
      if (!live()) {
        history = undefined
        follower.sample(s, 0, 0, dt)
        return
      }
      update(s)
      if (s.chainAdapt > 0) {
        history ??= new MusicWindow(ctx.sampleRate, samples.length)
        history.read(s, meters, samples, ctx.currentTime, dt, follower)
        return
      }
      history = undefined
      let sum = 0
      let peak = 0
      for (const meter of meters) {
        meter.getFloatTimeDomainData(samples)
        for (let i = start; i < samples.length; i++) {
          const x = samples[i]!
          sum += x * x
          peak = Math.max(peak, Math.abs(x))
        }
      }
      follower.sample(s, Math.sqrt(sum / (2 * (samples.length - start))), peak, dt)
    },
    get reduction() {
      return live() ? (insert?.reduction ?? 0) : 0
    },
    disconnect() {
      // The retired mixer has already detached all outputs on close.
      if (ctx.state !== 'closed') source.disconnect(eq.input)
      insert?.disconnect()
      eq.disconnect()
      high.disconnect()
      low.disconnect()
      disconnect()
    },
  }
}

type Source = 'Mic' | 'Tab' | 'File' | 'Mix' | 'Water'
export class Sidechain extends EventTarget implements WaterInput {
  private power = 0
  private peak = 0
  // Accumulate short contacts at the same fixed rate as the integrator.
  // No MediaStream, microphone or running AudioContext is needed.
  impact(s: ChainSettings, kind: ContactKind, strength: number, x: number, z: number) {
    if (this.mode !== 'Water') return
    const distance = s.senseRadius ? Math.hypot(s.senseX - x, s.senseZ - z) / s.senseRadius : 0
    const amplitude = Math.min(1, Math.max(0, strength) * s[kind] * Math.max(0, 1 - distance ** 2))
    this.power += amplitude * amplitude
    this.peak = Math.max(this.peak, amplitude)
  }
  sampleWater(s: ChainSettings, dt: number) {
    if (this.mode !== 'Water') return
    const level = Math.min(1, Math.sqrt(this.power) * 0.58)
    this.follower.sample(s, level, Math.max(level, this.peak), dt)
    this.value = (this.level * s.chainDepth) / 100
    this.power = this.peak = 0
  }
  private serial = 0
  private owned: AudioContext | undefined
  private media: MediaStream | undefined
  private graph: ReturnType<typeof analysisGraph> | undefined
  private follower = new ChainFollower()
  inputs: { id: string; label: string }[] = []
  device = ''
  deviceMessage = ''
  private readonly refreshDevices = () => void this.listInputs()
  // Enumerating already-authorized names does not request capture. The
  // browser may omit labels until the first microphone grant.
  async listInputs() {
    const id = this.serial
    try {
      const list = await navigator.mediaDevices.enumerateDevices()
      if (id !== this.serial) return
      this.inputs = list
        .filter((item) => item.kind === 'audioinput' && item.deviceId && item.label)
        .map(({ deviceId, label }) => ({ id: deviceId, label }))
      this.deviceMessage = this.inputs.length
        ? ''
        : 'No named inputs yet. Choose Connect mic to request access.'
    } catch {
      if (id !== this.serial) return
      this.inputs = []
      this.deviceMessage = 'Input names are unavailable. Try a secure browser page with microphone access.'
    }
    this.dispatchEvent(new Event('devices'))
  }
  mode: Source | undefined
  message = ''
  value = 0
  constructor(
    private readonly mix: () => AudioNode | undefined,
    readonly base?: () => Settings,
  ) {
    super()
  }
  get level() {
    return this.follower.level
  }
  get input() {
    return this.follower.input
  }
  get reduction() {
    return this.graph?.reduction ?? 0
  }
  get stage() {
    return this.follower.envelope.stage
  }
  private notify(text: string) {
    this.message = text
    this.dispatchEvent(new Event('status'))
  }
  disconnect() {
    ++this.serial
    this.power = this.peak = 0
    if (this.mode === 'Mic')
      navigator.mediaDevices?.removeEventListener?.('devicechange', this.refreshDevices)
    this.inputs = []
    this.device = this.deviceMessage = ''
    for (const track of this.media?.getTracks() ?? []) track.stop()
    this.graph?.disconnect()
    if (this.owned && this.owned.state !== 'closed') void this.owned.close()
    this.media = this.graph = this.owned = undefined
    this.mode = undefined
    this.follower = new ChainFollower()
    this.value = 0
    this.notify('')
  }
  async connect(mode: Source, file?: File, device = '') {
    this.disconnect()
    if (mode === 'Water') {
      this.mode = mode
      this.notify('Water impacts active')
      return
    }
    if (mode === 'Mic') {
      if (globalThis.isSecureContext === false) {
        this.notify(
          'The microphone needs a secure page. Open Cascɐdè over HTTPS or on localhost, then choose Connect mic.',
        )
        return
      }
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        this.notify(
          'This page cannot request a microphone. Open it directly in a browser with microphone support, or use Audio file.',
        )
        return
      }
    }
    if (
      mode === 'Tab' &&
      (globalThis.isSecureContext === false ||
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices?.getDisplayMedia)
    ) {
      this.notify(
        'Tab sharing needs HTTPS or localhost and a browser that supports screen sharing. You can also choose a loopback input.',
      )
      return
    }
    const id = this.serial
    this.mode = mode
    this.notify(
      mode === 'Mic'
        ? 'Waiting for the microphone. Choose Allow if prompted.'
        : mode === 'Tab'
          ? 'Choose a tab and enable Share tab audio in the browser picker.'
          : 'Connecting…',
    )
    try {
      let source: AudioNode
      if (mode === 'Mix') {
        const mix = this.mix()
        if (!mix) {
          this.mode = undefined
          this.notify('Enable Cascɐdè audio first.')
          return
        }
        source = mix
      } else {
        const ctx = new AudioContext()
        this.owned = ctx
        if (mode === 'Mic' || mode === 'Tab') {
          // Start the audio clock and picker together, before any await
          // can consume the transient activation of the button press.
          const ready = ctx.resume().then(
            () => true,
            () => false,
          )
          const api = navigator.mediaDevices
          const media = await (mode === 'Tab'
            ? tabAudio(api)
            : api.getUserMedia({
                audio: {
                  echoCancellation: false,
                  noiseSuppression: false,
                  autoGainControl: false,
                  ...(device ? { deviceId: { exact: device } } : {}),
                },
              }))
          if (id !== this.serial) {
            for (const track of media.getTracks()) track.stop()
            return
          }
          this.media = media
          for (const track of media.getTracks())
            track.addEventListener(
              'ended',
              () => {
                if (id !== this.serial) return
                this.disconnect()
                this.notify(mode === 'Tab' ? 'Tab sharing ended.' : 'Audio input disconnected.')
              },
              { once: true },
            )
          if (!(await ready)) throw Error('Audio clock unavailable')
          if (id !== this.serial) return
          if (!media.getTracks().length || media.getTracks().some((track) => track.readyState === 'ended'))
            throw Error('Input disconnected')
          source = ctx.createMediaStreamSource(media)
          if (mode === 'Mic' && typeof api.enumerateDevices === 'function') {
            this.device = device || media.getTracks()[0]?.getSettings?.().deviceId || ''
            api.addEventListener?.('devicechange', this.refreshDevices)
            this.refreshDevices()
          }
        } else {
          await ctx.resume()
          if (id !== this.serial) return
          if (!file) throw Error('Missing audio file')
          const buffer = await ctx.decodeAudioData(await file.arrayBuffer())
          if (id !== this.serial) return
          const player = ctx.createBufferSource()
          player.buffer = buffer
          player.loop = true
          player.start()
          source = player
        }
      }
      this.graph = analysisGraph(source, this.base?.() ?? chainDefaults, mode !== 'Mix')
      this.notify(
        mode === 'File' && file
          ? file.name
          : mode === 'Mix'
            ? 'Cascɐdè mix'
            : mode === 'Tab'
              ? 'Tab audio active'
              : 'Microphone active',
      )
    } catch (error) {
      if (id !== this.serial) return
      this.disconnect()
      this.notify(
        mode === 'Mic'
          ? micFailure(error)
          : mode === 'Tab'
            ? tabFailure(error)
            : 'Could not open this source.',
      )
    }
  }
  tick(s: ChainSettings, dt: number) {
    if (!this.graph) return
    if (this.mode === 'Mix') {
      const source = this.mix()
      if (!source) return this.disconnect()
      if (source !== this.graph.source) {
        this.graph.disconnect()
        this.graph = analysisGraph(source, s, false)
      }
    } else if (this.owned?.state === 'closed') {
      this.disconnect()
      this.notify('Audio input disconnected.')
      return
    }
    this.graph.sample(s, this.follower, dt)
    this.value = (this.level * s.chainDepth) / 100
  }
}
