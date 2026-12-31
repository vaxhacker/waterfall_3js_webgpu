import { html, nothing } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { toggleButton } from '@waterfallsim/sdk/controls/toggle'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import { mixKey, type Bus, type ReturnOutput, type SendMode } from '@waterfallsim/studio/scene/mixer'
import { rackOrder } from '@waterfallsim/studio/scene/rack-edit'
import { returnSendTop } from '@waterfallsim/studio/scene/return-loop'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { auxKey } from '@waterfallsim/studio/scene/tape-design'
import { trackControls } from '@waterfallsim/studio/ui/channel-controls'
import type { PatchedStrip } from '@waterfallsim/studio/ui/mixer'
import type { StripSend } from '@waterfallsim/studio/ui/mix-strip'
import { stripHeading, stripTitles } from '@waterfallmusic/sdk/channel-title'
import type { DropRow } from '@waterfallmusic/sdk/dropdown'
import { audioLevel, audioPaths, audioRows } from '@waterfallmusic/sdk/midi-routing'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { isStudioReturn, returnIds, studioReturns, type ReturnId } from '@waterfallmusic/sdk/returns'
import type { RouteChoice } from '@waterfallmusic/sdk/route-menu'
import '@waterfallmusic/sdk/route-menu'

// Returns A to D in the mixer. The shared console draws them. This file says
// what is on them: names, sends, outputs, and why one is silent.

const isLetter = (from: Bus | ReturnId): from is ReturnId => returnIds.some(id => id === from)
/** What A and B are called on a send until they get a name. They always start with these effects. */
const usual: Partial<Record<ReturnId, string>> = { A: 'Echo', B: 'Reverb' }

/** Every send that a track or a return can have, in the order of the returns. */
export function sendsOf(project: MusicProject, from: Bus | ReturnId): StripSend[] {
  return project.returns.map((id): StripSend => {
    const label = project.returnLabel(id)
    const name = project.returnName(id) || usual[id]
    const about = { id, label, caption: name ? id + ' ' + name : id }
    const set = (db: number) => project.setSend(from, id, Number(db.toFixed(1)))
    if (isLetter(from)) {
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

/** Close these sends and return a way back. It skips every track or return that has gone since. */
function closeSends(
  project: MusicProject,
  sends: readonly (readonly [from: Bus | ReturnId, to: ReturnId])[],
) {
  const open = sends
    .map(([from, to]) => ({ from, to, db: project.sendLevel(from, to), owners: owners(project, from, to) }))
    .filter(({ db }) => db > -60)
  project.batch(() => {
    for (const { from, to } of open) project.setSend(from, to, -60)
  })
  if (!open.length) return
  return () =>
    project.batch(() => {
      for (const { from, to, db, owners: was } of open) {
        const here =
          project.returns.includes(to) &&
          (isLetter(from)
            ? project.returns.includes(from) && project.sendEnabled(from, to)
            : project.tracks.audio.includes(from))
        const same = here && owners(project, from, to) === was
        if (same && project.sendLevel(from, to) === -60 && project.canSend(from, to))
          project.setSend(from, to, db)
      }
    })
}
const owners = (project: MusicProject, ...slots: (Bus | ReturnId)[]) =>
  slots.map(slot => project.trackId(slot)).join()

/** Studio restores the native rack. Keep hosted effects and send edits
 * together in the same strip undo, including on returns. */
function resetStrip(project: MusicProject, bus: TrackId, sends: () => (() => void) | undefined) {
  const effects = project.inserts.order[bus]?.length ? project.takeInserts(bus) : undefined
  const levels = sends()
  if (!effects && !levels) return
  return () =>
    project.batch(() => {
      effects?.()
      levels?.()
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
export function returnState(project: MusicProject, id: ReturnId, s: Settings) {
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
  const pre = project.returnMode(id) === 'pre'
  const db = (bus: Bus) => (studio ? s[mixKey(bus, studioReturns[id])] : project.sendLevel(bus, id))
  const open = project.tracks.audio.filter(
    bus => db(bus) > -60 && (project.audible(bus, s) || (pre && project.audible(bus, s, false))),
  )
  const fed = project.returns.some(from => from !== id && project.sendLevel(from, id) > -60)
  if (!open.length && !fed) return 'No open sends'
  const inputs = project.audioInputSources()
  return fed || open.some(bus => inputs.get(bus)?.length) ? 'Wet only' : 'No input'
}

/** Pre or Post for everything that is sent here, and where the return plays. */
function returnRouting(project: MusicProject) {
  const titles = stripTitles(project)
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
        @send-mode-change=${({ detail }: CustomEvent<SendMode>) => project.setReturnMode(id, detail)}></mixer-send-mode>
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

/** Buttons above the effects of a return: its own sends that are in use, and the last routing edit. */
function returnActions(project: MusicProject, id: ReturnId) {
  const enabled = project.returns.filter(to => project.sendEnabled(id, to))
  return html`<div class="audio-actions">
    ${enabled.map(to => {
      const label = 'Disable Send ' + to
      return html`<button type="button" title=${label} aria-label=${label}
        @click=${() => project.enableSend(id, to, false)}>Send ${to} ×</button>`
    })}
    ${project.canUndoSubmix ? html`<button type="button" @click=${() => project.undoSubmix()}>Undo strip routing</button>` : nothing}
  </div>`
}

/** The returns for `sound-mixer`, by the channel that carries their effects. */
export function returnStrips(project: MusicProject): Map<TrackId, PatchedStrip> {
  const routing = returnRouting(project)
  return new Map(
    project.returns.map(id => {
      // Even A and B need to check both ends again on Undo.
      const senders = [...project.tracks.audio, ...project.returns]
      const open = senders.some(from => project.sendLevel(from, id) > -60)
      const all = senders.map(from => [from, id] as const)
      const strip: PatchedStrip = {
        name: 'Return ' + id,
        title: project.returnLabel(id),
        input: project.returnLabel(id),
        // The status also depends on routes, which no setting shows.
        summary: returnState(project, id, project.settings),
        letter: id,
        ownName: project.returnName(id),
        rename: name => project.renameReturn(id, name),
        sends: sendsOf(project, id),
        status: s => returnState(project, id, s),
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
        ...(open ? { clearSends: () => closeSends(project, all) ?? (() => {}) } : {}),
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
