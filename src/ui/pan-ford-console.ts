import { figures, tails } from '../sim/pan-ford-design'
import type { Parameter, Settings } from '../sim/settings'
import { beats, fader, fading, gates, partials, places, repeats, rings, slide, swell, wave } from './control-sketches'
import { latheKnob } from './lathe-knob'
import type { PaintFace } from './setting-face'

/** A setting drawn as a knob or a small graph. */
interface FaceCell { kind: 'face'; key: Parameter; label: string; paint: PaintFace; round?: boolean; axis?: 'x' | 'y' }
/** Two to four states side by side. */
interface KeysCell { kind: 'keys'; key: Parameter; label: string; options: readonly string[]; values: readonly number[] }
/** Many states, one step at a time. */
interface WheelCell { kind: 'wheel'; key: Parameter; label: string; options: readonly string[] }
export type Cell = FaceCell | KeysCell | WheelCell
export interface Page { name: string; cells: readonly Cell[] }

const knob = latheKnob()
const dial = (key: Parameter, label: string): Cell => ({ kind: 'face', key, label, paint: knob, round: true })
const graph = (key: Parameter, label: string, paint: PaintFace, axis: 'x' | 'y' = 'x'): Cell => ({ kind: 'face', key, label, paint, axis })
const keys = (key: Parameter, label: string, options: readonly string[], values = options.map((_, i) => i)): Cell =>
  ({ kind: 'keys', key, label, options, values })

const spring = (s: Settings) => s.audioPanFordTail >= .5
const synced = (s: Settings) => s.audioPanFordSync >= .5
const decay = (s: Settings) => graph('audioPanFordTailDecay', 'Decay', fading(share => 3.6 / (.6 + 5 * share), spring(s)))
const damping = (s: Settings) => graph('audioPanFordDamp', 'Damping', fading(share => .6 + 4.5 * share, spring(s)), 'y')

/** The quick keys for the phrase on the closed console. */
export const phraseKeys = keys('audioPanFordBars', 'Phrase', ['12', '24', '32'], [12, 24, 32]) as KeysCell

export const groups = ['Generator', 'Synthesis', 'Movement', 'Tail'] as const
export type Group = (typeof groups)[number]

/** Every control of the instrument. A group opens on its first page. Change
 * the sound here: the console lays out up to four cells to a page by itself. */
export function pagesOf(group: Group, s: Settings): readonly Page[] {
  switch (group) {
    case 'Generator': return [
      { name: 'Phrase', cells: [
        graph('audioPanFordBars', 'Phrase', places(8, (i, { share }) => i <= share * 7.99)),
        dial('audioPanFordRoot', 'Root'),
        graph('audioTempo', 'Tempo', beats),
        { kind: 'wheel', key: 'audioPanFordInterval', label: 'Figure', options: figures.map(({ name }) => name) },
      ] },
      { name: 'Timing', cells: [
        graph('audioPanFordNotes', 'Pace', places(8, (i, { value }) => i < value)),
        graph('audioPanFordEntry', 'First note', places(8, (i, { share }) => i === Math.min(7, Math.floor(share * 8)), '#ffac62')),
        graph('audioPanFordRest', 'Silence', gates(true)),
        graph('audioPanFordLate', 'Late', slide),
      ] },
    ]
    case 'Synthesis': return [{ name: 'Tone', cells: [
      graph('audioPanFordHarmonics', 'Harmonics', partials, 'y'),
      dial('audioPanFordDepth', 'Depth'),
      graph('audioPanFordTouch', 'Touch', swell(false), 'y'),
      graph('audioPanFordLength', 'Length', gates(false)),
    ] }]
    case 'Movement': return [{ name: 'Movement', cells: [
      graph('audioPanFordPulse', 'Pulse', wave('height'), 'y'),
      graph('audioPanFordRate', 'Rate', wave('speed')),
      dial('audioPanFordDrift', 'Drift'),
      graph('audioPanFordHum', 'Hum', rings, 'y'),
    ] }]
    case 'Tail': return [
      { name: 'Body', cells: [
        graph('audioPanFordEcho', 'Echoes', places(8, (i, { share }) => i < Math.round(share * 8))),
        dial('audioPanFordSpace', 'Space'),
        decay(s),
        keys('audioPanFordTail', 'Body', tails),
      ] },
      spring(s) ? { name: 'Returns', cells: [
        keys('audioPanFordSync', 'Return', ['Free', 'Beats']),
        synced(s) ? graph('audioPanFordBeats', 'Every', repeats) : graph('audioPanFordTime', 'Every', repeats),
        damping(s),
        decay(s),
      ] } : { name: 'Color', cells: [damping(s), decay(s)] },
    ]
  }
}

export const channelPages: readonly Page[] = [
  { name: 'Channel', cells: [graph('audioPanFord', 'Level', fader), graph('audioMixPanFordDry', 'Fader', fader)] },
  { name: 'Sends', cells: [graph('audioMixPanFordTapeA', 'Send A', fader), graph('audioMixPanFordTapeB', 'Send B', fader)] },
]

/** The group and page that hold a setting. */
export function pageOf(key: string, s: Settings): readonly [Group | 'Mixer', string] | undefined {
  for (const group of groups) {
    const page = pagesOf(group, s).find(({ cells }) => cells.some(cell => cell.key === key))
    if (page) return [group, page.name]
  }
  const page = channelPages.find(({ cells }) => cells.some(cell => cell.key === key))
  return page && ['Mixer', page.name]
}
