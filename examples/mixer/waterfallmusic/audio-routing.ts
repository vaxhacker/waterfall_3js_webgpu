import type { DropRow } from '@waterfallmusic/sdk/dropdown'
import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { mixerBuses, type Bus, type StripTapStage } from '@waterfallsim/studio/scene/mixer'
import { deviceKeys, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { detectorLanes } from '@waterfallsim/studio/scene/scene-detectors'
import type { StripKeys } from '@waterfallsim/studio/ui/chain-lane'
import { players, stripHeading, stripTitles } from '@waterfallmusic/sdk/channel-title'
import { audioLevel, audioPaths, audioRows } from '@waterfallmusic/sdk/midi-routing'
import type { RouteChoice } from '@waterfallmusic/sdk/route-menu'
import '@waterfallmusic/sdk/route-menu'
import type { MusicProject } from '@waterfallmusic/sdk/project'

const stages = ['pre', 'post', 'mixer'] as const
const taps = ['Pre FX', 'Post FX', 'Post Mixer']
// Where each tap is measured. The last one is the strip's own meter.
const probes = { pre: 'Source', post: 'Channel', mixer: undefined } as const

// Share the same choices and write path across the device, window and Explorer.
export function glueKeys(project: MusicProject, track: TrackId): StripKeys {
  const titles = stripTitles(project)
  const choices = [
    ...project.keyDevices().map(({ id, title, channel, active }) => ({
      id,
      device: true,
      label:
        title +
        (channel ? ' · ' + project.sequence.channelLabel(channel).replace(/^CH /, 'MIDI ') : '') +
        (active ? '' : ' · bypassed'),
    })),
    ...project.tracks.audio
      .filter(id => id !== track)
      .map(id => ({ id, label: stripHeading(project, id, titles.get(id)) })),
  ]
  const field = deviceKeys(track).audioGlueSource
  return {
    choices,
    selected: project.sidechains[track],
    choose(source) {
      if (typeof source !== 'number') {
        const key = choices.find(row => row.id === source)
        if (key)
          project.batch(() => {
            if (project.settings[field] !== 0) project.tune({ [field]: 0 })
            project.setSidechain(track, key.id)
          })
        return
      }
      const step = detectorLanes.indexOf(source)
      if (step < 0) return
      project.batch(() => {
        project.setSidechain(track)
        if (project.settings[field] !== step) project.tune({ [field]: step })
      })
    },
  }
}

// Input is a tap. Redirecting a source is always done at its own output.
// Pass the name of what already plays into the strip, so an input without a tap can show it.
export function audioStripRouting(project: MusicProject) {
  // Meter refreshes run during playback. Reuse the menus across those ticks.
  // Each menu checks its possible routes only while it is open.
  const titles = stripTitles(project)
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
    </div>`
  }
  return (bus: Bus, source: boolean | string = false) =>
    html`${guard([...dependencies, bus, source], () => controls(bus, source))}`
}

/** Takes one connection of a strip out. The key names what it is connected to. */
export const unplugKey = (title: string, name: string, action: () => void) =>
  html`<button type="button" title=${name} aria-label=${name} @click=${action}>${title} ×</button>`

// Show direct connections in the selected channel's rack. These reach
// the strip independently of Audio From and can be unplugged individually.
export function audioStripActions(project: MusicProject, bus: Bus) {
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
        disconnect(stripHeading(project, id), () => project.routeStrip(id, 'main'), 'Return to Main · '),
      )}
    ${project.returns
      .filter(id => project.returnOutput(id) === bus)
      .map(id =>
        disconnect(project.returnLabel(id), () => project.routeReturn(id, 'main'), 'Return to Main · '),
      )}
  </div>`
}
