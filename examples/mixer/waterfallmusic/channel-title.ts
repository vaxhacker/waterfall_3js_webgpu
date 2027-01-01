import { generators } from '@waterfallmusic/sdk/generators/bank'
import { mixerBuses, type Bus } from '@waterfallsim/studio/scene/mixer'
import { devices, outputChannel, type Id } from '@waterfallmusic/sdk/constellation/bank'
import { chainDevice } from '@waterfallmusic/sdk/devices/bank'
import type { AudioDestination, MusicProject } from '@waterfallmusic/sdk/project'
import { channelNumbers, patternSlots } from '@waterfallmusic/sdk/sequence'

// The name of every channel, in one place. A name the user typed is the only one
// that is saved. The others follow what is on the track and are never written to a song.

const gates = mixerBuses.filter(b => b.id !== 'Wf33')

export function patterns(project: MusicProject, n: number) {
  return project.placements.on(n, 'instrument').map(({ key }) => {
    const id = key.slice('constellation:'.length)
    return { title: devices[id]!.title, bypassed: !project.constellation[id]?.on }
  })
}

/** Every instrument on a track, whether or not it is bypassed. */
export function players(
  project: MusicProject,
  n: number,
  chain = project.sequence.chainLayout(n),
  notesOnly = false,
  assigned = gates.filter(b => project.channel(b.id) === n),
) {
  const on = (title: string) => ({ title, bypassed: false })
  const rack = project.constellation
  return [
    ...chain.order.flatMap(id => {
      const d = chainDevice(id)
      return d?.render && d.kind !== 'effect'
        ? [{ title: d.title, bypassed: chain.bypassed.includes(id) }]
        : []
    }),
    ...project.constellationReceivers(n).map(({ id, title }) => ({ title, bypassed: !rack[id]!.on })),
    ...(notesOnly ? [] : patterns(project, n)),
    ...(project.receiver.channel === n ? [on('WF-33')] : []),
    ...(project.sampler.routing.channel === n ? [on('Sampler')] : []),
    ...assigned.map(b => on(b.name + ' gate')),
  ]
}

interface ChannelPlayers {
  chain: ReturnType<MusicProject['sequence']['chainLayout']>
  attached: ReturnType<typeof players>
}

/** Share one scan of gate assignments and one player list per channel across
 * the headings, menus and audio strip names of a single render. */
export function channelPlayers(project: MusicProject) {
  const assigned = new Map<number, typeof gates>()
  for (const gate of gates) {
    const n = project.channel(gate.id)
    if (!n) continue
    const group = assigned.get(n) ?? []
    group.push(gate)
    assigned.set(n, group)
  }
  const read = (n: number) => {
    const chain = project.sequence.chainLayout(n)
    return { chain, attached: players(project, n, chain, false, assigned.get(n) ?? []) }
  }
  const rows: ChannelPlayers[] = []
  return (n: number) => (rows[n] ??= read(n))
}

/** What a track plays: its first instrument, else what makes its notes. */
function plays(project: MusicProject, row: ChannelPlayers, lanes: readonly number[]) {
  const { sequence } = project
  const { chain, attached } = row
  const [instrument] = attached
  if (instrument) return instrument.title
  const maker = chain.order.map(id => chainDevice(id)).find(d => d?.kind === 'generator')
  if (maker) return maker.title
  let pattern = false
  for (const lane of lanes) {
    const { placed, active, steps } = sequence.sourceSummary(lane)
    const id = placed?.[0]
    if (id) return generators[id]!.title
    pattern ||= !!active || (steps && patternSlots.some(slot => sequence.occupied(lane, slot)))
  }
  return pattern ? 'PX-24XXL' : undefined
}

/** Keep typed names as they are. Number a default that is already taken. */
function distinct<T>(rows: readonly (readonly [key: T, typed: string, fallback: string])[]) {
  const taken = new Set(rows.map(([, typed]) => typed))
  return new Map(
    rows.map(([key, typed, fallback]) => {
      if (typed) return [key, typed]
      let title = fallback
      for (let i = 2; taken.has(title); i++) title = fallback + ' ' + i
      taken.add(title)
      return [key, title]
    }),
  )
}

