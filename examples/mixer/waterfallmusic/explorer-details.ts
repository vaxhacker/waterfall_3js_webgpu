// The selected control owns its editor. Everything here describes that control
// or follows another address in this same song, without opening another app.
import { laneOf, parseKey } from '@waterfallmusic/sdk/chain-place'
import { destinations, devices as rackDevices } from '@waterfallmusic/sdk/constellation/bank'
import { original } from '@waterfallmusic/sdk/explorer-collections'
import { envelopeAddress, envelopeColor } from '@waterfallmusic/sdk/envelope-sources'
import { envelopeAt } from '@waterfallmusic/sdk/explorer-envelopes'
import { controlText, type SongControl, muted as songMuted } from '@waterfallmusic/sdk/explorer-controls'
import { type SongNode, songRow, songTrail } from '@waterfallmusic/sdk/explorer-nodes'
import { type MidiControl, midiControls } from '@waterfallmusic/sdk/midi-effects'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { modulatorTitle } from '@waterfallmusic/sdk/track-devices'
import { sourceLabel } from '@waterfallsim/sdk/input/names'
import type { Routes } from '@waterfallsim/studio/controls/bindings'
import type { Devices } from '@waterfallsim/studio/controls/devices'
import { isEnvelope } from '@waterfallsim/studio/scene/envelope-lanes'
import type { Channel, Parameter } from '@waterfallsim/studio/scene/settings'
import { contributing } from '@waterfallsim/studio/scene/signal-mix'
import { advice } from '@waterfallsim/studio/ui/advice'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { icon } from '@waterfallsim/studio/ui/icons'
import { display, signalName } from '@waterfallsim/studio/ui/input-routing'
import { lfoColors } from '@waterfallsim/studio/ui/parameter-routes'
import { inactiveSetting } from '@waterfallsim/studio/ui/setting-availability'
import { movedBy, moversOf } from '@waterfallsim/studio/ui/setting-facts'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { css, html, LitElement, nothing } from 'lit'
import { styleMap } from 'lit/directives/style-map.js'

interface DetailActions {
  follow(id: string): void
  edit(control: SongControl): void
  /** A song baseline, even if only automation changed. */
  origin?: string | undefined
  restore?: (() => void) | undefined
  amount?: ((bit: number) => void) | undefined
  devices?: Devices | undefined
}

export const detailsStyles = css`
  .song-details {
    display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; min-width: 0;
    margin-block-start: 10px; font-size: var(--ui-detail); overflow-wrap: anywhere;
  }
  .song-details :is(p, dl, dd, ul, h4) { margin: 0; }
  .song-details :is(dt, h4, small) { color: var(--ui-muted); font-size: inherit; }
  .song-details p { line-height: 1.5; text-wrap: pretty; }
  .song-details dl {
    display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 3px 10px; font-variant-numeric: tabular-nums;
  }
  .song-details dd { text-align: end; }
  .song-details [data-value=live] { color: var(--aqua); }
  .song-details ul { display: grid; gap: 6px; padding: 0; list-style: none; }
  .song-details li, .song-details .near {
    display: flex; align-items: center; flex-wrap: wrap; gap: 5px; min-width: 0;
  }
  .song-details button { white-space: normal; padding: 5px 8px; min-width: 0; text-align: start; }
  .song-details .source {
    display: grid; gap: 3px; flex: 1 1 130px; min-width: 0; padding: 6px 9px;
    border-inline-start: 3px solid var(--signal, var(--aqua));
  }
  .song-details button.restore { display: inline-flex; align-items: center; gap: 6px; }
  .song-details button.restore svg { flex: none; }
  @media (pointer: coarse) { .song-details button { min-height: 40px; } }
`

// Poll only the readout. Replacing the tree or editor on a clock tick
// would drop a drag, an open amount popover or a keyboard selection.
class LiveReading extends LitElement {
  static override properties = { control: { attribute: false } }
  declare control: SongControl

  constructor() {
    super()
    new VisibleMeter(this, 100, () => !!this.control?.live)
  }

  protected override render() {
    return controlText(this.control, this.control.live?.() ?? this.control.value)
  }
}
customElements.define('music-live-reading', LiveReading)

