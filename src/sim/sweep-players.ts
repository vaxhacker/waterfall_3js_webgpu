/**
 * The instruments that Synesthesia can play. Choosing one makes ordinary
 * sidechain links from the colors to its dials, so everything it does can be
 * seen and changed at the dials themselves.
 */
import { colorLane, isColorLane, octaves, type ColorLane } from './color-sweep'
import { kotoPitch } from './sankyoku-rhythm'
import type { Parameter, RouteRange, Settings } from './settings'

interface Link {
  to: Parameter
  from: ColorLane
  amount: number
  /** Where the lowest and the highest note lie. */
  range?: readonly [low: number, high: number]
}
export interface SweepPlayer {
  id: string
  name: string
  hint: string
  level: Parameter
  /** Used only when the instrument was silent: a level, and its own rhythm
   * at rest, so that you hear the colors and nothing else. */
  wake: Partial<Settings>
  links: readonly Link[]
}

const { light, strength, note, change } = colorLane
export const sweepPlayers: readonly SweepPlayer[] = [
  {
    id: 'steel',
    name: 'Steel pan',
    hint: 'Each new color strikes a note. Light hardens the mallet, and strong color rings louder.',
    level: 'audioSteel',
    wake: { audioSteel: 62, audioSteelHits: 0 },
    links: [
      { to: 'audioSteelStrike', from: change, amount: 1 },
      { to: 'audioSteelNote', from: note, amount: 1, range: [0, octaves] },
      { to: 'audioSteelMallet', from: light, amount: .4 },
      { to: 'audioSteel', from: strength, amount: .25 },
    ],
  },
  {
    id: 'koto',
    name: 'Koto',
    hint: 'Each new color plucks one of thirteen strings. Light bends the string, and strong color is louder.',
    level: 'audioSankyoku',
    wake: {
      audioSankyoku: 62, audioSankyokuKotoPulses: 0, audioSankyokuShamisenPulses: 0, audioSankyokuFlutePulses: 0, audioSankyokuDrumPulses: 0,
    },
    links: [
      { to: 'audioSankyokuStrike', from: change, amount: 1 },
      // Five strings make an octave of a koto, so each color of the rainbow has its own.
      { to: 'audioSankyokuString', from: note, amount: 1, range: [1, 11] },
      { to: 'audioSankyokuPress', from: light, amount: .4 },
      { to: 'audioSankyoku', from: strength, amount: .25 },
    ],
  },
  {
    id: 'bass',
    name: 'Bass',
    hint: 'Each new color plays a deep note on PAN•FORD. Light adds overtones, and strong color is louder.',
    level: 'audioPanFord',
    wake: { audioPanFord: 70, audioPanFordNotes: 0, audioPanFordHum: 0 },
    links: [
      { to: 'audioPanFordStrike', from: change, amount: 1 },
      { to: 'audioPanFordRoot', from: note, amount: 1, range: [-12, 12] },
      { to: 'audioPanFordHarmonics', from: light, amount: .4 },
      { to: 'audioPanFord', from: strength, amount: .2 },
    ],
  },
  {
    id: 'grains',
    name: 'Water grains',
    hint: 'The sound of the water itself changes pitch with each color. Strong color is louder.',
    level: 'audioGrains',
    wake: { audioGrains: 40 },
    links: [
      { to: 'audioPitch', from: note, amount: 1, range: [-12, 12] },
      { to: 'audioPlayhead', from: light, amount: .4 },
      { to: 'audioGrains', from: strength, amount: .3 },
    ],
  },
]

type Routing = Pick<Settings, 'routes' | 'chainLanes'>
/** Whether a color moves this setting. */
export const colored = (s: Routing, key: Parameter) => !!((s.routes[key] ?? 0) & 16) && isColorLane(s.chainLanes[key] ?? 0)
/** The settings that follow one of the colors, for the labels in the window. */
export const followersOf = (s: Routing, lane: ColorLane) =>
  (Object.keys(s.chainLanes) as Parameter[]).filter((key) => s.chainLanes[key] === lane && (s.routes[key] ?? 0) & 16)

/** The instrument that has its notes from the colors. */
export const playerOf = (s: Routing) => sweepPlayers.find(({ links }) => {
  const melody = links.find(({ from }) => from === note)!.to
  return colored(s, melody) && s.chainLanes[melody] === note
})

/** The pitch in Hz that a note of the wheel has on the instrument that plays.
 * A koto keeps to its own tuning. */
export function pitchOf(s: Settings, steps: number) {
  if (playerOf(s)?.id !== 'koto') return s.audioRoot * 2 ** (steps / 12)
  return kotoPitch(s.audioRoot, s.audioSankyokuTuning, Math.round(1 + 10 * steps / octaves))
}

/** What changes when another instrument plays, or none. The one before it
 * loses its color links, and falls silent if this window had woken it. Links
 * to other settings stay. */
export function choosePlayer(s: Settings, id: string | undefined): Partial<Settings> {
  const routes = { ...s.routes }, chainLanes = { ...s.chainLanes }
  const routeAmounts = { ...s.routeAmounts }, routeRanges = { ...s.routeRanges }
  const patch: Partial<Settings> = {}
  const drop = <T>(map: Partial<Record<Parameter, Partial<Record<number, T>>>>, key: Parameter) => {
    const { 16: _gone, ...rest } = map[key] ?? {}
    if (Object.keys(rest).length) map[key] = rest as Partial<Record<number, T>>
    else delete map[key]
  }

  const before = playerOf(s)
  if (before && before.id !== id) {
    for (const { to } of before.links) {
      if (!colored(s, to)) continue
      const others = routes[to]! & ~16
      if (others) routes[to] = others
      else delete routes[to]
      delete chainLanes[to]
      drop(routeAmounts, to)
      drop(routeRanges, to)
    }
    if (Object.entries(before.wake).every(([key, value]) => s[key as Parameter] === value)) Object.assign(patch, { [before.level]: 0 })
  }

  const next = sweepPlayers.find((player) => player.id === id)
  if (next) {
    for (const { to, from, amount, range } of next.links) {
      // A strike and its note are what was asked for. The rest is a bonus,
      // and never takes the place of a link somebody made.
      const melody = from === note || from === change
      if (!melody && (s.routes[to] ?? 0) & 16 && !colored(s, to)) continue
      routes[to] = (routes[to] ?? 0) | 16
      chainLanes[to] = from
      routeAmounts[to] = { ...routeAmounts[to], 16: amount }
      drop(routeRanges, to)
      if (range) routeRanges[to] = { ...routeRanges[to], 16: { min: range[0], max: range[1], scale: 1, curve: 1 } satisfies RouteRange }
    }
    if (!s[next.level]) Object.assign(patch, next.wake)
  }
  return { ...patch, routes, chainLanes, routeAmounts, routeRanges }
}
