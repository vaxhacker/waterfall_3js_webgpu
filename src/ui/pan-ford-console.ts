import { figures, tails } from '../sim/pan-ford-design'
import { controls, type Parameter, type Settings } from '../sim/settings'
import type { Field } from './fields'

/** An amount. The ones reached for first are big. */
interface KnobCell { kind: 'knob'; key: Parameter; big?: boolean; hint?: string }
/** Two states side by side. */
interface KeysCell { kind: 'keys'; key: Parameter; options: readonly string[]; hint?: string }
/** Many states, one step at a time. */
interface StepCell { kind: 'step'; key: Parameter; options: readonly string[] }
/** Something outside the bass that can play a note. */
interface StrikeCell { kind: 'strike'; key: 'audioPanFordStrike' }
/** Ends every echo that still rings. */
interface StopCell { kind: 'stop' }
export type Cell = KnobCell | KeysCell | StepCell | StrikeCell | StopCell | { kind: 'clock' }

const big = (key: Parameter): Cell => ({ kind: 'knob', key, big: true })
const knob = (key: Parameter, hint?: string): Cell => ({ kind: 'knob', key, ...(hint ? { hint } : {}) })

/** The whole instrument in the order you would use it. Small controls stand
 * two to a column, beside the big ones of their group. */
export const groups: readonly { name: string; cells: readonly Cell[] }[] = [
  { name: 'Notes', cells: [
    big('audioPanFordRoot'),
    knob('audioPanFordBars'), knob('audioPanFordNotes'),
    { kind: 'step', key: 'audioPanFordInterval', options: figures.map(({ name }) => name) }, { kind: 'clock' },
    knob('audioPanFordEntry'), { kind: 'strike', key: 'audioPanFordStrike' },
    knob('audioPanFordRest'), knob('audioPanFordLate'),
  ] },
  { name: 'Tone', cells: [big('audioPanFordDepth'), big('audioPanFordHarmonics'), big('audioPanFordLength'), knob('audioPanFordTouch')] },
  { name: 'Movement', cells: [knob('audioPanFordPulse'), knob('audioPanFordRate'), knob('audioPanFordDrift'), knob('audioPanFordHum')] },
  { name: 'Echo', cells: [
    big('audioPanFordTailDecay'),
    knob('audioPanFordSpace'), knob('audioPanFordEcho'),
    knob('audioPanFordDamp'), { kind: 'keys', key: 'audioPanFordTail', options: tails },
    { kind: 'keys', key: 'audioPanFordSync', options: ['Seconds', 'Beats'] }, { kind: 'stop' },
    knob('audioPanFordTime'), knob('audioPanFordBeats'),
  ] },
  { name: 'Output', cells: [
    big('audioPanFord'),
  ] },

]

/** The name of a setting without the words its group already says. */
export function nameOf(key: Parameter) {
  const name = controls[key][0].replace(/^PAN•FORD (echo )?/, '')
  return name[0]!.toUpperCase() + name.slice(1)
}

/** Whether a setting changes the sound as things stand. */
export function applies(key: Parameter, s: Settings) {
  const spring = s.audioPanFordTail >= .5, beats = s.audioPanFordSync >= .5
  switch (key) {
    case 'audioPanFordSync': return spring
    case 'audioPanFordBeats': return spring && beats
    case 'audioPanFordTime': return spring && !beats
    default: return true
  }
}

/** Why PAN•FORD dims a part of its echo, if it does. */
export function echoIdle(key: Field, s?: Settings) {
  if (!s || applies(key as Parameter, s)) return
  return s.audioPanFordTail < .5 ? `Echo type is ${tails[0]}` : `Echo repeat timing is ${s.audioPanFordSync < .5 ? 'Seconds' : 'Beats'}`
}