// A controller layout is local to this desk, outside the song and its Undo
// history. Watch its revision separately, including when a new binding is the
// first match. Never request ports or scan the entire controller dial catalog.
class ControllerReading extends LitElement {
  static override properties = { devices: { attribute: false }, target: {} }
  static override styles = css`
    :host { display: block; min-width: 0; }
    h4 { margin: 0 0 4px; font: inherit; color: var(--ui-muted); font-weight: 600; }
    ul { margin: 0; padding-inline-start: 16px; overflow-wrap: anywhere; }
  `
  declare devices: Devices
  declare target: string
  private last = -1

  constructor() {
    super()
    new VisibleMeter(
      this,
      250,
      () => !!this.devices,
      () => {
        if (this.devices.revision !== this.last) this.requestUpdate()
      },
      undefined,
      undefined,
      () => this.closest('aside') ?? this,
    )
  }

  protected override render() {
    const { devices, target } = this
    this.last = devices.revision
    const matches: string[] = []
    const collect = (routes: Routes, prefix = '') => {
      for (const [input, links] of Object.entries(routes)) {
        for (const { target: id, mode, amount } of links) {
          if (id.replace(/^[+-]/, '') !== target) continue
          const direction = id.startsWith('+') ? '+' : '−'
          const action = id === target ? 'Toggle' : mode + ' ' + direction + amount + '%'
          matches.push(prefix + sourceLabel(input) + ' · ' + action)
        }
      }
    }
    collect(devices.routes)
    for (const [port, slot] of devices.book.slots) collect(slot.routes, 'Gamepad ' + (port + 1) + ' · ')
    return matches.length
      ? html`<h4>Controller bindings${devices.enabled ? '' : ' (gamepads off)'}</h4>
        <ul>${matches.map(text => html`<li>${text}</li>`)}</ul>`
      : nothing
  }
}
customElements.define('music-controller-reading', ControllerReading)

function help({ key, hint, studioKey }: SongControl, node: SongNode) {
  if (hint) return hint
  if (studioKey) return advice[studioKey]
  if (node.device) {
    if (Object.hasOwn(midiControls, key) && node.device.entry.key.startsWith('chain:'))
      return midiControls[key as MidiControl].tip
    return node.device.entry.help
  }
  if (key === 'power') return 'Bypass and resume the saved connections without disconnecting them.'
  if (node.app === 'octopus') {
    const descriptions: Record<string, string> = {
      source: 'Follow a single control. Each arm keeps its own range and direction.',
      lane: 'Choose an input for this part of the signal mix. Off removes the input.',
      mode: 'Combine the active inputs before applying each arm’s range.',
      bypass: 'Keep the input mix configured while suspending its effect on the arms.',
      weight: 'Set this input’s contribution to the combined signal.',
      mute: 'Leave this input out of the signal mix.',
      solo: 'Use this input alone in the signal mix.',
      attack: 'Set the time the mix takes to follow a rising input.',
      release: 'Set the time the mix takes to follow a falling input.',
      manual: 'Set a fixed input level for the signal mix.',
      destination: 'Assign this arm to a setting. Off removes the connection.',
      low: 'Set the destination value at the bottom of the input’s travel.',
      high: 'Set the destination value at the top of the input’s travel.',
      scale: 'Choose how input movement translates to values between the endpoints.',
      steps: 'Choose how many discrete positions the arm can reach.',
      curve: 'Shape the response between the endpoints.',
    }
    if (descriptions[key]) return descriptions[key]
  }
  if (key === 'midi-from') return 'Choose which track feeds notes into this MIDI track.'
  if (key === 'midi-tap') return 'Choose where to take the notes from the other track.'
  if (key === 'midi-to') return 'Send notes through another track’s device chain.'
  if (key === 'audio-to') return 'Route this channel’s audio to the selected destination.'
  if (key === 'audio-from') return 'Choose the audio channel to monitor on this track.'
  if (key === 'audio-tap') return 'Choose where to take the signal from the other channel.'
  if (key === 'send-mode') return 'Choose whether the sending channel’s fader affects this return.'
  if (key.startsWith('send-'))
    return 'Feed this channel into the return without changing the channel’s output.'
  if (key === 'name')
    return 'This name follows the track through the song. An empty name restores its number.'
  if (key === 'mute') return 'Silence this channel without changing its level.'
  if (key === 'solo') return 'Listen to this channel and any others with Solo on.'
  if (key === 'volume') return 'Set the channel volume from 0 to 127. Expression scales this level.'
  if (key === 'expression') return 'Scale the MIDI channel volume. At 127 the full level comes through.'
  if (key === 'pan') return 'Place this channel from left to right. 64 is the center.'
  if (key === 'program') return 'Select the program for instruments listening to this MIDI channel.'
  return ''
}

