import { chainDefaults, type ChainSettings } from '@waterfallsim/studio/scene/sidechain-design'
import { analysisGraph, ChainFollower, InputCheck, type EarReader } from '@waterfallsim/studio/scene/input-detector'
import { InputSource, type Source, type Request } from '@waterfallsim/studio/scene/input-source'
export { ChainFollower, follow } from '@waterfallsim/studio/scene/input-detector'
import { areaResponse, needsArea, type AreaListener, type AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import { pickupAt, WaterfallPickup } from '@waterfallsim/studio/scene/environmental-water'
import type { DiveTrack } from '@waterfallsim/studio/scene/dive'
import type { Body, Simulation } from '@waterfallsim/studio/scene/dynamics'
import type { ChainLane, Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { AccentMeter } from '@waterfallsim/studio/scene/music-accent'
import { detectorLanes, firstSceneLane, sceneMask, sceneSensors, sensorIndex, usesSplitDetector } from '@waterfallsim/studio/scene/scene-signals'
import { SceneSensors, contactStrike, pictureMask } from '@waterfallsim/studio/scene/scene-sensors'
import type { ChainDetector } from '@waterfallsim/studio/scene/modulation'
export * from '@waterfallsim/studio/scene/sidechain-design'

export type ContactKind = 'senseDrops' | 'senseStone' | 'senseSplash' | 'senseObjects' | 'senseRain'
export interface WaterInput {
  resetWater?(): void
  listens?(id: number): boolean
  impact(s: ChainSettings, kind: ContactKind, strength: number, x: number, z: number, body?: Body): void
  sampleWater(s: Settings, dt: number, sim: Simulation): void
}

type InputFrame = ChainSettings & Partial<Pick<Settings, 'chainLanes' | 'routes' | 'octopus' | 'audioGlueMix' | 'audioGlueSource'>>

function splitRequested(s: InputFrame) {
  if (s.octopus?.mix?.sources.some(({ lane }) => typeof lane === 'number' && lane > 0 && lane < firstSceneLane)) return true
  if (usesSplitDetector(s)) return true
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
  private asked = false
  private depth = 0
  lanes: readonly ChainFollower[] | undefined
  scene: SceneSensors | undefined
  private sceneWater = false
  /** Optional observer for a stone that fires the routed Impact sensor. */
  onStoneTrigger?: (body: Body) => void
  /** Unfiltered stone contacts, even when no sound or sensor route is armed. */
  onStoneContact?: (strength: number) => void
  private stoneHit: { body: Body; amplitude: number } | undefined
  private observers = 0
  private pictureObservers = 0
  private monitor?: { bank: SceneSensors; area?: AreaResponse; pickup?: WaterfallPickup }

  /** Preview only unassigned sensors. Keep their followers and return
   * history out of lane(), Glue and note triggers, including on first route. */
  watchScene(pictures = false) {
    this.observers++
    if (pictures) this.pictureObservers++
    return () => {
      if (pictures) this.pictureObservers--
      if (!--this.observers) delete this.monitor
    }
  }
  sensorReading(index: number) {
    return this.scene?.channels[index] ?? this.monitor?.bank.channels[index]
  }
  get previewPicture() { return this.monitor?.bank.picture }
  get monitoredWater() { return this.pickup ?? this.monitor?.pickup }

  /** Only build the split bank when a destination or visible meter needs it. */
  watchLanes() {
    this.watching++
    return () => this.watching--
  }
  private split(s: InputFrame, asked = false) {
    if (!asked && !this.watching && !splitRequested(s)) {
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
    return !!this.sensorReading(sensorIndex(id))
  }
  lane(id: ChainLane) {
    if (id >= firstSceneLane) return this.scene ? (this.scene.read(id) ?? 0) * this.scene.depth : 0
    return ((this.lanes?.[id - 1]?.level ?? 0) * this.depth) / 100
  }
  // Bus glue takes a positive envelope before visual depth. Nothing from
  // the input graph itself ever connects to a playback or recording node.
  // A running Glue reads its key after every tick. That keeps the split bank
  // for the next one, also for a Glue that the settings do not show, such as
  // the second one on a strip.
  keyLevel(source: number) {
    if (source > firstSceneLane) return this.scene?.read(detectorLanes[source]!)
    if (!this.mode || (this.mode !== 'Water' && !this.graph)) return
    if (source === 1) return this.level
    this.asked = true
    return this.lanes?.[source - 2]?.level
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
    this.stoneHit = undefined
    this.pickup = this.waterSim = undefined
    this.power = this.peak = 0
    this.energy = { rms: 0, peak: 0 }
  }
  resetWater() {
    this.clearWater()
    this.scene = undefined
    this.sceneWater = false
    delete this.monitor
    if (this.mode === 'Water') this.resetLevels()
  }
  bindWater(sim: Simulation) {
    if (this.waterSim && this.waterSim !== sim) this.resetWater()
    this.waterSim = sim
    sim.waterInput = this
  }
  /** A copy of this water goes on in its place, and the levels with it. */
  moveWater(from: Simulation, to: Simulation) {
    if (this.waterSim !== from) return
    this.waterSim = to
    to.waterInput = this
    delete from.waterInput
  }
  // Called before a frame advances. Leave the physics contact callback
  // detached in ordinary scenes, even if an audio input is connected.
  syncWater(sim: Simulation, s: Settings) {
    const other = this.arriving?.()
    const mask = sceneMask(s) | (other ? sceneMask(other) : 0)
    if (this.mode === 'Water' || mask || this.observers || this.onStoneContact) {
      this.bindWater(sim)
      if (mask) {
        this.scene ??= new SceneSensors()
        this.scene.arm(mask)
      } else this.scene = undefined
      this.sceneWater = !!(mask & 7)
      if (this.observers) {
        this.monitor ??= { bank: new SceneSensors() }
        const visible = ((1 << sceneSensors.length) - 1) & (this.pictureObservers ? -1 : ~pictureMask)
        this.monitor.bank.arm(visible & ~mask)
      }
    } else if (this.waterSim || sim.waterInput === this) {
      this.resetWater()
      delete sim.waterInput
    }
  }

  observeListener(distance: number, dive: DiveTrack) {
    // At the surface the lens is half covered, so Dive reads .5 × .68 = .34.
    // The last .32 comes from depth and saturates at 75 cm. Trim and smoothing
    // apply later, when Sens0R samples the reading.
    const immersion = dive.active ? dive.immersion * (.68 + .32 * Math.min(1, Math.max(0, dive.depth / .75))) : 0
    for (const bank of [this.scene, this.monitor?.bank]) {
      if (!bank) continue
      bank.distance = distance
      bank.immersion = immersion
    }
  }

  measureArea(s: Settings, sim: Simulation, listener: AreaListener) {
    return needsArea(s) ? areaResponse(s, sim.terrain, listener) : undefined
  }

  // Share the room with audible playback and the level displays. A routed
  // parameter can change inside a display frame, so sample it on the same
  // fixed clock as the water without repeating the terrain survey.
  observeArea(s: Settings, sim: Simulation, listener: AreaListener) {
    this.listener = listener
    this.frame = s
    this.area = this.sceneWater || (this.mode === 'Water' && s.senseFalls > 0)
      ? areaResponse(s, sim.terrain, listener) : this.measureArea(s, sim, listener)
    if (this.monitor) this.monitor.area = this.area ?? areaResponse(s, sim.terrain, listener)
  }
  // Accumulate short contacts at the same fixed rate as the integrator.
  // No MediaStream, microphone or running AudioContext is needed.
  impact(s: ChainSettings, kind: ContactKind, strength: number, x: number, z: number, body?: Body) {
    if (kind === 'senseStone') this.onStoneContact?.(strength)
    if (kind === 'senseRain') {
      if (this.scene) this.scene.rainHit = Math.max(this.scene.rainHit, strength)
      if (this.monitor) this.monitor.bank.rainHit = Math.max(this.monitor.bank.rainHit, strength)
    }
    if (this.mode !== 'Water' && !this.sceneWater && !this.monitor) return
    const amplitude = Math.min(1, Math.max(0, strength) * s[kind] * pickupAt(s, x, z))
    if (kind === 'senseStone' && body && this.onStoneTrigger && this.sceneWater && amplitude > (this.stoneHit?.amplitude ?? 0))
      this.stoneHit = { body, amplitude }
    // Contacts in one physics tick contribute squares. For n contacts of .5 each
    // the level is min(1, .58 × .5 × √n). The separate peak wins for one or two.
    // At three the combined level reaches .5023 and overtakes it.
    this.power += amplitude * amplitude
    this.peak = Math.max(this.peak, amplitude)
  }
  sampleWater(s: Settings, dt: number, sim?: Simulation) {
    if (sim && this.waterSim !== sim) this.syncWater(sim, s)
    const main = this.mode === 'Water'
    if (!main && !this.scene && !this.monitor) return
    const lanes = main ? this.split(s) : undefined
    const level = Math.min(1, Math.sqrt(this.power) * 0.58)
    const peak = Math.max(level, this.peak)
    if (sim && (this.sceneWater || (main && s.senseFalls > 0))) {
      if (!this.pickup?.continues(sim)) this.pickup = new WaterfallPickup(sim)
      const room = this.frame && this.frame !== s ? undefined : this.area
      this.pickup.sample(s, room ?? areaResponse(s, sim.terrain, this.listener), level, peak, !!lanes || this.sceneWater)
    } else this.pickup = undefined
    // Match an actual stone contact to a fresh Impact edge on this tick.
    // An old trigger tail or a contact during cooldown does not count.
    const hit = this.stoneHit
    const impact = hit ? this.scene?.trigger(sceneSensors[1].trigger) : undefined
    const before = impact?.count
    this.stoneHit = undefined
    if (sim) this.scene?.sample(s, dt, sim, this.pickup, peak)
    if (hit && impact && impact.count !== before && contactStrike(s, hit.amplitude) * 10 ** (s.sceneGain / 20) >= 10 ** (s.sceneThreshold / 20))
      this.onStoneTrigger?.(hit.body)
    const monitor = this.monitor
    if (monitor && sim) {
      // Reuse an already split pickup. Metering an unused source cannot
      // warm up the live detector, its airborne spray or its reflection tail.
      if (this.pickup?.lanes) delete monitor.pickup
      else {
        if (!monitor.pickup?.continues(sim)) monitor.pickup = new WaterfallPickup(sim)
        const room = this.frame === s ? monitor.area : undefined
        monitor.pickup.sample(s, room ?? areaResponse(s, sim.terrain, this.listener), level, peak, true)
      }
      monitor.bank.sample(s, dt, sim, monitor.pickup ?? this.pickup, peak)
    }
    this.power = this.peak = 0
    if (!main) return
    this.energy.rms = this.pickup?.rms ?? level
    this.energy.peak = this.pickup?.peak ?? peak
    this.follower.sample(s, this.energy.rms, this.energy.peak, dt)
    const test = this.checking === this.active ? this.test : undefined
    if (test) test.follower.sample(test.calibrated(s), this.energy.rms, this.energy.peak, dt)
    if (lanes) {
      for (let i = 0; i < lanes.length; i++) {
        const source = this.pickup?.lanes?.[i]
        // Contacts-only mode bypasses the room and the two flow sensors.
        const rms = source?.rms ?? (i === 1 ? level : 0)
        const maximum = source?.peak ?? (i === 1 ? peak : 0)
        lanes[i]!.sample(s, rms, maximum, dt)
        if (test) test.lanes[i]!.sample(test.calibrated(s), rms, maximum, dt)
      }
    }
    this.depth = s.chainDepth
    this.value = (this.level * this.depth) / 100
  }
  private serial = 0
  private energy = { rms: 0, peak: 0 }
  private active: InputSource | undefined
  private waiting: InputSource | undefined
  private checking: InputSource | undefined
  test: InputCheck | undefined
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
  get mode(): Source | undefined {
    const mode = this.active?.mode
    return mode === 'Example' ? undefined : mode
  }
  get identity() { return this.test ?? this.active }
  get label() { return this.active?.label }
  get suspended() { return (this.checking ?? this.active)?.suspended }
  get pending() { return this.waiting?.mode }
  get testing() { return this.checking?.mode }
  get testLabel() { return this.checking?.label }
  get candidate() { return !!this.checking && this.checking !== this.active && this.testing !== 'Example' }
  get sampleRate() { return (this.checking ?? this.active)?.source?.context.sampleRate }
  get error() { return this.message && this.message !== this.label ? this.message : '' }
  get incoming() {
    const input = this.checking ?? this.active
    return input?.mode === 'Water' ? this.energy : input?.read()
  }
  releaseMeter() {
    this.active?.releaseMeter()
    this.checking?.releaseMeter()
  }
  message = ''
  value = 0
  /** See ChainDetector. The shell knows what is under the hand. */
  held: NonNullable<ChainDetector['held']> = () => undefined
  constructor(
    private readonly mix: () => AudioNode | undefined,
    readonly base?: () => Settings,
    private readonly arriving?: () => Settings | undefined,
    readonly readTick: NonNullable<ChainDetector['readTick']> = () => undefined,
    readonly readPulse: NonNullable<ChainDetector['readPulse']> = () => undefined,
    private readonly allowFileInput = true,
    private readonly listen?: EarReader,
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
  // UI state can change without switching a live detector. Only a real
  // handoff disarms a tour, updates physics bindings or mutes playback.
  private readonly refresh = () => this.dispatchEvent(new Event('request'))
  private notify(message: string) {
    this.message = message
    this.dispatchEvent(new Event('status'))
  }
  async resume() {
    try {
      await (this.checking ?? this.active)?.resume()
    } catch {
      this.message = 'The input clock is still suspended. Reconnect the source.'
    }
    this.refresh()
  }
  private retire() {
    if (this.mode === 'Mic')
      navigator.mediaDevices?.removeEventListener?.('devicechange', this.refreshDevices)
    this.device = this.deviceMessage = ''
    this.graph?.disconnect()
    this.active?.close()
    this.graph = this.active = undefined
    if (!this.scene) this.clearWater()
  }
  private clearCheck() {
    this.test?.graph?.disconnect()
    if (this.checking !== this.active) this.checking?.close()
    this.test = this.checking = undefined
    this.waiting?.close()
    this.waiting = undefined
  }
  cancel() {
    ++this.serial
    this.clearCheck()
    this.message = this.label ?? ''
    this.refresh()
  }
  disconnect() {
    if (this.mode) this.dispatchEvent(new Event('disconnecting'))
    ++this.serial
    this.clearCheck()
    this.retire()
    this.inputs = []
    this.resetLevels()
    this.notify('')
  }
  private ended(input: InputSource) {
    const reason = input.mode === 'Tab' ? 'Tab sharing ended.' : 'Audio input disconnected.'
    if (input === this.active) {
      if (this.checking === input) this.clearCheck()
      this.retire()
      this.resetLevels()
      this.notify(reason)
    } else if (this.waiting === input || this.checking === input) {
      ++this.serial
      this.clearCheck()
      this.message = reason
      this.refresh()
    }
  }
  private preview(input: InputSource) {
    this.active?.releaseMeter()
    this.test = new InputCheck(input.source, this.base?.() ?? chainDefaults, input.mode !== 'Mix')
    this.checking = input
    this.refresh()
  }
  testActive() {
    if (!this.active) return
    this.clearCheck()
    this.preview(this.active)
  }
  private activate(input: InputSource) {
    if (input.mode === 'Example') return
    if (input.mode === 'Mix' && this.mix() !== input.source) {
      input.close()
      this.message = 'Playback changed. Reconnect Mix from Input.'
      this.refresh()
      return
    }
    // Build the new graph before touching either the current clock or its
    // media stream. No async gap in the final handoff.
    const graph = input.source ? analysisGraph(input.source, this.base?.() ?? chainDefaults, input.mode !== 'Mix', this.listen) : undefined
    this.retire()
    this.active = input
    this.graph = graph
    this.resetLevels()
    if (input.mode === 'Mic' && typeof navigator.mediaDevices?.enumerateDevices === 'function') {
      this.device = input.device
      navigator.mediaDevices.addEventListener?.('devicechange', this.refreshDevices)
      this.refreshDevices()
    }
    this.notify(input.label)
  }
  useCandidate() {
    const next = this.checking
    if (!next || !this.candidate) return
    this.test?.graph?.disconnect()
    this.test = this.checking = undefined
    this.activate(next)
  }
  /** For a desk with nothing to choose from: hear its own mix from now on, also
   * before the first sound. tick() makes the graph once there is a source. */
  hearMix() {
    const input: InputSource = new InputSource('Mix', () => this.ended(input), this.refresh)
    input.source = this.mix()
    input.label = 'Mix'
    this.activate(input)
  }
  async connect(mode: Request, file?: File, device = '', testOnly = false) {
    if (!this.allowFileInput && (mode === 'File' || file !== undefined))
      throw new Error('This input does not accept external files.')
    const id = ++this.serial
    this.clearCheck()
    const input: InputSource = new InputSource(mode, () => this.ended(input), this.refresh)
    this.waiting = input
    this.message = ''
    this.refresh()
    try {
      await input.open(this.mix, file, device)
      if (input !== this.waiting) return
      this.waiting = undefined
      if (mode === 'Example' || (testOnly && mode !== 'Water')) this.preview(input)
      else this.activate(input)
    } catch (error) {
      input.close()
      if (id !== this.serial || (this.waiting && input !== this.waiting)) return
      this.waiting = undefined
      this.message = input.failure(error)
      this.refresh()
    }
  }
  tick(s: InputFrame, dt: number) {
    if (this.mode === 'Mix') {
      const source = this.mix()
      if (!source) return this.disconnect()
      if (source !== this.graph?.source) {
        if (this.active) {
          if (this.active === this.checking) this.cancel()
          this.active.releaseMeter()
          this.active.source = source
        }
        this.graph?.disconnect()
        this.resetLevels()
        this.graph = analysisGraph(source, s, false, this.listen)
      }
    } else if (this.active?.source?.context.state === 'closed') {
      this.disconnect()
      this.notify('Audio input disconnected.')
      return
    }
    if (!this.graph) return
    const { asked } = this
    this.asked = false
    this.graph.sample(s, this.follower, dt, this.split(s, asked))
    this.depth = s.chainDepth
    this.value = (this.level * this.depth) / 100
  }
}
