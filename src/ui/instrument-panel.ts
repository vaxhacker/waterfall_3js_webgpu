import { html, type PropertyDeclarations } from 'lit'
import { arrive, setSavedSwitch, savedSwitch, type Source } from '../sim/arrival'
import { routedDial as mapped } from '../sim/macro-dials'
import { controls, type Parameter, type Settings } from '../sim/settings'
import type { VoiceReading } from '../sim/voice'
import { SceneHands } from './scene-part'
import { SceneGesture } from './scene-gesture'
import { SettingsPanel, emit } from './fields'
import { displayValue } from './parameter-help'
import { PanelOutput } from './panel-output'
import './preset-picker'

/** The app supplies read-only transport and meter access. An instrument
 * cannot open an AudioContext or override the listener's mute switch. */
export abstract class InstrumentPanel extends SettingsPanel {
  static override properties:PropertyDeclarations={
    scene:{attribute:false},
    base:{attribute:false},
    running:{type:Boolean},
    readVoice:{attribute:false},
    beatClock:{attribute:false},
  }
  /** The scene's own values. `settings` is what they are right now, with LFOs on top. */
  declare base?: Settings
  declare scene?: object | undefined
  protected readonly gestures = new SceneGesture(this)
  protected readonly manual = new SceneHands(this)
  declare running:boolean
  declare readVoice?:()=>VoiceReading|undefined
  declare beatClock?:()=>number
  // A preview without a loaded scene has only its own local memory.
  private get switchOwner(): object { return this.scene ?? this }

  protected modulated(key: Parameter) { return mapped(this.own, key) }

  protected followVolume(key: Parameter, volume: number) {
    if (volume) setSavedSwitch(this.switchOwner, key, undefined)
  }
  protected switchOff(key: Parameter): Partial<Settings> {
    setSavedSwitch(this.switchOwner, key, { level: this.own[key] })
    return { [key]: 0 }
  }
  /** An instrument may restore its own level. The Mixer owns the strip. */
  protected bringBack(key: Source, sound: string | number): Partial<Settings> {
    const { own } = this
    if (!own[key] && mapped(own, key) && this.settings[key]) return {}
    const kept = !own[key] && savedSwitch(this.switchOwner, key)?.level
    if (kept) return typeof sound === 'string'
      ? arrive({ ...own, [key]: kept }, key, sound, { [key]: kept }, false, this.scene)
      : { [key]: kept }
    if (typeof sound === 'string') return arrive(own, key, sound, {}, !own[key], this.scene)
    return own[key] ? {} : { [key]: sound }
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