function resting(project: MusicProject, node: SongNode, control: SongControl) {
  const { studioKey } = control
  if (control.key !== 'power') {
    if (node.device?.bypassed) return node.device.entry.title + ' is bypassed.'
    if (node.app && !node.id.includes('/destinations#') && project.bypassedApps.includes(node.app))
      return modulatorTitle(node.app) + ' is bypassed.'
  }
  if (node.device?.entry.key.startsWith('constellation:')) {
    const { id } = parseKey(node.device.entry.key)
    const spec = rackDevices[id]
    const copy = project.copies[node.device.uid]
    const slot = copy && 'module' in copy ? copy : project.constellation[id]
    if (
      slot &&
      spec?.active &&
      spec.dials.some(d => d.key === control.key) &&
      !spec.active(control.key, slot.patch)
    )
      return 'This dial is inactive in the current mode.'
  }
  if (node.app === 'octopus' && node.id.startsWith('modulation/octopus/mix')) {
    const { mix } = project.settings.octopus
    if (mix?.bypass && control.key !== 'bypass') return 'The signal mix is bypassed.'
    const i = mixIndex(node.id)
    if (mix?.sources[i] && !contributing(mix, i))
      return mix.solo < 0 ? 'This input is muted.' : 'Another input is soloed.'
  }
  if (studioKey && !node.device) {
    const reason = inactiveSetting(project.settings, studioKey)
    if (reason === 'macro') return 'This macro has no assigned controls.'
    if (reason === 'insert') return 'This insert is absent from its strip. Its settings are saved.'
  }
  if (
    node.place !== undefined &&
    node.place !== 'Master' &&
    !node.device &&
    control.key !== 'mute' &&
    songMuted(project, node.place)
  )
    return 'This channel is muted.'
  return ''
}

function path(trail: readonly SongNode[]) {
  return trail
    .filter(node => !node.id.endsWith('/controls'))
    .map(node => node.label)
    .join(' › ')
}

// Only build this reverse index while following connections. Studio targets
// live on their original inserts, never independent copies. Leave all other
// lazy branches (notably PX cells and sampler pads) untouched.
const indices = new WeakMap<readonly SongNode[], Map<Field, SongNode>>()
function studioTarget(rows: readonly SongNode[], key: Field) {
  const cached = indices.get(rows)
  if (cached) return cached.get(key)
  const index = new Map<Field, SongNode>()
  const record = (row: SongNode) => {
    if (row.field) {
      const field = row.field.studioKey
      if (!field) return
      const previous = index.get(field)
      if (!previous || previous.id.includes('/destinations#')) index.set(field, row)
      return
    }
    if (row.device && !/^(strip:|wf33$|studio:)/.test(row.device.entry.key)) return
    row.children?.forEach(record)
  }
  rows.filter(row => row.id !== 'modulation').forEach(record)
  const modulation = rows.find(row => row.id === 'modulation')
  if (modulation) record(modulation)
  indices.set(rows, index)
  return index.get(key)
}

interface Source {
  name: string
  detail: string
  color?: string
  id?: string | undefined
  bit?: number
}

const lfoAddress = (project: MusicProject, ch: Channel) =>
  'modulation/lfo/' + ch + '#' + (project.settings[`sync${ch}`] ? 'division' : 'rate') + ch

function mixIndex(id: string) {
  const letter = /^modulation\/octopus\/mix\/([ABC])#/.exec(id)?.[1]
  return letter ? 'ABC'.indexOf(letter) : -1
}

