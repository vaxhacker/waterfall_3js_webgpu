import { chainDefaults, type ChainDesign, type ChainSettings } from './sidechain-design'
import { inputCompressor } from './input-compressor'
import { tabAudio, tabFailure } from './sidechain-capture'
import { areaResponse, type AreaListener, type AreaResponse } from './environmental-acoustics'
import { pickupAt, WaterfallPickup } from './environmental-water'
import type { Simulation } from './dynamics'
import type { ChainLane, Parameter, Settings } from './settings'
import { GateEnvelope } from './sidechain-envelope'
import { createEqualizer } from './equalizer'
import { MusicContrast, MusicWindow } from './music-follow'
import { AccentMeter } from './music-accent'
import { detectorLanes, firstSceneLane, sceneMask, sensorIndex } from './scene-signals'
import { SceneSensors } from './scene-sensors'
import { stereoAnalysers } from './audio-nodes'
export * from './sidechain-design'

export type ContactKind = 'senseDrops' | 'senseStone' | 'senseSplash' | 'senseObjects' | 'senseRain'
export interface WaterInput {
  resetWater?(): void
  listens?(id: number): boolean
  impact(s: ChainSettings, kind: ContactKind, strength: number, x: number, z: number): void
  sampleWater(s: Settings, dt: number, sim: Simulation): void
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
  constructor(private readonly accent?: AccentMeter) {}
  readonly envelope = new GateEnvelope()
  private readonly music = new MusicContrast()
  private average = 0
  private hold = 0
  private continuous = 0
  level = 0
  input = 0

