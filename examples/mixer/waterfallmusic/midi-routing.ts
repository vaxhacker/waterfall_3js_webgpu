import { css, html } from 'lit'
import {
  channelHeading,
  channelTitles,
  players,
  stripHeading,
  stripTitle,
  stripTitles,
} from '@waterfallmusic/sdk/channel-title'
import { generators } from '@waterfallmusic/sdk/generators/bank'
import { mixerBuses, type Bus, type MeterId, type MeterStage } from '@waterfallsim/studio/scene/mixer'
import { peakDb } from '@waterfallsim/studio/ui/visible-meter'
import { audioTrackLimit, type AudioDestination, type MusicProject } from '@waterfallmusic/sdk/project'
import { channelNumbers, type MidiFeed } from '@waterfallmusic/sdk/sequence'
import { TrackLevels, type MidiLevels } from '@waterfallmusic/sdk/midi-meter'
import type { RouteChoice, RouteLevel, RouteRow } from '@waterfallmusic/sdk/route-menu'
import '@waterfallmusic/sdk/route-menu'

/** What a view can measure for its menus. Without a reading a row has no meter. */
export interface MidiReadings {
  readonly levels?: ReturnType<MidiLevels['read']> | undefined
  /** Song position while it plays. */
  readonly position?: number | undefined
}
const velocity =
  (read: () => number | undefined): RouteLevel =>
  () => {
    const value = read()
    return value === undefined ? undefined : [value / 127]
  }

/** The instruments that sound. A bypassed one stays on its track and is left out. */
export function listeners(project: MusicProject, n: number, chain = project.sequence.chain(n)) {
  return players(project, n, chain).flatMap(({ title, bypassed }) => (bypassed ? [] : [title]))
}

export function audioLabel(project: MusicProject, n: number) {
  const bus = project.audioTo(n)
  return bus === 'source' ? 'Legacy output' : bus === 'off' ? 'No Output' : stripTitle(project, bus)
}

/** The peak of an audio strip on the same scale as its meter. */
export function audioLevel(project: MusicProject, bus: MeterId, stage?: MeterStage): RouteLevel {
  return () =>
    project.audio.enabled
      ? project.audio.meterLevels(bus, stage).map(peak => (peakDb(peak) + 60) / 66)
      : undefined
}

const loop = (stops: readonly number[] | undefined) =>
  stops && 'Makes a loop · ' + stops.map(n => 'CH ' + String(n).padStart(2, '0')).join(' → ')

// The name on the strip comes first. Its number tells two alike apart.
const named = <T>(row: T, title: string, place: string) => ({
  ...row,
  label: title,
  detail: /^(MIDI|Audio) \d+$/.test(title) ? undefined : place,
})
const channelRow = (i: number, titles: ReadonlyMap<number, string>) =>
  named({}, titles.get(i)!, 'CH ' + String(i).padStart(2, '0'))
const px = (i: number) => 'PX ' + String(i).padStart(2, '0')

/** MIDI From: a channel or a PX track, then before or after its effects.
 * PX tracks layered onto this channel are listed under it and can be unplugged. */