// A mix socket can be muted, soloed or reassigned independently of every
// other socket. Follow that socket first, then the exact driver it listens to.
function mixLinks(project: MusicProject, node: SongNode, links: Source[]) {
  const { mix } = project.settings.octopus
  if (!mix || !node.id.startsWith('modulation/octopus/mix')) return
  const socket = mixIndex(node.id)
  for (const [i, { lane, weight }] of mix.sources.entries()) {
    if (socket !== -1 && socket !== i) continue
    const name =
      typeof lane === 'number'
        ? signalName(lane, project.chain.mode, false)
        : lane === 'Manual'
          ? lane
          : 'LFO ' + lane
    const driver = isEnvelope(lane)
      ? envelopeAddress(lane)
      : typeof lane === 'number'
        ? 'modulation/sensor#chainDepth'
        : lane === 'Manual'
          ? 'modulation/octopus/mix/' + 'ABC'[i] + '#manual'
          : lfoAddress(project, lane)
    const id = socket < 0 ? 'modulation/octopus/mix/' + 'ABC'[i] + '#lane' : driver
    if (id !== node.id)
      links.push({
        name: (socket < 0 ? 'Source ' + 'ABC'[i] + ' · ' : '') + name,
        detail:
          weight + '%' + (contributing(mix, i) ? '' : mix.solo < 0 ? ' · muted' : ' · excluded by solo'),
        id,
      })
  }
}

function sources(project: MusicProject, rows: readonly SongNode[], field: Field) {
  const s = project.settings
  const links: Source[] = []
  for (const mover of moversOf(s, field)) {
    const { name, kind, detail } = mover
    const lane = s.chainLanes[field as Parameter] ?? 0
    const app = kind !== 'sidechain' ? kind : isEnvelope(lane) ? 'envelopes' : 'sensor'
    const label = name + (project.bypassedApps.some(id => id === app) ? ' (bypassed)' : '')
    if (kind === 'lfo') {
      const ch = mover.channel
      const id = lfoAddress(project, ch)
      links.push({ name: label, detail, id, bit: mover.bit, color: lfoColors[ch] })
    } else if (kind === 'sidechain') {
      const level = signalName(lane, project.chain.mode, false)
      links.push({
        name: label,
        detail: detail.replace(signalName(lane), level),
        id: isEnvelope(lane) ? envelopeAddress(lane) : 'modulation/sensor#chainDepth',
        bit: mover.bit,
        color: isEnvelope(lane) ? envelopeColor(lane) : '#fa91bc',
      })
    } else if (kind === 'octopus') {
      const n = s.octopus.targets.findIndex(arm => arm.key === field) + 1
      const id = 'modulation/octopus/arm' + n + '#destination'
      const source = s.octopus.mix ? 'modulation/octopus/mix#mode' : studioTarget(rows, mover.key)?.id
      links.push({ name: label, detail, id: songRow(rows, id)?.id ?? source })
    } else if (kind === 'macro') {
      links.push({ name: label, detail, id: studioTarget(rows, mover.key)?.id })
    } else links.push({ name: label, detail })
  }
  // Music keeps a distinct automation pattern on each MIDI source. Studio's
  // scene-wide PX assignment cannot stand in for those per-track patterns.
  for (const track of project.tracks.midi) {
    const pattern = project.sequence.pattern(track)
    for (const [i, lane] of pattern.lanes.entries()) {
      if (lane.unassigned || lane.key !== field) continue
      const source = rows
        .filter(row => typeof row.place === 'number')
        .flatMap(row => row.children ?? [])
        .find(row => row.device?.entry.key === 'px' && laneOf(row.device) === track)
      if (!source) continue
      const off = !pattern.on || lane.muted || !project.sequence.pxEnabled(track)
      links.push({
        name: 'MIDI ' + track + ' · PX-24XXL ' + 'AB'[i] + (off ? ' (off)' : ''),
        detail:
          lane.length + ' steps · ' + display(lane.key, lane.low) + ' to ' + display(lane.key, lane.high),
        id: source.id + '#lane' + 'AB'[i] + '-target',
      })
    }
  }
  return links
}

