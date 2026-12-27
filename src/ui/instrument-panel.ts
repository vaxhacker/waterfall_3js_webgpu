import { html, type PropertyDeclarations } from 'lit'
import { arrive, type Source } from '../sim/arrival'
import { macroKeys } from '../sim/macro-dials'
import { macros } from '../sim/macros'
import { controls, type Parameter, type Settings } from '../sim/settings'
import type { VoiceReading } from '../sim/voice'
import { SettingsPanel, emit } from './fields'
import { displayValue } from './parameter-help'
import { PanelOutput } from './panel-output'
import './preset-picker'

/** An instrument's own switch keeps the volume it turns off, for as long as it stays off. */
const left: Partial<Record<Parameter, number>> = {}
/** The instruments whose switch had to mute their strip as well. */
const silenced = new Set<Parameter>()

/** An LFO or another signal moves this setting, by itself or through a macro. */
const mapped = (s: Settings, key: Parameter) => !!s.routes[key] ||
  macroKeys.some((macro, i) => s.routes[macro] && macros(s)[i]?.targets.some(target => target.key === key))

/** The app supplies read-only transport and meter access. An instrument
 * cannot open an AudioContext or override the listener's mute switch. */
export abstract class InstrumentPanel extends SettingsPanel {
  static override properties:PropertyDeclarations={
    base:{attribute:false},
    running:{type:Boolean},
    readVoice:{attribute:false},
    beatClock:{attribute:false},
  }
  /** The scene's own values. `settings` is what they are right now, with LFOs on top. */
  declare base?: Settings
  declare running:boolean
  declare readVoice?:()=>VoiceReading|undefined
  declare beatClock?:()=>number
  private volume = 0
  /** Forget the kept volume once anything has turned the instrument on. */
  protected followVolume(key: Parameter, volume: number) {
    if (volume && !this.volume) {
      delete left[key]
      silenced.delete(key)
    }
    this.volume = volume
  }
  /** What an instrument's own switch sets to turn it off. A volume that an LFO
   * moves does not stay at zero, so then the strip is muted as well. */
  protected switchOff(key: Parameter, mute: Parameter): Partial<Settings> {
    const { own } = this
    left[key] = own[key]
    if (!mapped(own, key)) return { [key]: 0 }
    silenced.add(key)
    return { [key]: 0, [mute]: 1 }
  }
  /** What brings a volume of zero back: the one its switch turned off, or one
   * for this sound that fits what plays if a drag did. An instrument that has
   * not been measured gives its usual volume instead of a sound. A zero that an
   * LFO lifts is a volume too, and stays. */
  protected bringBack(key: Source, mute: Parameter, sound: string | number): Partial<Settings> {
    const { own, settings: s } = this
    const fitting = (wake: boolean): Partial<Settings> =>
      typeof sound === 'string' ? arrive(own, key, sound, {}, wake) : wake ? { [key]: sound } : {}
    if (own[key]) return fitting(false)
    if (mapped(own, key) && !s[mute] && s[key]) return {}
    if (mapped(own, key) && s[mute] && left[key] === 0) return { [mute]: 0 }
    const kept = left[key]
    if (!kept) return fitting(true)
    return typeof sound === 'string' ? arrive({ ...own, [key]: kept }, key, sound, { [key]: kept }, false) : { [key]: kept }
  }
  /** Raising the volume here turns it on again, whichever control does it.
   * The scene itself tells after Redo or a reload, `silenced` once the LFO is gone. */
  protected switchOn(patch: Partial<Settings>, key: Parameter, mute: Parameter) {
    const { own } = this
    if (patch[key] && patch[mute] === undefined && !own[key] && own[mute] && (silenced.has(key) || mapped(own, key))) this.tune({ [mute]: 0 })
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
  protected get own() { return this.base ?? this.settings }
  /** Change only what differs from the scene's own values. A pad holds two
   * settings, and the one that did not move must not take its value from an LFO. */
  protected editOwn(patch: Partial<Settings>) {
    const { own } = this
    const changed = Object.entries(patch).filter(([key, value]) => own[key as keyof Settings] !== value)
    if (changed.length) this.tune(Object.fromEntries(changed))
  }
  // Visual editors share this base. Only audio panels follow the broadcast.
  private routeMonitor?: PanelOutput
  protected get outputs() {
    this.routeMonitor ??= new PanelOutput(this)
    return this.routeMonitor
  }
  protected playNote(note:number,velocity=1){
    if(this.running)emit(this,'instrument-note',{note,velocity})
  }
}
