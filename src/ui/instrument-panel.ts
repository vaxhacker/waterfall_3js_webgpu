import { html, type PropertyDeclarations } from 'lit'
import { controls, type Parameter, type Settings } from '../sim/settings'
import type { VoiceReading } from '../sim/voice'
import { SettingsPanel, emit } from './fields'
import { displayValue } from './parameter-help'
import './preset-picker'

const left: Partial<Record<Parameter, number>> = {}
/** An instrument's own switch keeps the volume it turns off, for as long as it stays off. */
export const keepVolume = (key: Parameter, volume: number) => { left[key] = volume }
/** The volume its switch turned off, or the usual one if a drag did. */
export const lastVolume = (key: Parameter, usual: number) => left[key] || usual

/** The app supplies read-only transport and meter access. An instrument
 * cannot open an AudioContext or override the listener's mute switch. */
export abstract class InstrumentPanel extends SettingsPanel {
  static override properties:PropertyDeclarations={
    running:{type:Boolean},
    readVoice:{attribute:false},
    beatClock:{attribute:false},
  }
  declare running:boolean
  declare readVoice?:()=>VoiceReading|undefined
  declare beatClock?:()=>number
  private volume = 0
  /** Forget the kept volume once anything has turned the instrument on. */
  protected followVolume(key: Parameter, volume: number) {
    if (volume && !this.volume) delete left[key]
    this.volume = volume
  }
  /** One slider, with the value it has right now beside the one it was given.
   * `idle` says why it would change nothing. */
  protected liveLevel(key: Parameter, { name = controls[key][0], live, idle }: { name?: string, live?: Settings | undefined, idle?: string | undefined } = {}) {
    const step = controls[key][3], set = this.settings[key], value = live?.[key] ?? set
    const reading = displayValue(key, Number(value.toFixed(String(step).split('.')[1]?.length ?? 0)))
    return html`<div class="level" data-param=${key} ?data-idle=${!!idle}>${this.slider(key, name, !idle && value !== set
      ? html`<output aria-live="off" aria-label=${`Live ${name}`}>→ ${reading}</output>` : undefined, false, idle)}</div>`
  }
  protected playNote(note:number,velocity=1){
    if(this.running)emit(this,'instrument-note',{note,velocity})
  }
}