function moves(project: MusicProject, node: SongNode, rows: readonly SongNode[]) {
  const field = node.field?.studioKey
  const keys = new Set<Field>(field ? movedBy(project.settings, field) : [])
  if (node.device?.entry.key === 'px') {
    const pattern = project.sequence.pattern(laneOf(node.device))
    const key = node.field?.key ?? ''
    for (const [i, lane] of pattern.lanes.entries()) {
      if (
        !lane.unassigned &&
        (key.startsWith('lane' + 'AB'[i] + '-') ||
          ['power', 'automation', 'sync', 'division', 'trackMute', 'trackSolo'].includes(key))
      )
        keys.add(lane.key)
    }
  }
  // Include the whole bank on its power switch and only this voice on a
  // voice control. A linked destination is never itself a bank control.
  const arm = /^modulation\/octopus\/arm(\d+)#/.exec(node.id)
  if (arm) {
    const target = project.settings.octopus.targets[Number(arm[1]) - 1]
    if (target) keys.add(target.key)
  } else if (node.app && !node.id.includes('/destinations#')) {
    const own = node.app === 'lfo' || !!envelopeAt(node.id)
    const id = own ? node.id.slice(0, node.id.indexOf('#')) : 'modulation/' + node.app
    const parent = songRow(rows, id)
    const collect = (row: SongNode) => {
      if (row.id.endsWith('/destinations')) {
        for (const c of row.controls) if (c.studioKey) keys.add(c.studioKey)
      } else if (!row.field) row.children?.forEach(collect)
    }
    if (parent) collect(parent)
    const { mix, targets } = project.settings.octopus
    if (
      mix?.sources.some(({ lane }) =>
        typeof lane === 'number'
          ? isEnvelope(lane)
            ? node.app === 'envelopes' && (envelopeAt(node.id) ?? lane) === lane
            : node.app === 'sensor'
          : node.app === 'lfo' &&
            lane !== 'Manual' &&
            (id === 'modulation/lfo' || id === 'modulation/lfo/' + lane),
      )
    ) {
      for (const arm of targets) keys.add(arm.key)
    }
  }
  const targets: SongNode[] = []
  for (const key of keys) {
    const target = studioTarget(rows, key)
    if (target && target.id !== node.id) targets.push(target)
  }
  return targets
}

// A Constellation socket addresses one original rack module. A copy can
// share its title and dial names but cannot inherit that module’s cables.
function rackLinks(
  project: MusicProject,
  rows: readonly SongNode[],
  node: SongNode,
  control: SongControl,
  links: Source[],
  targets: SongNode[],
) {
  const device = node.device
  if (!device || project.copies[device.uid]) return
  const { bank, id } = parseKey(device.entry.key)
  if (bank !== 'constellation') return
  const rack = project.constellation
  const owners = new Map<string, SongNode>()
  for (const track of rows) {
    if (track.place === undefined) continue
    for (const branch of track.children ?? []) {
      const item = branch.device
      if (item && !project.copies[item.uid] && item.entry.key.startsWith('constellation:'))
        owners.set(parseKey(item.entry.key).id, branch)
    }
  }
  for (const [sender, slot] of Object.entries(rack)) {
    const output = slot?.destinations?.indexOf(id + '/' + control.key) ?? -1
    const from = owners.get(sender)
    if (!from || !slot || output < 0) continue
    const source = from.children?.find(row => row.field?.key === 'output-' + (output + 1))
    links.push({
      name: from.label + (slot.on ? '' : ' (bypassed)'),
      detail: 'Output ' + (output + 1) + ' · ' + slot.level + '%',
      id: source?.id,
    })
  }
  for (const [n, name] of (rack[id]?.destinations ?? []).entries()) {
    if (!name || (control.key.startsWith('output-') && control.key !== 'output-' + (n + 1))) continue
    const target = destinations.get(name)
    if (!target) continue
    const row = owners.get(target.id)?.children?.find(row => row.field?.key === target.dial.key)
    if (row && row.id !== node.id) targets.push(row)
  }
}

function connectionList(links: readonly Source[], actions: DetailActions) {
  if (!links.length) return nothing
  return html`<h4>Mapped sources</h4>
    <ul aria-label="Moved by">${links.map(({ name, detail, color, id, bit }) => {
      const text = html`<b>${name}</b><small>${detail}</small>`
      const tint = styleMap({ '--signal': color })
      return html`<li>
        ${
          id
            ? html`<button type="button" class="source" data-follow=${id} style=${tint}
          @click=${() => actions.follow(id)}>${text}</button>`
            : html`<span class="source" style=${tint}>${text}</span>`
        }
        ${
          bit && actions.amount
            ? html`<button type="button" aria-label=${'Edit ' + name + ' amount and range'}
          @click=${() => actions.amount?.(bit)}>Amount</button>`
            : nothing
        }
      </li>`
    })}</ul>`
}

