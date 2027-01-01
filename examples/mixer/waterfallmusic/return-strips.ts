import { html, nothing } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { toggleButton } from '@waterfallsim/sdk/controls/toggle'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import {
  followReturns,
  mixKey,
  noReturns,
  sending,
  soloPath,
  type Bus,
  type ReturnOutput,
} from '@waterfallsim/studio/scene/mixer'
import { rackOrder } from '@waterfallsim/studio/scene/rack-edit'
import { returnSendTop } from '@waterfallsim/studio/scene/return-loop'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { auxKey } from '@waterfallsim/studio/scene/tape-design'
import { trackControls } from '@waterfallsim/studio/ui/channel-controls'
import type { PatchedStrip } from '@waterfallsim/studio/ui/mixer'
import type { StripSend } from '@waterfallsim/studio/ui/mix-strip'
import { unplugKey } from '@waterfallmusic/sdk/audio-routing'
import { stripHeading, stripTitles } from '@waterfallmusic/sdk/channel-title'
import type { DropRow } from '@waterfallmusic/sdk/dropdown'
import { audioLevel, audioPaths, audioRows } from '@waterfallmusic/sdk/midi-routing'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import {
  isReturnId,
  isStudioReturn,
  returnGraph,
  returnIds,
  studioReturns,
  type ReturnId,
  type ReturnMode,
} from '@waterfallmusic/sdk/returns'
import type { RouteChoice } from '@waterfallmusic/sdk/route-menu'
import '@waterfallmusic/sdk/route-menu'

// Returns A to D in the mixer. The shared console draws them. This file says
// what is on them: names, sends, outputs, and why one is silent.

/** What A and B are called on a send until they get a name. They always start with these effects. */
const usual: Partial<Record<ReturnId, string>> = { A: 'Echo', B: 'Reverb' }

/** Every send that a track or a return can have, in the order of the returns. */
export function sendsOf(project: MusicProject, from: Bus | ReturnId): StripSend[] {
  return project.returns.map((id): StripSend => {
    const label = project.returnLabel(id)
    const name = project.returnName(id) || usual[id]
    const about = { id, label, caption: name ? id + ' ' + name : id }
    const set = (db: number) => project.setSend(from, id, Number(db.toFixed(1)))
    if (isReturnId(from)) {
      const off = !project.sendEnabled(from, id)
      const enable = () => project.enableSend(from, id)
      return { ...about, max: returnSendTop, value: project.sendLevel(from, id), off, enable, set }
    }
    const blocked = project.canSend(from, id) ? undefined : label + ' plays into this track'
    const level = isStudioReturn(id)
      ? { param: mixKey(from, studioReturns[id]) }
      : { value: project.sendLevel(from, id), set }
    return { ...about, max: 6, ...level, ...(blocked ? { blocked } : {}) }
  })
}

/** Close only open sends. History groups the batch with the strip settings. */
function closeSends(
  project: MusicProject,
  sends: readonly (readonly [from: Bus | ReturnId, to: ReturnId])[],
) {
  project.batch(() => {
    for (const [from, to] of sends) if (project.sendLevel(from, to) > -60) project.setSend(from, to, -60)
  })
}

/** The mixer resets the settings of a strip. Its hosted effects and sends go in the same step of History. */
function resetStrip(project: MusicProject, bus: TrackId, closeAll: () => void) {
  project.batch(() => {
    project.takeInserts(bus)
    closeAll()
  })
}

/** Reset strip covers the sends to C and D too. Those to A and B are among its settings. */
export const resetSends = (project: MusicProject, bus: Bus) => () =>
  resetStrip(project, bus, () =>
    closeSends(
      project,
      project.returns.filter(id => !isStudioReturn(id)).map(id => [bus, id] as const),
    ),
  )

const soloed = (project: MusicProject, id: ReturnId, s: Settings) =>
  s[
    isStudioReturn(id) ? auxKey(studioReturns[id], 'Solo') : mixKey(project.returnChannel(id) as Bus, 'Solo')
  ] >= 0.5

/** Why the level of a track is shut. A soloed return shuts them all and still hears their sends. */
export function stripState(project: MusicProject, bus: Bus, s: Settings) {
  if (s[mixKey(bus, 'Mute')] >= 0.5) return 'Muted'
  if (!project.audible(bus, s) || project.returns.some(id => soloed(project, id, s))) return 'Other solo'
  return ''
}

/** Why nothing comes out of a return, or that only its effects do. */
export function returnState(
  project: MusicProject,
  id: ReturnId,
  s: Settings,
  sources?: ReadonlyMap<Bus, unknown>,
) {
  // A meter can still ask once after the return has gone.
  if (!project.returns.includes(id)) return ''
  const channel = project.returnChannel(id)
  const studio = isStudioReturn(id)
  const mute = studio ? auxKey(studioReturns[id], 'Mute') : mixKey(channel as Bus, 'Mute')
  const level = studio ? auxKey(studioReturns[id], 'Level') : mixKey(channel as Bus, 'Dry')
  if (s[mute] >= 0.5) return 'Muted'
  if (s[level] <= -60) return 'Level off'
  if (!soloed(project, id, s) && project.returns.some(other => soloed(project, other, s))) return 'Other solo'
  if (
    !studio &&
    !rackOrder(s, channel).length &&
    !project.inserts.order[channel]?.length &&
    !s.avenue?.[channel]
  )
    return 'No effects'
  const { audio } = project.tracks
  const solo = audio.some(bus => s[mixKey(bus, 'Solo')] >= 0.5)
  const selected = solo ? [...soloPath(s, project.submix).heard] : audio
  const graph = returnGraph(project.returnLanes)
  // An open dial can have no instrument behind it. Follow the paths once
  // from all selected strips and once from just those with an input.
  const fed = (strips: readonly Bus[]) => {
    if (graph === noReturns) return strips.some(bus => sending(s, project.sendModes, graph, bus, channel))
    return followReturns(
      s,
      project.sendModes,
      graph,
      project.submix,
      new Set(strips),
      (from, to) => !graph[to]?.to || graph[to]?.to === 'sends' || !project.reaches(to, from),
    ).has(channel)
  }
  if (!fed(selected)) return 'No open sends'
  const inputs = sources ?? project.audioInputSources()
  return fed(selected.filter(bus => inputs.has(bus))) ? 'Wet only' : 'No input'
}

