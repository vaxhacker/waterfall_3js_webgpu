import type { DropRow } from '@waterfallmusic/sdk/dropdown'
import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { ref } from 'lit/directives/ref.js'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import { mixerBuses, type Bus, type StripTapStage } from '@waterfallsim/studio/scene/mixer'
import { players, stripHeading, stripTitles } from '@waterfallmusic/sdk/channel-title'
import { audioLevel, audioPaths, audioRows } from '@waterfallmusic/sdk/midi-routing'
import {
  fourOccupant,
  fourRoutes,
  onFourRoutes,
  routeFour,
  type FourInput,
} from '@waterfallmusic/sdk/four-routing'
import type { MusicRouteMenu, RouteChoice } from '@waterfallmusic/sdk/route-menu'
import '@waterfallmusic/sdk/route-menu'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { devices } from '@waterfallmusic/sdk/constellation/bank'
import { keyLoops } from '@waterfallmusic/sdk/sidechain-input'

const stages = ['pre', 'post', 'mixer'] as const
const taps = ['Pre FX', 'Post FX', 'Post Mixer']
// Where each tap is measured. The last one is the strip's own meter.
const probes = { pre: 'Source', post: 'Channel', mixer: undefined } as const

export function tapeLabel(bus: FourInput, lane: number) {
  return !lane ? 'Off' : bus === 'Master' ? 'Tracks 1/2' : `Track ${lane}`
}

// Both the mixer and Explorer show the same unavailable inputs and their owners.
export function tapeOptions(project: MusicProject, bus: FourInput, routes = fourRoutes(project)): DropRow[] {
  const stereo = bus === 'Master'
  let names: ReadonlyMap<Bus, string> | undefined
  const items: DropRow[] = [{ id: '0', label: tapeLabel(bus, 0) }]
  for (const lane of stereo ? [1] : [1, 2, 3, 4]) {
    const owner = fourOccupant(routes, bus, lane)
    if (owner && owner !== 'Master') names ??= stripTitles(project)
    items.push({
      id: String(lane),
      label: tapeLabel(bus, lane),
      detail: stereo ? 'Four · stereo' : 'Four · mono',
      blocked: owner && 'In use by ' + (owner === 'Master' ? 'Main' : names?.get(owner)),
    })
  }
  return items
}

// A tap can change with the song stopped, between mixer renders.
function tapeTo(project: MusicProject, bus: FourInput, here: string) {
  const track = project.trackId(bus)
  let release: (() => void) | undefined
  const attach = (el?: Element) => {
    release?.()
    if (!el) return
    const menu = el as MusicRouteMenu
    const refresh = () => {
      const routes = fourRoutes(project)
      const lane = routes.get(bus)
      menu.value = String(lane ?? 0)
      menu.text = tapeLabel(bus, lane ?? 0)
      // Recheck occupancy in an already open dropdown on any other strip.
      menu.rows = () => tapeOptions(project, bus, routes)
      menu.style.setProperty('--drop-ink', lane ? '#ff9cc6' : '')
    }
    refresh()
    release = onFourRoutes(project, refresh)
  }
  const choose = ({ detail }: CustomEvent<RouteChoice>) => {
    if (project.trackId(bus) !== track || (bus !== 'Master' && !project.tracks.audio.includes(bus))) return
    routeFour(project, bus, Number(detail.id))
  }
  return html`<music-route-menu ${ref(attach)} caption="Tape To" .label=${`${here} Tape To`}
    hint="Waterfall Four · post-mixer copy" style="--drop-lit:#ff9cc6"
    @route-choose=${choose}></music-route-menu>`
}

export function masterTapeTo(project: MusicProject) {
  return html`${guard([project, project.trackId('Master')], () => tapeTo(project, 'Master', 'Main'))}`
}

/** What an effect can listen to, with the level of each strip as it reaches the effect. */
export function sidechainRows(project: MusicProject, strip: TrackId): DropRow[] {
  return [
    { id: '', label: 'Self', level: audioLevel(project, strip) },
    ...audioRows(project)
      .filter(row => row.id !== strip)
      .map(row => ({
        ...row,
        blocked: keyLoops(project, strip, row.id) && 'Makes a loop · this strip plays into it',
        level: audioLevel(project, row.id, probes.pre),
      })),
  ]
}
/** The menu on an effect that can listen to another strip. `uid` is its rack address or the ID
 * of a copy. */
export function sidechainFrom(project: MusicProject, uid: string) {
  const slot = project.effectSlot(uid)
  const device = slot && devices['module' in slot ? slot.module : uid]
  if (!slot?.strip || !device?.sidechain) return
  const { strip, sidechain } = slot
  const title = sidechain && stripTitles(project).get(sidechain)
  return html`<music-route-menu ?data-tap=${!!sidechain} caption="Sidechain" .label=${device.title + ' Sidechain'}
    .rows=${() => sidechainRows(project, strip)} .value=${sidechain ?? ''} .text=${title ?? 'Self'}
    .hint=${sidechain ? stripHeading(project, sidechain, title) : undefined}
    @route-choose=${({ detail: { id } }: CustomEvent<RouteChoice>) =>
      project.listenWith(uid, id ? (id as Bus) : undefined)}></music-route-menu>`
}