export function midiInput(
  project: MusicProject,
  n: number,
  label: string,
  edit: (action: () => void) => void,
  readings: () => MidiReadings = () => ({}),
) {
  const { sequence } = project
  const { feed } = sequence.routing(n)
  const channel = feed?.stage === 'channel' || feed?.stage === 'channel-pre'
  const value = feed ? (channel ? 'channel:' : 'track:') + feed.source : ''
  const pattern = (i: number) => {
    const { active } = sequence.generator(i)
    return active ? generators[active]?.title : undefined
  }
  const rows = (): RouteRow[] => {
    const route = sequence.routing(n)
    delete route.take
    const tracks = new TrackLevels(sequence)
    const input = (source: number, stage: MidiFeed['stage']) =>
      loop(
        sequence.routeLoop(n, {
          ...route,
          feed: { source, stage, monitor: 'auto', armed: false, onStrip: true },
        }),
      )
    const points = (before: RouteLevel, after: RouteLevel) => [
      { id: 'pre', label: 'Pre FX', level: before },
      { id: 'post', label: 'Post FX', level: after },
    ]
    const others = project.tracks.midi.filter(i => i !== n)
    const titles = channelTitles(project)
    return [
      { id: '', label: 'No Input' },
      ...others.map(i => {
        const after = velocity(() => readings().levels?.[i - 1]?.output)
        return {
          id: 'channel:' + i,
          group: 'MIDI channels',
          ...channelRow(i, titles),
          blocked: value === 'channel:' + i ? undefined : input(i, 'channel'),
          level: after,
          points: points(
            velocity(() => readings().levels?.[i - 1]?.input),
            after,
          ),
        }
      }),
      ...others.map(i => {
        const read = (stage: 'pre' | 'post') => velocity(() => tracks.read(i, stage, readings().position))
        return {
          id: 'track:' + i,
          group: 'PX tracks',
          label: px(i),
          detail: pattern(i),
          blocked: value === 'track:' + i ? undefined : input(i, 'post'),
          level: read('post'),
          points: points(read('pre'), read('post')),
        }
      }),
    ]
  }
  const choose = ({ detail: { id, point } }: CustomEvent<RouteChoice>) =>
    edit(() => {
      const route = sequence.routing(n)
      const [kind, source] = id.split(':')
      const pre = point === 'pre'
      if (!source) delete route.feed
      else {
        const stage = kind === 'channel' ? (pre ? 'channel-pre' : 'channel') : pre ? 'pre' : 'post'
        route.feed =
          feed && id === value
            ? { ...feed, stage }
            : {
                source: Number(source),
                stage,
                monitor: feed?.monitor ?? 'auto',
                armed: feed?.armed ?? false,
                onStrip: true,
              }
      }
      sequence.setRouting(n, route)
    })
  const titles = channelTitles(project)
  const layers = channelNumbers.filter(i => sequence.layerChannels(i).includes(n))
  return html`<music-route-menu class="midi-from" ?data-tap=${!!feed} caption="MIDI From" .label=${label + ' MIDI From'}
    .text=${!feed ? 'No Input' : channel ? titles.get(feed.source)! : px(feed.source)}
    .hint=${feed && channel ? channelHeading(project, feed.source, titles.get(feed.source)) : undefined}
    .value=${value} .rows=${rows} usual="post" .pointLabel=${label + ' MIDI tap'}
    .point=${feed && (feed.stage === 'pre' || feed.stage === 'channel-pre' ? 'pre' : 'post')}
    .pointText=${feed && (feed.stage === 'pre' || feed.stage === 'channel-pre' ? 'Pre FX' : 'Post FX')}
    .links=${layers.map(i => ({
      id: String(i),
      label: px(i),
      hint: `Remove layer ${px(i)}${pattern(i) ? ' · ' + pattern(i) : ''} from ${label}`,
    }))}
    @route-choose=${choose}
    @route-unplug=${({ detail }: CustomEvent<string>) =>
      edit(() =>
        sequence.setLayers(
          Number(detail),
          sequence.layerChannels(Number(detail)).filter(i => i !== n),
        ),
      )}></music-route-menu>`
}

