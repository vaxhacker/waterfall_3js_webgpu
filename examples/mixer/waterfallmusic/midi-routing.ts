import { css, html } from 'lit'
import {
  channelHeading,
  channelPlayers,
  channelTitles,
  players,
  stripHeading,
  stripTitle,
  stripTitles,
} from '@waterfallmusic/sdk/channel-title'
import { generators } from '@waterfallmusic/sdk/generators/bank'
import { mixerBuses, mixKey, type MeterId, type MeterStage } from '@waterfallsim/studio/scene/mixer'
import { peakDb } from '@waterfallsim/studio/ui/visible-meter'
import { audioTrackLimit, type AudioDestination, type MusicProject } from '@waterfallmusic/sdk/project'
import { channelNumbers, type MidiFeed } from '@waterfallmusic/sdk/sequence'
import { TrackLevels, type MidiLevels } from '@waterfallmusic/sdk/midi-meter'
import type { DropLevel, DropRow } from '@waterfallmusic/sdk/dropdown'
import type { RouteChoice } from '@waterfallmusic/sdk/route-menu'
import '@waterfallmusic/sdk/route-menu'

/** What a view can measure for its menus. Without a reading a row has no meter. */
export interface MidiReadings {
  readonly levels?: ReturnType<MidiLevels['read']> | undefined
  /** Song position while it plays. */
  readonly position?: number | undefined
}
const velocity =
  (read: () => number | undefined): DropLevel =>
  () => {
    const value = read()
    return value === undefined ? undefined : [value / 127]
  }

/** The instruments hearing notes. Patterns and bypassed receivers leave the MIDI send open. */
export function listeners(project: MusicProject, n: number, chain = project.sequence.chainLayout(n)) {
  return players(project, n, chain, true).flatMap(({ title, bypassed }) => (bypassed ? [] : [title]))
}

export function audioLabel(project: MusicProject, n: number, titles?: ReturnType<typeof stripTitles>) {
  const bus = project.audioTo(n)
  return bus === 'off' ? 'No Output' : (titles?.get(bus) ?? stripTitle(project, bus))
}

/** The peak of an audio strip on the same scale as its meter. */
export function audioLevel(project: MusicProject, bus: MeterId, stage?: MeterStage): DropLevel {
  return () =>
    project.audio.enabled
      ? project.audio.meterLevels(bus, stage).map(peak => (peakDb(peak) + 60) / 66)
      : undefined
}

const loop = (stops: readonly number[] | undefined) =>
  stops && 'Makes a loop · ' + stops.map(n => 'CH ' + String(n).padStart(2, '0')).join(' → ')

// The strip's number tells two of the same name apart. MIDI 3 already has it.
const numbered = (i: number, title: string) => (/^(MIDI|Audio) \d+$/.test(title) ? title : i + '-' + title)
const px = (i: number) => 'PX ' + String(i).padStart(2, '0')

/** Describe the same lane that Pre FX and Post FX tap, including its own roll. */
function trackInput(sequence: MusicProject['sequence'], n: number, pianoRoll: boolean) {
  const { active, written, steps, placed, drawn } = sequence.sourceSummary(n, sequence.length)
  const maker = placed ? placed.find(id => !drawn.includes(id)) : !pianoRoll && active
  const title = maker ? generators[maker]?.title : undefined
  const detail = pianoRoll ? [title, 'Piano Roll'].filter(Boolean).join(' + ') : title
  return { detail, empty: !detail && !(steps && written) && !sequence.hearsInput(n) }
}

/** One set of names and connections per mixer render. A fader edit leaves
 * menus alone, but an open menu also depends on the other tracks' names,
 * empty patterns and all paths that could turn an option into a loop. */
export function mixerRoutes(project: MusicProject) {
  const { sequence, tracks } = project
  const read = channelPlayers(project)
  const titles = channelTitles(project, read)
  const strips = stripTitles(project, project.audioInputSources(), titles, read)
  const dependencies: unknown[] = [project, tracks, ...titles.values(), ...strips.values()]
  const routes = channelNumbers.map(n => {
    const { feed, to, pianoRoll } = sequence.routeSummary(n)
    const layers = sequence.layerChannels(n)
    dependencies.push(
      sequence.track(n).channel,
      feed?.source,
      feed?.stage,
      feed?.onStrip,
      to,
      layers.join(','),
    )
    if (tracks.midi.includes(n)) {
      const { detail, empty } = trackInput(sequence, n, pianoRoll)
      dependencies.push(detail, empty)
    }
    // Never hold on to a copy of the piano roll in a menu callback.
    return { feed, to, layers }
  })
  return { titles, strips, routes, dependencies, read }
}

type MixerRoutes = ReturnType<typeof mixerRoutes>

/** MIDI From: a channel or a PX track, then before or after its effects.
 * PX tracks layered onto this channel are on in the list. Picking one unplugs it. */