// Input is a tap. Redirecting a source is always done at its own output.
// Pass the name of what already plays into the strip, so an input without a tap can show it.
export function audioStripRouting(project: MusicProject, titles = stripTitles(project)) {
  // Reuse the menus across edits that leave the routing alone.
  // Each menu checks its possible routes only while it is open.
  const dependencies = [...audioPaths(project), ...titles.values()]
  const controls = (bus: Bus, source: boolean | string) => {
    const here = project.audioLabel(bus)
    const feed = project.stripFeeds[bus]
    const current = project.submix[bus] ?? 'main'
    const own = source ? (source === true ? 'Track' : source) : 'No Input'
    const strips = () => audioRows(project).filter(row => row.id !== bus)
    const from = (): DropRow[] => [
      { id: '', label: 'No Input' },
      ...strips().map(row => ({
        ...row,
        blocked:
          feed?.bus === row.id
            ? undefined
            : project.submix[row.id] === bus
              ? 'Already plays into this strip'
              : !project.canListen(bus, row.id)
                ? 'Makes a loop · this strip feeds it'
                : undefined,
        level: audioLevel(project, row.id, probes.post),
      })),
    ]
    const points = (): DropRow[] =>
      stages.map((id, i) => ({
        id,
        label: taps[i]!,
        level: feed && audioLevel(project, feed.bus, probes[id]),
      }))
    const to = (): DropRow[] => [
      { id: 'main', label: 'Main', level: audioLevel(project, 'Master') },
      { id: 'sends', label: 'Sends Only' },
      ...strips().map(row => ({
        ...row,
        blocked:
          current === row.id || project.canRouteStrip(bus, row.id)
            ? undefined
            : project.stripFeeds[row.id]?.bus === bus
              ? 'Already listens to this strip'
              : 'Makes a loop · it feeds this strip',
        level: audioLevel(project, row.id),
      })),
    ]
    const listen = ({ detail: { id, point } }: CustomEvent<RouteChoice>) => {
      const stage = point as StripTapStage | undefined
      project.listenTo(bus, id ? (id as Bus) : undefined, stage)
    }
    return html`<div slot="io" class="audio-routing" role="group" aria-label=${here + ' routing'}>
      <music-route-menu class="source" ?data-tap=${!!feed} caption="Audio From" .label=${here + ' Audio From'} .rows=${from}
        .value=${feed?.bus ?? ''} .text=${feed ? titles.get(feed.bus)! : own}
        .hint=${feed ? stripHeading(project, feed.bus, titles.get(feed.bus)) : undefined}
        .points=${points} .pointLabel=${here + ' tap'} .point=${feed?.stage}
        @route-choose=${listen}></music-route-menu>
      <music-route-menu caption="Audio To" .label=${here + ' Audio To'} .rows=${to} .value=${current}
        .text=${current === 'main' ? 'Main' : current === 'sends' ? 'Sends Only' : titles.get(current)!}
        .hint=${current === 'main' || current === 'sends' ? undefined : stripHeading(project, current, titles.get(current))}
        @route-choose=${({ detail }: CustomEvent<RouteChoice>) =>
          project.routeStrip(bus, detail.id as Bus | 'main' | 'sends')}></music-route-menu>
      ${tapeTo(project, bus, here)}
    </div>`
  }
  return (bus: Bus, source: boolean | string = false) =>
    html`${guard([...dependencies, bus, source, project.trackId(bus)], () => controls(bus, source))}`
}

/** Takes one connection of a strip out. The key names what it is connected to. */
export const unplugKey = (title: string, name: string, action: () => void) =>
  html`<button type="button" title=${name} aria-label=${name} @click=${action}>${title} ×</button>`

// Show direct connections in the selected channel's rack. These reach
// the strip independently of Audio From and can be unplugged individually.
export function audioStripActions(project: MusicProject, bus: Bus, titles?: ReadonlyMap<Bus, string>) {
  const disconnect = (title: string, action: () => void, verb = 'Disconnect ') =>
    unplugKey(title, verb + title, action)
  return html`<div class="audio-actions">
    ${project.tracks.midi
      .filter(n => project.audioTo(n) === bus)
      .map(n => {
        const devices = players(project, n).flatMap(d => (d.bypassed ? [] : [d.title]))
        return devices.length
          ? disconnect(
              project.sequence.channelLabel(n).replace(/^CH /, 'MIDI ') + ' · ' + devices.join(' + '),
              () => project.routeAudio(n, 'off'),
            )
          : null
      })}
    ${mixerBuses
      .filter(({ id }) => project.submix[id] === bus)
      .map(({ id }) =>
        disconnect(
          stripHeading(project, id, titles?.get(id)),
          () => project.routeStrip(id, 'main'),
          'Return to Main · ',
        ),
      )}
    ${project.returns
      .filter(id => project.returnOutput(id) === bus)
      .map(id =>
        disconnect(project.returnLabel(id), () => project.routeReturn(id, 'main'), 'Return to Main · '),
      )}
  </div>`
}
