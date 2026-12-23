import type { PropertyDeclarations } from 'lit'
import type { Parameter } from '../sim/settings'
import type { VoiceReading } from '../sim/voice'
import { SettingsPanel, emit } from './fields'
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
  protected playNote(note:number,velocity=1){
    if(this.running)emit(this,'instrument-note',{note,velocity})
  }
}