export function explorerDetails(
  project: MusicProject,
  chosen: SongNode,
  rows: readonly SongNode[],
  actions: DetailActions,
): unknown {
  const control = chosen.field
  if (!control) return nothing
  const id = original(chosen)
  const trail = songTrail(rows, id)
  const node = trail.at(-1)
  if (node?.id !== id) return nothing
  const { studioKey, key, initial, value } = control
  const current = controlText(control)
  const { scene } = project
  const back = actions.restore
  const label = !back
    ? 'Reset to default'
    : actions.origin === current && studioKey
      ? 'Restore its automation'
      : actions.origin
        ? 'Back to ' + actions.origin
        : 'Restore setting'
  const reset = (event: Event) => {
    const button = event.currentTarget as HTMLElement
    if (!button.isConnected || scene !== project.scene) return
    button.closest<HTMLElement>('.song-details')?.focus({ preventScroll: true })
    actions.edit(control)
    if (back) back()
    else control.restore(initial)
  }
  const links = studioKey ? sources(project, rows, studioKey) : []
  if (node.id.startsWith('modulation/octopus/arm') && control.key === 'destination' && control.value) {
    const { mix, source } = project.settings.octopus
    const input = studioTarget(rows, source)
    links.push(
      mix
        ? { name: 'Signal mix', detail: mix.mode, id: 'modulation/octopus/mix#mode' }
        : { name: 'Follow control', detail: input ? path(songTrail(rows, input.id)) : source, id: input?.id },
    )
  }
  mixLinks(project, node, links)
  const targets = moves(project, node, rows)
  rackLinks(project, rows, node, control, links, targets)
  const about = help(control, node)
  const reason = resting(project, node, control)
  const target = studioKey
    ? '@studio.' + studioKey
    : !node.device && typeof node.place === 'number'
      ? '@midi' + node.place + '.' + key
      : ''
  const siblings = (trail.at(-2)?.children ?? []).filter(row => row.field && row.id !== id)
  const show = (items: readonly SongNode[], title: string, near = false) => {
    if (!items.length) return nothing
    return html`<h4>${title}</h4><div class="near">${items.map(
      row =>
        html`<button type="button" data-follow=${row.id} @click=${() => actions.follow(row.id)}>${
          near ? row.label : path(songTrail(rows, row.id))
        }</button>`,
    )}
      ${near && siblings.length > items.length ? html`<small>and ${siblings.length - items.length} more</small>` : nothing}
    </div>`
  }
  return html`<aside class="song-details" aria-label="Setting details" tabindex="-1" data-control=${id}>
    <small dir="auto">${path(trail)}</small>
    ${about ? html`<p>${about}</p>` : nothing}
    ${reason ? html`<p class="muted">${reason}</p>` : nothing}
    <dl>
      ${
        control.sessionOnly
          ? html`<dt>Session only</dt><dd data-value="session">${current}</dd>`
          : html`<dt>Song value</dt><dd data-value="song">${current}</dd>`
      }
      ${control.live ? html`<dt>Live</dt><dd data-value="live"><music-live-reading .control=${control}></music-live-reading></dd>` : nothing}
      ${actions.origin !== undefined ? html`<dt>Loaded song</dt><dd data-value="origin">${actions.origin}</dd>` : nothing}
      ${control.sessionOnly ? nothing : html`<dt>${studioKey ? 'Studio default' : 'Default'}</dt><dd data-value="default">${controlText(control, initial)}</dd>`}
    </dl>
    ${
      !control.sessionOnly && (back || initial !== value)
        ? html`<button class="restore" type="button" @click=${reset}>${icon('reset', 14)}${label}</button>`
        : nothing
    }
    ${connectionList(links, actions)}
    ${show(targets, 'Moves')}
    ${
      actions.devices && target
        ? html`<music-controller-reading .devices=${actions.devices}
      .target=${target}></music-controller-reading>`
        : nothing
    }
    ${show(siblings.slice(0, 6), 'In the same folder', true)}
  </aside>`
}
