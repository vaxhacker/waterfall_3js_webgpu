import { html, type PropertyDeclarations } from 'lit'
import { arrive, type Source } from '../sim/arrival'
import { macroKeys } from '../sim/macro-dials'
import { macros } from '../sim/macros'
import { controls, type Parameter, type Settings } from '../sim/settings'
import type { InstrumentAudio } from '../sim/sound'
import type { VoiceReading } from '../sim/voice'
import { SceneHands } from './scene-part'
import { SceneGesture } from './scene-gesture'
import { SettingsPanel, emit } from './fields'
import { displayValue } from './parameter-help'
import './preset-picker'

/** A visit can change owners (including a swap of A and B) and reopen
 * its editor. Its level and any mute the switch applied travel together. */
type Parked = { level: number; muted: boolean }
const switches = new WeakMap<object, Map<Parameter, Parked>>()

/** An LFO or another signal moves this setting, by itself or through a macro. */
const mapped = (s: Settings, key: Parameter) => !!s.routes[key] ||
  macroKeys.some((macro, i) => s.routes[macro] && macros(s)[i]?.targets.some(target => target.key === key))

/** The app supplies read-only transport and meter access. An instrument
 * cannot open an AudioContext or override the listener's mute switch. */
export abstract class InstrumentPanel extends SettingsPanel {
  static override properties:PropertyDeclarations={
    scene:{attribute:false},
    base:{attribute:false},
    running:{type:Boolean},
    readVoice:{attribute:false},
    instrumentAudio:{attribute:false},
    beatClock:{attribute:false},
  }
  /** The scene's own values. `settings` is what they are right now, with LFOs on top. */
  declare base?: Settings
  declare scene?: object | undefined
  protected readonly gestures = new SceneGesture(this)
  protected readonly manual = new SceneHands(this)
  declare running:boolean
  declare readVoice?:()=>VoiceReading|undefined
  declare instrumentAudio?: InstrumentAudio
  declare beatClock?:()=>number
  // A preview without a loaded scene has only its own local memory.
  private get switchOwner(): object { return this.scene ?? this }

  protected modulated(key: Parameter) { return mapped(this.own, key) }

  protected followVolume(key: Parameter, volume: number) {
    if (volume) switches.get(this.switchOwner)?.delete(key)
  }
  /** What an instrument's own switch sets to turn it off. A volume that an LFO
   * moves does not stay at zero, so then the strip is muted as well. */
  protected switchOff(key: Parameter, mute: Parameter): Partial<Settings> {
    const { own } = this
    const muted = mapped(own, key)
    const memory = switches.get(this.switchOwner) ?? new Map<Parameter, Parked>()
    memory.set(key, { level: own[key], muted })
    switches.set(this.switchOwner, memory)
    return muted ? { [key]: 0, [mute]: 1 } : { [key]: 0 }
  }
  /** What brings a volume of zero back: the one its switch turned off, or one
   * for this sound that fits what plays if a drag did. An instrument that has
   * not been measured gives its usual volume instead of a sound. A zero that an
   * LFO lifts is a volume too, and stays. */
  protected bringBack(key: Source, mute: Parameter, sound: string | number): Partial<Settings> {
    const { own, settings: s } = this
    const fitting = (wake: boolean): Partial<Settings> =>
      typeof sound === 'string' ? arrive(own, key, sound, {}, wake, this.scene) : wake ? { [key]: sound } : {}
    if (own[key]) return fitting(false)
    if (mapped(own, key) && !s[mute] && s[key]) return {}
    const kept = switches.get(this.switchOwner)?.get(key)?.level
    if (mapped(own, key) && s[mute] && kept === 0) return { [mute]: 0 }
    if (!kept) return fitting(true)
    return typeof sound === 'string' ? arrive({ ...own, [key]: kept }, key, sound, { [key]: kept }, false, this.scene) : { [key]: kept }
  }
  /** Raising the volume here turns it on again, whichever control does it.
   * The scene tells after Redo or reload. The switch remembers if the LFO is gone. */
  protected switchOn(patch: Partial<Settings>, key: Parameter, mute: Parameter) {
    const { own } = this
    if (patch[key] && patch[mute] === undefined && !own[key] && own[mute] && (switches.get(this.switchOwner)?.get(key)?.muted || mapped(own, key))) this.tune({ [mute]: 0 })
  }
  /** One slider, with the value it has right now beside the one it was given,
   * or `inPlace` of it where a row has no room for both. `idle` says why the
   * slider would change nothing. */
  protected liveLevel(key: Parameter, { name = controls[key][0], live, idle, inPlace = false }:
    { name?: string, live?: Settings | undefined, idle?: string | undefined, inPlace?: boolean } = {}) {
    const step = controls[key][3], set = this.settings[key], value = live?.[key] ?? set, moved = !idle && value !== set
    const reading = displayValue(key, Number(value.toFixed(String(step).split('.')[1]?.length ?? 0)))
    return html`<div class="level" data-param=${key} ?data-idle=${!!idle}>${this.slider(key, name, moved && !inPlace
      ? html`<output aria-live="off" aria-label=${`Live ${name}`}>→ ${reading}</output>` : undefined, false, idle, undefined, moved && inPlace ? value : undefined)}</div>`
  }
  /** Compact ranges have room for a single reading. Keep the edit target
   * on the written value, just like a normal FlowSlider. */
  protected rangeReading(key: Parameter, label: string, value: number, format: (value: number) => string) {
    const live = this.settings[key]
    return html`<precise-value .scene=${this.scene} .param=${key} .label=${label}
      .value=${value} .text=${format(value)} .live=${value === live ? undefined : format(live)}></precise-value>`
  }
  protected override get sliderVisit() { return this.scene ?? this.editVisit }
  protected override get writtenDials() { return this.base ?? this.dialValues }
  protected get own() { return this.base ?? this.settings }
  /** Change only what differs from the scene's own values. A pad holds two
   * settings, and the one that did not move must not take its value from an LFO. */
  protected editOwn(patch: Partial<Settings>) {
    const { own } = this
    const changed = Object.entries(patch).filter(([key, value]) => own[key as keyof Settings] !== value)
    if (changed.length) this.tune(Object.fromEntries(changed))
  }
  protected playNote(note:number,velocity=1){
    if(this.running)emit(this,'instrument-note',{note,velocity})
  }
}