export function midiInput(
  project: MusicProject,
  n: number,
  label: string,
  edit: (action: () => void) => void,
  readings: () => MidiReadings = () => ({}),
  bank?: MixerRoutes,
) {
  const { sequence } = project
  const { feed } = bank?.routes[n - 1] ?? sequence.routeSummary(n)
  const channel = feed?.stage === 'channel' || feed?.stage === 'channel-pre'
  const value = feed ? (channel ? 'channel:' : 'track:') + feed.source : ''
  const layers = channelNumbers.filter(i =>
    (bank?.routes[i - 1]?.layers ?? sequence.layerChannels(i)).includes(n),
  )
  const tracks = new TrackLevels(sequence)
  const level = (kind: string | undefined, i: number, stage: 'pre' | 'post') =>
    velocity(() =>
      kind === 'track'
        ? tracks.read(i, stage, readings().position)
        : readings().levels?.[i - 1]?.[stage === 'pre' ? 'input' : 'output'],
    )
  const points = (): DropRow[] => {
    const [kind, source] = value.split(':')
    return [
      { id: 'pre', label: 'Pre FX', level: level(kind, Number(source), 'pre') },
      { id: 'post', label: 'Post FX', level: level(kind, Number(source), 'post') },
    ]
  }
  const rows = (): DropRow[] => {
    const { to } = sequence.routeSummary(n)
    const input = (source: number, stage: MidiFeed['stage']) =>
      loop(
        sequence.routeLoop(n, {
          ...(to && { to }),
          feed: { source, stage, onStrip: true },
        }),
      )
    const others = project.tracks.midi.filter(i => i !== n)
    const titles = channelTitles(project)
    return [
      { id: '', label: 'No Input' },
      ...others.map(i => ({
        id: 'channel:' + i,
        group: 'MIDI channels',
        label: numbered(i, titles.get(i)!),
        blocked: value === 'channel:' + i ? undefined : input(i, 'channel'),
        level: level('channel', i, 'post'),
      })),
      ...others.map(i => {
        const id = 'track:' + i
        const layered = value !== id && layers.includes(i)
        return {
          id,
          group: 'PX tracks',
          label: px(i),
          ...trackInput(sequence, i, sequence.routeSummary(i).pianoRoll),
          on: layered || undefined,
          blocked: value === id || layered ? undefined : input(i, 'post'),
          level: level('track', i, 'post'),
        }
      }),
    ]
  }
  const choose = ({ detail: { id, point } }: CustomEvent<RouteChoice>) =>
    edit(() => {
      const route = sequence.routing(n)
      const [kind, source] = id.split(':')
      const pre = point === 'pre'
      if (kind === 'track' && id !== value && layers.includes(Number(source))) {
        const track = Number(source)
        return sequence.setLayers(
          track,
          sequence.layerChannels(track).filter(i => i !== n),
        )
      }
      if (!source) delete route.feed
      else {
        const stage = kind === 'channel' ? (pre ? 'channel-pre' : 'channel') : pre ? 'pre' : 'post'
        route.feed =
          feed && id === value ? { ...feed, stage } : { source: Number(source), stage, onStrip: true }
      }
      sequence.setRouting(n, route)
    })
  const titles = bank?.titles ?? channelTitles(project)
  return html`<music-route-menu class="midi-from" ?data-tap=${!!feed} caption="MIDI From" .label=${label + ' MIDI From'}
    .text=${!feed ? 'No Input' : channel ? titles.get(feed.source)! : px(feed.source)}
    .hint=${[feed && channel && channelHeading(project, feed.source, titles.get(feed.source)), ...layers.map(px)].filter(Boolean).join(' + ')}
    .value=${value} .rows=${rows} .more=${layers.length} .points=${points} .pointLabel=${label + ' MIDI tap'}
    .point=${feed && (feed.stage === 'pre' || feed.stage === 'channel-pre' ? 'pre' : 'post')}
    @route-choose=${choose}></music-route-menu>`
}

// A channel can feed several instruments. Moving a receiver never clears its
// neighbours or changes the track sends or audio mix.
export function channelRouting(
  project: MusicProject,
  n: number,
  label: string,
  edit: (action: () => void) => void,
  chain = project.sequence.chainLayout(n),
  readings: () => MidiReadings = () => ({}),
  bank?: MixerRoutes,
) {
  const { sequence } = project
  const row = bank?.read(n)
  const attached = row?.chain === chain ? row.attached : players(project, n, chain)
  const names = attached.map(({ title, bypassed }) => title + (bypassed ? ' (bypassed)' : ''))
  const summary = attached.length
    ? attached[0]!.title + (attached.length > 1 ? ' +' + (attached.length - 1) : '')
    : 'Empty'
  const silent = attached.every(p => p.bypassed)
  const { to } = bank?.routes[n - 1] ?? sequence.routeSummary(n)
  // The instrument on the track decides what leaves it. Bypassing one never
  // turns Audio To into MIDI To, so the choice stays where it was made.
  return html`<button type="button" class="plays" ?data-off=${silent}
    aria-label=${label + (attached.length ? ' plays ' + names.join(', ') : ' is empty, no instrument')}
    title=${(names.join(' · ') || 'No instrument') + ' · Show devices'}
    @click=${(event: Event) =>
      event.currentTarget!.dispatchEvent(
        new CustomEvent('show-chain', { detail: n, bubbles: true, composed: true }),
      )}>${summary}</button>
  ${
    attached.length
      ? audioOutput(project, n, label, silent ? to : undefined, bank)
      : midiOutput(project, n, label, edit, readings, to, bank?.titles)
  }`
}