// A channel can feed several instruments. Moving a receiver never clears its
// neighbours or changes the track sends, audio mix or external port grants.
export function channelRouting(
  project: MusicProject,
  n: number,
  label: string,
  edit: (action: () => void) => void,
  chain = project.sequence.chain(n),
  readings: () => MidiReadings = () => ({}),
) {
  const { sequence } = project
  const attached = players(project, n, chain)
  const names = attached.map(({ title, bypassed }) => title + (bypassed ? ' (bypassed)' : ''))
  const summary = attached.length
    ? attached[0]!.title + (attached.length > 1 ? ' +' + (attached.length - 1) : '')
    : 'Empty'
  const silent = attached.every(p => p.bypassed)
  const { to } = sequence.routing(n)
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
      ? audioOutput(project, n, label, silent ? to : undefined)
      : midiOutput(project, n, label, edit, readings)
  }`
}

function midiOutput(
  project: MusicProject,
  n: number,
  label: string,
  edit: (action: () => void) => void,
  readings: () => MidiReadings,
) {
  const { sequence } = project
  const { to } = sequence.routing(n)
  const titles = channelTitles(project)
  const rows = (): RouteRow[] => {
    const titles = channelTitles(project)
    const route = sequence.routing(n)
    delete route.take
    return [
      { id: '0', label: 'No Output' },
      ...project.tracks.midi
        .filter(i => i !== n)
        .map(i => ({
          id: String(i),
          group: 'MIDI channels',
          ...channelRow(i, titles),
          blocked: i === to ? undefined : loop(sequence.routeLoop(n, { ...route, to: i })),
          level: velocity(() => readings().levels?.[i - 1]?.input),
        })),
    ]
  }
  return html`<music-route-menu caption="MIDI To" .label=${label + ' MIDI To'} .rows=${rows}
    .value=${String(to ?? 0)} .text=${to ? titles.get(to)! : 'No Output'}
    .hint=${to ? channelHeading(project, to, titles.get(to)) : undefined}
    @route-choose=${({ detail }: CustomEvent<RouteChoice>) =>
      edit(() => {
        const route = sequence.routing(n)
        const next = Number(detail.id)
        if (next) route.to = next
        else delete route.to
        sequence.setRouting(n, route)
      })}></music-route-menu>`
}

const add = '+'
function audioOutput(project: MusicProject, n: number, label: string, passing?: number) {
  const target = project.audioTo(n)
  const bus = target === 'source' || target === 'off' ? undefined : target
  const rows = (): RouteRow[] => {
    const { audio } = project.tracks
    return [
      ...(target === 'source' ? [{ id: 'source', label: 'Legacy output' }] : []),
      { id: 'off', label: 'No Output' },
      ...audioRows(project).map(row => ({ ...row, level: audioLevel(project, row.id) })),
      {
        id: add,
        label: '+ Add audio track',
        blocked:
          audio.length < audioTrackLimit
            ? undefined
            : `${audio.length}/${audioTrackLimit} audio tracks in use`,
      },
    ]
  }
  return html`<music-route-menu caption="Audio To" .label=${label + ' Audio To'} .rows=${rows}
    .value=${target} .text=${audioLabel(project, n)}
    .hint=${[bus && stripHeading(project, bus), passing && 'While bypassed, notes go on to ' + channelHeading(project, passing)].filter(Boolean).join(' · ')}
    @route-choose=${({ detail: { id } }: CustomEvent<RouteChoice>) =>
      project.routeAudio(
        n,
        id === add ? project.addAudioTrack() : (id as AudioDestination),
      )}></music-route-menu>`
}

type Inputs = ReturnType<MusicProject['audioInputSources']>
const stripNumber = (id: Bus) =>
  'Audio ' + String(mixerBuses.findIndex(b => b.id === id) + 1).padStart(2, '0')
/** Every audio track as a menu row, under the name its strip shows. */
export function audioRows(project: MusicProject) {
  const titles = stripTitles(project)
  return project.tracks.audio.map(id =>
    named({ id, group: 'Audio tracks' }, titles.get(id)!, stripNumber(id)),
  )
}

export const routingStyles = css`
  .plays {
    display: block;
    width: 100%;
    min-width: 0;
    min-height: 26px;
    padding: 2px 5px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: start;
    color: var(--route-ink, #e0e8ef);
    background: var(--route-field, #122027);
    border: 1px solid var(--route-line, #4b5c65);
    border-radius: 3px;
    box-shadow: none;
    font: 700 11px var(--route-font, system-ui, sans-serif);
  }
  .plays[data-off] { font-weight: 400; }
  @media (pointer: coarse) {
    .plays { min-height: 32px; }
  }
`
