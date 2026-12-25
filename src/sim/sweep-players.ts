/**
 * The instruments that Synesthesia can play. Choosing one makes ordinary
 * sidechain links from the colors to its dials, so everything it does can be
 * seen and changed at the dials themselves.
 */
import { colorLane, isColorLane, octaves, type ColorLane } from './color-sweep'
import { kotoPitch } from './sankyoku-rhythm'
import { defaults, type Parameter, type RouteRange, type Settings } from './settings'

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
   * at rest, so that you hear the colors and nothing else. The levels are odd
   * ones that no scene has, which tells them from a level somebody set. */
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
    wake: { audioSteel: 63, audioSteelHits: 0 },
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
    hint: 'Each new color plucks a string, in the koto’s own tuning. Light bends it, and strong color is louder.',
    level: 'audioSankyoku',
    wake: {
      audioSankyoku: 63, audioSankyokuKotoPulses: 0, audioSankyokuShamisenPulses: 0, audioSankyokuFlutePulses: 0, audioSankyokuDrumPulses: 0,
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
    wake: { audioPanFord: 71, audioPanFordNotes: 0, audioPanFordHum: 0 },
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
    wake: { audioGrains: 52 },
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

  const ours = ({ to, from }: Link) => colored(s, to) && s.chainLanes[to] === from
  // Someone may have taken the note link off by hand, and left the others.
  const before = playerOf(s) ?? sweepPlayers.find(({ links }) => links.some(ours))
  if (before && before.id !== id) {
    for (const { to } of before.links.filter(ours)) {
      const others = routes[to]! & ~16
      if (others) routes[to] = others
      else delete routes[to]
      delete chainLanes[to]
      drop(routeAmounts, to)
      drop(routeRanges, to)
    }
    // Woken here, so it goes back to rest with its own rhythm in place.
    const woken = Object.keys(before.wake) as Parameter[]
    if (woken.every((key) => s[key] === before.wake[key]))
      for (const key of woken) Object.assign(patch, { [key]: key === before.level ? 0 : defaults[key] })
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