function midiOutput(
  project: MusicProject,
  n: number,
  label: string,
  edit: (action: () => void) => void,
  readings: () => MidiReadings,
  to: number | undefined,
  titles = channelTitles(project),
) {
  const { sequence } = project
  const rows = (): DropRow[] => {
    const titles = channelTitles(project)
    const { feed } = sequence.routeSummary(n)
    return [
      { id: '0', label: 'No Output' },
      ...project.tracks.midi
        .filter(i => i !== n)
        .map(i => ({
          id: String(i),
          group: 'MIDI channels',
          label: numbered(i, titles.get(i)!),
          blocked: i === to ? undefined : loop(sequence.routeLoop(n, { ...(feed && { feed }), to: i })),
          level: velocity(() => readings().levels?.[i - 1]?.input),
        })),
    ]
  }
  const choose = ({ detail: { id } }: CustomEvent<RouteChoice>) => {
    const next = Number(id)
    if (id !== '0' && !project.tracks.midi.includes(next)) return
    edit(() => {
      const route = sequence.routing(n)
      if (next) route.to = next
      else delete route.to
      sequence.setRouting(n, route)
    })
  }
  return html`<music-route-menu caption="MIDI To" .label=${label + ' MIDI To'} .rows=${rows}
    .value=${String(to ?? 0)} .text=${to ? titles.get(to)! : 'No Output'}
    .hint=${to ? channelHeading(project, to, titles.get(to)) : undefined}
    @route-choose=${choose}></music-route-menu>`
}

const add = '+'
function audioOutput(project: MusicProject, n: number, label: string, passing?: number, bank?: MixerRoutes) {
  const target = project.audioTo(n)
  const bus = target === 'off' ? undefined : target
  const rows = (): DropRow[] => {
    const { audio } = project.tracks
    return [
      { id: 'off', label: 'No Output' },
      ...audioRows(project).map(row => ({ ...row, level: audioLevel(project, row.id) })),
      {
        id: add,
        group: 'New',
        label: 'New audio track',
        blocked:
          audio.length < audioTrackLimit
            ? undefined
            : `${audio.length}/${audioTrackLimit} audio tracks in use`,
      },
    ]
  }
  return html`<music-route-menu caption="Audio To" .label=${label + ' Audio To'} .rows=${rows}
    .value=${target} .text=${audioLabel(project, n, bank?.strips)}
    .hint=${[bus && stripHeading(project, bus, bank?.strips.get(bus)), passing && 'While bypassed, notes go on to ' + channelHeading(project, passing, bank?.titles.get(passing))].filter(Boolean).join(' · ')}
    @route-choose=${({ detail: { id } }: CustomEvent<RouteChoice>) =>
      project.routeAudio(
        n,
        id === add ? project.addAudioTrack() : (id as AudioDestination),
      )}></music-route-menu>`
}

/** A route can become a loop while its menu is open. A and B store their
 * sends outside returnLanes. Only crossing Off changes the paths. */
export function audioPaths(project: MusicProject) {
  const { tracks, submix, stripFeeds, returnLanes, settings } = project
  const paths = tracks.audio.flatMap(bus => [
    settings[mixKey(bus, 'TapeA')] > -60,
    settings[mixKey(bus, 'TapeB')] > -60,
  ])
  return [project, tracks, submix, stripFeeds, returnLanes, ...paths]
}

// Lit compares each dependency on each guard. Compare the common routing
// and title list once per bank, then share its identity across the rows.
const menuState = new WeakMap<MusicProject, readonly unknown[]>()
export function audioMenuState(project: MusicProject, titles: ReturnType<typeof stripTitles>) {
  const next = [...audioPaths(project), ...titles.values()]
  const last = menuState.get(project)
  if (last && last.length === next.length && next.every((value, i) => value === last[i])) return last
  menuState.set(project, next)
  return next
}

/** Every audio track as a menu row, under the name its strip shows. */
export function audioRows(project: MusicProject) {
  const titles = stripTitles(project)
  return project.tracks.audio.map(id => ({
    id,
    group: 'Audio tracks',
    label: numbered(mixerBuses.findIndex(b => b.id === id) + 1, titles.get(id)!),
  }))
}

export const routingStyles = css`
  .plays {
    display: block;
    width: 100%;
    min-width: 0;
    min-height: 24px;
    padding: 1px 5px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: start;
    color: var(--drop-ink, #e2e9ea);
    background: var(--drop-field, #1b2124);
    border: 1px solid var(--drop-line, #0c1012);
    border-radius: 2px;
    box-shadow: none;
    font: 600 12px system-ui, sans-serif;
  }
  .plays[data-off] { font-weight: 400; }
  @media (pointer: coarse) {
    .plays { min-height: 32px; }
  }
`