/** The name of every MIDI channel: the user's own, what it plays, or MIDI 1. */
export function channelTitles(
  project: MusicProject,
  read = channelPlayers(project),
): ReadonlyMap<number, string> {
  const listed = project.tracks.midi
  const lanes = new Map<number, number[]>()
  for (const lane of channelNumbers) {
    const { channel } = project.sequence.track(lane)
    const group = lanes.get(channel) ?? []
    group.push(lane)
    lanes.set(channel, group)
  }
  return distinct(
    [...listed, ...channelNumbers.filter(n => !listed.includes(n))].map(n => {
      const name = project.sequence.channelName(n)
      return [n, name, name || (plays(project, read(n), lanes.get(n) ?? []) ?? 'MIDI ' + n)] as const
    }),
  )
}
export const channelTitle = (project: MusicProject, n: number) => channelTitles(project).get(n)!

/** The name of every audio strip: the user's own, the MIDI tracks that play into it,
 * or Audio 1. A bypassed instrument still belongs to its strip. */
export function stripTitles(
  project: MusicProject,
  inputs = project.audioInputSources(),
  titles?: ReadonlyMap<number, string>,
  read = channelPlayers(project),
): ReadonlyMap<Bus, string> {
  const channels = titles ?? channelTitles(project, read)
  const feeding = new Map<AudioDestination, Set<string>>()
  const add = (bus: AudioDestination, n: number) =>
    feeding.set(bus, (feeding.get(bus) ?? new Set()).add(channels.get(n)!))
  for (const [bus, sources] of inputs) for (const { channel } of sources) if (channel) add(bus, channel)
  for (const n of project.tracks.midi) if (read(n).attached.some(p => p.bypassed)) add(project.audioTo(n), n)
  return distinct(
    mixerBuses.map(({ id }, i) => {
      const [first = 'Audio ' + (i + 1), second, ...more] = feeding.get(id) ?? []
      const both = second ? first + ' + ' + second + (more.length ? ' +' + more.length : '') : first
      // Two names when a strip has room for them.
      const names = second && both.length > 16 ? first + ' +' + (more.length + 1) : both
      return [id, project.audioName(i + 1), names] as const
    }),
  )
}
export const stripTitle = (project: MusicProject, bus: Bus) => stripTitles(project).get(bus)!
/** The output strip of a Constellation instrument, or null when it has none. */
export function deviceOutput(project: MusicProject, n: number) {
  const bus = project.destination(n)
  return bus ? { bus, title: stripTitle(project, bus) } : null
}
/** What every editor of a Constellation device says about the strips: their
 * names, and the one that an instrument plays into. */
export function deviceStrips(project: MusicProject, id: Id) {
  const slot = project.constellation[id]
  const channel = slot ? outputChannel(id, slot, project.placements.channel(id)) : 0
  let titles: ReadonlyMap<Bus, string> | undefined
  return {
    // Without a track an instrument plays into a strip of its own.
    output: channel ? deviceOutput(project, channel) : undefined,
    stripName: (bus: Bus) => {
      titles ??= stripTitles(project)
      return titles.get(bus)!
    },
  }
}

// A title such as MIDI 2 already says which channel it is.
const located = (place: string, title: string) =>
  /^(MIDI|Audio) \d+$/.test(title) ? title : place + ' · ' + title
const two = (n: number) => String(n).padStart(2, '0')
/** The number and name of a channel, for a heading away from its strip. */
export const channelHeading = (project: MusicProject, n: number, title = channelTitle(project, n)) =>
  located('CH ' + two(n), title)
export const stripHeading = (project: MusicProject, bus: Bus, title = stripTitle(project, bus)) =>
  located('Audio ' + two(mixerBuses.findIndex(b => b.id === bus) + 1), title)