  sample(s: ChainDesign, rms: number, peak: number, dt: number, weight = 1) {
    if (dt <= 0) return this.level
    const energy = rms + (peak - rms) * (s.chainPeak / 100)
    // Subtract a slow-moving baseline before trim and clipping. Onsets can
    // still stand out against a loud backing track. Reset faster in the gaps.
    const excess = this.music.shape(s, energy, this.average, dt)
    const memory = energy > this.average ? 0.14 : 0.07
    this.average += (energy - this.average) * -Math.expm1(-dt / memory)
    this.input = weight * excess * 10 ** (s.chainGain / 20)
    this.accent?.sample(energy, this.input >= 10 ** (s.chainGate / 20), dt)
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
    get eqScope() {
      return live() ? eq.scope : undefined
    },
    pause() {
      history = undefined
    },
    sample(s: ChainSettings, follower: ChainFollower, dt: number, lanes?: readonly ChainFollower[]) {
      if (!live()) {
        history = undefined
        follower.sample(s, 0, 0, dt)
        if (lanes) for (const lane of lanes) lane.sample(s, 0, 0, dt)
        return
      }
      update(s)
      if (s.chainAdapt > 0 || lanes) {
        history ??= new MusicWindow(ctx.sampleRate, samples.length)
        history.read(s, meters, samples, ctx.currentTime, dt, follower, lanes, start)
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
type InputFrame = ChainSettings & Partial<Pick<Settings, 'chainLanes' | 'routes' | 'audioGlueMix' | 'audioGlueSource'>>

function splitRequested(s: InputFrame) {
  const key = s.audioGlueSource ?? 0
  if (s.audioGlueMix && key > 1 && key <= firstSceneLane) return true
  for (const target in s.chainLanes) {
    const key = target as Parameter
    if (s.chainLanes[key]! < firstSceneLane && ((s.routes?.[key] ?? 0) & 16)) return true
  }
  return false
}

export class Sidechain extends EventTarget implements WaterInput {
  private power = 0
  private peak = 0
  area: AreaResponse | undefined
  pickup: WaterfallPickup | undefined
  private listener?: AreaListener
  private frame?: Settings
  private waterSim: Simulation | undefined
  private readonly onsets = new AccentMeter()
  private watching = 0
  private depth = 0
  lanes: readonly ChainFollower[] | undefined
  scene: SceneSensors | undefined
  private sceneWater = false

  /** Only build the split bank when a destination or visible meter needs it. */
  watchLanes() {
    this.watching++
    return () => this.watching--
  }
  private split(s: InputFrame) {
    if (!this.watching && !splitRequested(s)) {
      const other = this.arriving?.()
      if (!other || !splitRequested(other)) {
        this.lanes = undefined
        return
      }
    }
    this.lanes ??= [new ChainFollower(), new ChainFollower(), new ChainFollower()]
    return this.lanes
  }
  listens(id: number) {
    return !!this.scene?.channels[sensorIndex(id)]
  }
  lane(id: ChainLane) {
    if (id >= firstSceneLane) return this.scene ? (this.scene.read(id) ?? 0) * this.scene.depth : 0
    return ((this.lanes?.[id - 1]?.level ?? 0) * this.depth) / 100
  }
  // Bus glue takes a positive envelope before visual depth. Nothing from
  // the input graph itself ever connects to a playback or recording node.
  keyLevel(source: number) {
    if (source > firstSceneLane) return this.scene?.read(detectorLanes[source]!)
    if (!this.mode || (this.mode !== 'Water' && !this.graph)) return
    return source === 1 ? this.level : this.lanes?.[source - 2]?.level
  }
  get accent() {
    return this.onsets.count
  }
  pause() {
    this.graph?.pause()
  }
  private resetLevels() {
    this.lanes = undefined
    this.follower = new ChainFollower(this.mode === 'Water' ? undefined : this.onsets)
    this.depth = this.value = 0
    this.onsets.reset()
  }
  private clearWater() {
    this.pickup = this.waterSim = undefined
    this.power = this.peak = 0
  }
  resetWater() {
    this.clearWater()
    this.scene = undefined
    this.sceneWater = false
    if (this.mode === 'Water') this.resetLevels()
  }
  bindWater(sim: Simulation) {
    if (this.waterSim && this.waterSim !== sim) this.resetWater()
    this.waterSim = sim
    sim.waterInput = this
  }
  // Called before a frame advances. Leave the physics contact callback
  // detached in ordinary scenes, even if an audio input is connected.
  syncWater(sim: Simulation, s: Settings) {
    const other = this.arriving?.()
    const mask = sceneMask(s) | (other ? sceneMask(other) : 0)
    if (this.mode === 'Water' || mask) {
      this.bindWater(sim)
      if (mask) {
        this.scene ??= new SceneSensors()
        this.scene.arm(mask)
      } else this.scene = undefined
      this.sceneWater = !!(mask & 7)
    } else if (this.waterSim || sim.waterInput === this) {
      this.resetWater()
      delete sim.waterInput
    }
  }

  // Share the room with audible playback and the level displays. A routed
  // parameter can change inside a display frame, so sample it on the same
  // fixed clock as the water without repeating the terrain survey.
  observeArea(s: Settings, sim: Simulation, listener: AreaListener) {
    this.listener = listener
    this.frame = s
    this.area =
      s.audioArea > 0 || this.sceneWater || (this.mode === 'Water' && s.senseFalls > 0)
        ? areaResponse(s, sim.terrain, listener)
        : undefined
  }
  // Accumulate short contacts at the same fixed rate as the integrator.
  // No MediaStream, microphone or running AudioContext is needed.
  impact(s: ChainSettings, kind: ContactKind, strength: number, x: number, z: number) {
    if (kind === 'senseRain' && this.scene) this.scene.rainHit = Math.max(this.scene.rainHit, strength)
    if (this.mode !== 'Water' && !this.sceneWater) return
    const amplitude = Math.min(1, Math.max(0, strength) * s[kind] * pickupAt(s, x, z))
    this.power += amplitude * amplitude
    this.peak = Math.max(this.peak, amplitude)
  }
  sampleWater(s: Settings, dt: number, sim?: Simulation) {
    if (sim && this.waterSim !== sim) this.syncWater(sim, s)
    const main = this.mode === 'Water'
    if (!main && !this.scene) return
    const lanes = main ? this.split(s) : undefined
    const level = Math.min(1, Math.sqrt(this.power) * 0.58)
    const peak = Math.max(level, this.peak)
    if (sim && (this.sceneWater || (main && s.senseFalls > 0))) {
      if (!this.pickup?.continues(sim)) this.pickup = new WaterfallPickup(sim)
      const room = this.frame && this.frame !== s ? undefined : this.area
      this.pickup.sample(s, room ?? areaResponse(s, sim.terrain, this.listener), level, peak, !!lanes || this.sceneWater)
    } else this.pickup = undefined
    if (sim) this.scene?.sample(s, dt, sim, this.pickup, peak)
    this.power = this.peak = 0
    if (!main) return
    this.follower.sample(s, this.pickup?.rms ?? level, this.pickup?.peak ?? peak, dt)
    if (lanes) {
      for (let i = 0; i < lanes.length; i++) {
        const source = this.pickup?.lanes?.[i]
        // Contacts-only mode bypasses the room and the two flow sensors.
        lanes[i]!.sample(s, source?.rms ?? (i === 1 ? level : 0), source?.peak ?? (i === 1 ? peak : 0), dt)
      }
    }
    this.depth = s.chainDepth
    this.value = (this.level * this.depth) / 100
  }
  private serial = 0
  private owned: AudioContext | undefined
  private media: MediaStream | undefined
  private graph: ReturnType<typeof analysisGraph> | undefined
  private follower = new ChainFollower(this.onsets)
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
    private readonly arriving?: () => Settings | undefined,
    readonly readTick: () => number | undefined = () => undefined,
  ) {
    super()
  }
  get level() {
    return this.follower.level
  }
  get input() {
    return this.follower.input
  }
  get eqScope() {
    return this.graph?.eqScope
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
    if (this.mode === 'Mic')
      navigator.mediaDevices?.removeEventListener?.('devicechange', this.refreshDevices)
    this.inputs = []
    this.device = this.deviceMessage = ''
    for (const track of this.media?.getTracks() ?? []) track.stop()
    this.graph?.disconnect()
    if (this.owned && this.owned.state !== 'closed') void this.owned.close()
    this.media = this.graph = this.owned = undefined
    this.mode = undefined
    this.resetLevels()
    if (!this.scene) this.clearWater()
    this.notify('')
  }
  async connect(mode: Source, file?: File, device = '') {
    this.disconnect()
    if (mode === 'Water') {
      this.mode = mode
      this.resetLevels()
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
  tick(s: InputFrame, dt: number) {
    if (!this.graph) return
    if (this.mode === 'Mix') {
      const source = this.mix()
      if (!source) return this.disconnect()
      if (source !== this.graph.source) {
        this.graph.disconnect()
        this.resetLevels()
        this.graph = analysisGraph(source, s, false)
      }
    } else if (this.owned?.state === 'closed') {
      this.disconnect()
      this.notify('Audio input disconnected.')
      return
    }
    this.graph.sample(s, this.follower, dt, this.split(s))
    this.depth = s.chainDepth
    this.value = (this.level * this.depth) / 100
  }
}
