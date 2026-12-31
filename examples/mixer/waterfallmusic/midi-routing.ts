import { css, html, nothing } from 'lit'
import {
  channelHeading,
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
import type { MidiOutput } from '@waterfallmusic/sdk/midi-output'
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
export function listeners(project: MusicProject, n: number, chain = project.sequence.chain(n)) {
  return players(project, n, chain, true).flatMap(({ title, bypassed }) => (bypassed ? [] : [title]))
}

export function audioLabel(project: MusicProject, n: number) {
  const bus = project.audioTo(n)
  return bus === 'off' ? 'No Output' : stripTitle(project, bus)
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

/** MIDI From: a channel or a PX track, then before or after its effects.
 * PX tracks layered onto this channel are on in the list. Picking one unplugs it. */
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
  const layers = channelNumbers.filter(i => sequence.layerChannels(i).includes(n))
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
    const route = sequence.routing(n)
    delete route.take
    const input = (source: number, stage: MidiFeed['stage']) =>
      loop(
        sequence.routeLoop(n, {
          ...route,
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
          detail: pattern(i),
          on: layered || undefined,
          empty: !pattern(i) && !sequence.steps(i).some(step => step.velocity),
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
  const titles = channelTitles(project)
  return html`<music-route-menu class="midi-from" ?data-tap=${!!feed} caption="MIDI From" .label=${label + ' MIDI From'}
    .text=${!feed ? 'No Input' : channel ? titles.get(feed.source)! : px(feed.source)}
    .hint=${[feed && channel && channelHeading(project, feed.source, titles.get(feed.source)), ...layers.map(px)].filter(Boolean).join(' + ')}
    .value=${value} .rows=${rows} .more=${layers.length} .points=${points} .pointLabel=${label + ' MIDI tap'}
    .point=${feed && (feed.stage === 'pre' || feed.stage === 'channel-pre' ? 'pre' : 'post')}
    @route-choose=${choose}></music-route-menu>`
}

const portRow = 'port:'
/** The row that asks the browser for MIDI outputs. It never asks by itself. */
const findPorts = 'find'
/** The hardware outputs as rows of MIDI To. The desk has one of them open at a
 * time, so while another track plays into it the others have to wait. */
function hardwareRows(project: MusicProject, n: number, out: MidiOutput): DropRow[] {
  const group = 'Hardware'
  const ports = out.ports()
  if (!ports.length) return [{ id: findPorts, group, label: 'MIDI hardware…', blocked: out.pending }]
  const other = out.describe().armed.find(i => i !== n)
  const open = ports.find(({ id }) => id === out.selected)
  return ports.map(({ id, name }) => ({
    id: portRow + id,
    group,
    label: name,
    blocked:
      other && open && id !== open.id
        ? channelHeading(project, other) + ' plays into ' + open.name
        : undefined,
  }))
}
// The one open request belongs to the strip which made it, even if its
// menu was redrawn while the browser waited for permission or for a port.
const opening = new WeakMap<MidiOutput, { channel: number }>()
async function playInto(
  project: MusicProject,
  out: MidiOutput,
  n: number,
  row: string,
  commit: () => void,
) {
  const request = { channel: n }
  const track = project.trackId(n)
  const { to } = project.sequence.routing(n)
  opening.set(out, request)
  // Undo and scripts can change the destination without going through leavePort.
  const current = () =>
    opening.get(out) === request &&
    project.tracks.midi.includes(n) &&
    project.trackId(n) === track &&
    project.sequence.routing(n).to === to
  let port = row.slice(portRow.length)
  try {
    if (row === findPorts) {
      await out.connect()
      if (!current() || out.error || !out.hasAccess) return
      const ports = out.ports()
      if (!ports.length) throw Error('No MIDI output found.')
      if (ports.length > 1) return
      port = ports[0]!.id
    }
    if (out.selected !== port) await out.select(port)
    if (!current() || out.selected !== port) return
    out.arm(n, true)
    // Clear the old send in this turn, before another edit can replace it.
    if (current() && out.describe().armed.includes(n)) commit()
  } finally {
    if (opening.get(out) === request) {
      opening.delete(out)
      // A deleted track may have lent its channel number to a new one.
      if (out.selected === port && !out.describe().armed.length) void out.select()
    }
  }
}
/** Take a track off the hardware. The last one lets go of the port. */
function leavePort(out: MidiOutput, n: number) {
  if (opening.get(out)?.channel === n) {
    opening.delete(out)
    if (out.pending) void out.select()
  }
  const { armed, connected } = out.describe()
  // What went wrong with the hardware is over once another target is chosen.
  if (out.error && !connected) return out.disconnect()
  if (!armed.includes(n)) return
  out.arm(n, false)
  if (!out.describe().armed.length) void out.select()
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
  out?: MidiOutput,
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
  ${attached.length ? audioOutput(project, n, label, silent ? to : undefined) : nothing}${
    // A track that already plays hardware keeps the choice when it gets an instrument.
    !attached.length || out?.describe().armed.includes(n)
      ? midiOutput(project, n, label, edit, readings, out)
      : nothing
  }`
}

function midiOutput(
  project: MusicProject,
  n: number,
  label: string,
  edit: (action: () => void) => void,
  readings: () => MidiReadings,
  out?: MidiOutput,
) {
  const { sequence } = project
  const { to } = sequence.routing(n)
  const port = out?.describe().armed.includes(n)
    ? out.ports().find(({ id }) => id === out.selected)
    : undefined
  const titles = channelTitles(project)
  const rows = (): DropRow[] => {
    const titles = channelTitles(project)
    const route = sequence.routing(n)
    delete route.take
    const reselect = !!out && opening.get(out)?.channel === n
    return [
      { id: '0', label: 'No Output', reselect },
      ...project.tracks.midi
        .filter(i => i !== n)
        .map(i => ({
          id: String(i),
          reselect,
          group: 'MIDI channels',
          label: numbered(i, titles.get(i)!),
          blocked: i === to ? undefined : loop(sequence.routeLoop(n, { ...route, to: i })),
          level: velocity(() => readings().levels?.[i - 1]?.input),
        })),
      ...(out ? hardwareRows(project, n, out) : []),
    ]
  }
  const choose = async ({ detail: { id } }: CustomEvent<RouteChoice>) => {
    const next = Number(id)
    const commit = () =>
      edit(() => {
        const route = sequence.routing(n)
        if (next) route.to = next
        else delete route.to
        sequence.setRouting(n, route)
      })
    try {
      if (Number.isNaN(next)) {
        if (out) await playInto(project, out, n, id, commit)
      } else {
        if (out) leavePort(out, n)
        commit()
      }
    } catch (error) {
      edit(() => {
        throw error
      })
    }
  }
  return html`<music-route-menu caption="MIDI To" .label=${label + ' MIDI To'} .rows=${rows}
    .value=${port ? portRow + port.id : String(to ?? 0)} .text=${port?.name ?? (to ? titles.get(to)! : 'No Output')}
    .hint=${to && !port ? channelHeading(project, to, titles.get(to)) : undefined}
    @route-choose=${choose}></music-route-menu>`
}

const add = '+'
function audioOutput(project: MusicProject, n: number, label: string, passing?: number) {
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
    .value=${target} .text=${audioLabel(project, n)}
    .hint=${[bus && stripHeading(project, bus), passing && 'While bypassed, notes go on to ' + channelHeading(project, passing)].filter(Boolean).join(' · ')}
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
