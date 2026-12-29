import { bands, eqKey, filterChoices, outputEQControls, outputEQDefaults } from '@waterfallsim/sdk/audio/eq/bands'
import { limiter } from '@waterfallsim/studio/scene/limiter-design'
import { mixerBuses, type Bus } from '@waterfallsim/studio/scene/strip-catalog'
import { HapticGraph, type HapticSources } from '@waterfallsim/studio/scene/haptic-graph'

export const hapticDevices = ['EQ', 'Limiter'] as const
export type HapticDevice = typeof hapticDevices[number]
const storageKey = 'waterfallsim.haptics.v1'
const controls = { ...outputEQControls, ...limiter.controls }
const cut = (type: string) => filterChoices.findIndex(([, shape, passes]) => shape === type && passes === 4)

function starter() {
  const setup = { ...outputEQDefaults, ...limiter.defaults, audioLimiterBypass: 0 }
  for (const { id } of bands) setup[eqKey('audio', `${id}On`)] = +(id === 'A' || id === 'B')
  return { ...setup,
    audioEqAType: cut('highpass'), audioEqAHz: 45, audioEqAQ: .71,
    audioEqBType: cut('lowpass'), audioEqBHz: 180, audioEqBQ: .71,
  }
}
export type HapticSettings = ReturnType<typeof starter>
const db = (value: unknown, fallback: number) => typeof value === 'number' && Number.isFinite(value)
  ? Math.max(-60, Math.min(6, value)) : fallback

function patched(previous: HapticSettings, data: Partial<HapticSettings>) {
  const next = { ...previous }
  for (const field of Object.keys(data) as (keyof HapticSettings)[]) {
    if (!Object.hasOwn(controls, field)) continue
    const value = data[field], [, min, max, step] = controls[field]
    if (typeof value === 'number' && Number.isFinite(value))
      next[field] = Math.min(max, Math.max(min, step === 1 ? Math.round(value) : value))
  }
  return next
}

/** Listener preferences stay local to this browser. A shared scene cannot
 * start a motor, change its gain, or replace a user's device chain. */
export class HapticMix extends EventTarget {
  private readonly sends = new Map<Bus, number>()
  private graph?: HapticGraph | undefined
  private revision = 0
  private saved: string | null = null
  persistent = true
  settings = starter()
  chain: readonly HapticDevice[] = [...hapticDevices]
  muted = false
  level = 0

  constructor() {
    super()
    try {
      this.saved = localStorage.getItem(storageKey)
      if (!this.saved) return
      const record = JSON.parse(this.saved)
      if (!record || typeof record !== 'object') return
      for (const { id } of mixerBuses) {
        const value = db(record.sends?.[id], -60)
        if (value > -60) this.sends.set(id, value)
      }
      this.level = db(record.level, 0)
      this.muted = record.muted === true
      if (record.settings && typeof record.settings === 'object') this.settings = patched(this.settings, record.settings)
      // An empty chain is intentional and survives reload.
      if (Array.isArray(record.chain) && record.chain.every((item: HapticDevice) => hapticDevices.includes(item)))
        this.chain = [...new Set<HapticDevice>(record.chain)]
    } catch { this.persistent = false }
  }
  get hasSends() { return this.sends.size > 0 }
  get scope() { return this.graph?.eq?.scope }
  get limiter() { return this.graph?.limiter?.meter }
  send(id: Bus) { return this.sends.get(id) ?? -60 }
  setSend(id: Bus, value: number) {
    const next = db(value, -60)
    if (next === this.send(id)) return
    if (next > -60) this.sends.set(id, next)
    else this.sends.delete(id)
    this.changed()
  }
  setLevel(value: number) { this.level = db(value, this.level); this.changed() }
  setMuted(muted: boolean) { this.muted = muted; this.changed() }
  setChain(devices: readonly HapticDevice[]) {
    this.stop()
    this.chain = [...new Set(devices)]
    this.changed()
  }
  restore() {
    this.settings = starter()
    this.setChain(hapticDevices)
  }
  tune(patch: Partial<HapticSettings>) {
    this.settings = patched(this.settings, patch)
    this.changed()
  }
  private changed() {
    this.revision++
    if (!this.hasSends || this.muted || this.level <= -60) this.stop()
    try {
      if (this.persistent && this.saved === localStorage.getItem(storageKey)) {
        const value = JSON.stringify({ sends: Object.fromEntries(this.sends), level: this.level,
          muted: this.muted, chain: this.chain, settings: this.settings })
        localStorage.setItem(storageKey, value)
        this.saved = value
      } else this.persistent = false
    } catch { this.persistent = false }
    this.dispatchEvent(new Event('change'))
  }
  update(ctx: BaseAudioContext, sources: HapticSources) {
    if (!this.hasSends || this.muted || this.level <= -60) return
    if (this.graph && this.graph.context !== ctx) this.stop()
    this.graph ??= new HapticGraph(ctx, this.chain)
    this.graph.update(sources, this.sends, this.level, this.settings, this.revision)
  }
  read() { return this.graph?.read() ?? 0 }
  stop() {
    this.graph?.close()
    this.graph = undefined
  }
}
