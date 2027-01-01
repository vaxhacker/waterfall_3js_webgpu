import { figures, tails } from '@waterfallsim/studio/scene/pan-ford-design'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import type { Field } from '@waterfallsim/studio/ui/fields'

/** An amount. The ones reached for first are big. */
interface KnobCell { kind: 'knob'; key: Parameter; big?: boolean; hint?: string }
/** Two states side by side. */
interface KeysCell { kind: 'keys'; key: Parameter; options: readonly string[]; hint?: string }
/** Many states, one step at a time. */
interface StepCell { kind: 'step'; key: Parameter; options: readonly string[] }
/** Ends every echo that still rings. */
interface StopCell { kind: 'stop' }
/** Mute and Solo share one place. */
interface LampsCell { kind: 'lamps'; lamps: readonly { key: Parameter; hint: string }[] }
export type Cell = KnobCell | KeysCell | StepCell | StopCell | LampsCell

const big = (key: Parameter): Cell => ({ kind: 'knob', key, big: true })
const knob = (key: Parameter, hint?: string): Cell => ({ kind: 'knob', key, ...(hint ? { hint } : {}) })

/** The whole instrument in the order you would use it. Small controls stand
 * two to a column, beside the big ones of their group. */
export const groups: readonly { name: string; cells: readonly Cell[] }[] = [
  { name: 'Notes', cells: [
    big('audioPanFordRoot'),
    knob('audioPanFordBars'), knob('audioPanFordNotes'),
    { kind: 'step', key: 'audioPanFordInterval', options: figures.map(({ name }) => name) },
    knob('audioPanFordEntry'),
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
    knob('audioMixPanFordDry', 'Set the level of the bass in the whole mix, after its effects. The echo follows.'),
    { kind: 'lamps', lamps: [
      { key: 'audioMixPanFordMute', hint: 'Silence PAN•FORD.' }, { key: 'audioMixPanFordSolo', hint: 'Hear only PAN•FORD.' },
    ] },
    knob('audioMixPanFordTapeA', 'Feed the bass into the shared echo, Return A in the Mixer. −60 dB sends nothing.'),
    knob('audioMixPanFordTapeB', 'Feed the bass into the shared reverb, Return B in the Mixer. −60 dB sends nothing.'),
  ] },
]

// The Music track owns the output strip. In Notes the MIDI part owns the
// phrase too. Keep its transpose, pulse and instrument level on one rail.
const song = groups.filter(group => group.name !== 'Output')
export const songGroups: typeof groups = song.map(group => group.name === 'Movement'
  ? { ...group, cells: [...group.cells, big('audioPanFord')] } : group)
export const playedGroups: typeof groups = [
  { name: 'Voice', cells: [big('audioPanFordRoot'), knob('audioPanFordPulse'), knob('audioPanFordRate'), big('audioPanFord')] },
  ...song.filter(group => group.name === 'Tone' || group.name === 'Echo'),
]

const short: Partial<Record<Parameter, string>> = {
  audioMixPanFordDry: 'Fader', audioMixPanFordTapeA: 'Send A', audioMixPanFordTapeB: 'Send B',
  audioMixPanFordMute: 'Mute', audioMixPanFordSolo: 'Solo',
}
/** The name of a setting without the words its group already says. */
export function nameOf(key: Parameter) {
  const name = short[key] ?? controls[key][0].replace(/^PAN•FORD (echo )?/, '')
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

/** Short dial legends. Search, routing and accessible names use the full name. */
export const caption: Partial<Record<Parameter, string>> = {
  audioPanFordBars: 'Loop length', audioPanFordNotes: 'Notes', audioPanFordRest: 'End rest',
  audioPanFordLate: 'Delay', audioPanFordHum: 'Hum', audioPanFordEcho: 'Echo notes',
}