/** Pre or Post for everything that is sent here, and where the return plays. */
function returnRouting(project: MusicProject, titles: ReadonlyMap<Bus, string>) {
  const controls = (id: ReturnId) => {
    const here = 'Return ' + id
    const current = project.returnOutput(id)
    const rows = (): DropRow[] => [
      { id: 'main', label: 'Main', level: audioLevel(project, 'Master') },
      { id: 'sends', label: 'Sends Only' },
      ...audioRows(project).map(row => ({
        ...row,
        blocked: project.canRouteReturn(id, row.id) ? undefined : 'Makes a loop · it feeds this return',
        level: audioLevel(project, row.id),
      })),
    ]
    const strip = current === 'main' || current === 'sends' ? undefined : current
    return html`<div slot="io" class="audio-routing" role="group" aria-label=${here + ' routing'}>
      <mixer-send-mode .label=${here} .mode=${project.returnMode(id)}
        @send-mode-change=${({ detail }: CustomEvent<ReturnMode>) => project.setReturnMode(id, detail)}></mixer-send-mode>
      <music-route-menu caption="Audio To" .label=${here + ' Audio To'} .rows=${rows} .value=${current}
        .text=${strip ? titles.get(strip)! : current === 'main' ? 'Main' : 'Sends Only'}
        .hint=${strip && stripHeading(project, strip, titles.get(strip))}
        @route-choose=${({ detail }: CustomEvent<RouteChoice>) =>
          project.routeReturn(id, detail.id as ReturnOutput | 'main')}></music-route-menu>
    </div>`
  }
  const dependencies = [...audioPaths(project), project.sendModes, ...titles.values()]
  return (id: ReturnId) => html`${guard([...dependencies, id], () => controls(id))}`
}

/** Buttons above the effects of a return: its own sends that are in use. */
function returnActions(project: MusicProject, id: ReturnId) {
  const enabled = project.returns.filter(to => project.sendEnabled(id, to))
  return html`<div class="audio-actions">
    ${enabled.map(to => unplugKey('Send ' + to, 'Disable Send ' + to, () => project.enableSend(id, to, false)))}
  </div>`
}

/** The returns for `sound-mixer`, by the channel that carries their effects. */
export function returnStrips(
  project: MusicProject,
  inputs = project.audioInputSources(),
  titles = stripTitles(project, inputs),
): Map<TrackId, PatchedStrip> {
  const routing = returnRouting(project, titles)
  return new Map(
    project.returns.map(id => {
      const senders = [...project.tracks.audio, ...project.returns]
      const open = senders.some(from => project.sendLevel(from, id) > -60)
      const all = senders.map(from => [from, id] as const)
      const strip: PatchedStrip = {
        name: 'Return ' + id,
        title: project.returnLabel(id),
        input: project.returnLabel(id),
        // The status also depends on routes, which no setting shows.
        summary: returnState(project, id, project.settings, inputs),
        letter: id,
        ownName: project.returnName(id),
        rename: name => project.renameReturn(id, name),
        sends: sendsOf(project, id),
        status: s => returnState(project, id, s, inputs),
        // A strip can draw once more after its return has gone.
        io: () => (project.returns.includes(id) ? routing(id) : nothing),
        routing: () => (project.returns.includes(id) ? returnActions(project, id) : nothing),
        dryStart: true,
        reset: () =>
          resetStrip(project, project.returnChannel(id), () =>
            closeSends(
              project,
              project.returns.map(to => [id, to] as const),
            ),
          ),
        ...(open ? { clearSends: () => closeSends(project, all) } : {}),
      }
      return [project.returnChannel(id), strip] as const
    }),
  )
}

/** Show or hide the returns, with + and − beside it. − takes the selected return, or else the last. */
export function returnControls(
  project: MusicProject,
  view: { shown: boolean; show: (on: boolean) => void; selected: TrackId; select: (id: TrackId) => void },
) {
  const { returns } = project
  const target = returns.find(id => project.returnChannel(id) === view.selected) ?? returns.at(-1)
  const add = () => {
    const id = project.addReturn()
    view.show(true)
    view.select(project.returnChannel(id))
  }
  return html`<span class="return-controls" role="group" aria-label="Returns">
    ${toggleButton({ text: 'Returns', label: 'Show returns', pressed: view.shown }, () => view.show(!view.shown))}
    ${trackControls(
      'return',
      returns.length,
      returnIds.length,
      target && project.returnLabel(target),
      project.canAddReturn ? add : undefined,
      () => {
        if (target) project.removeReturn(target)
      },
    )}
  </span>`
}
