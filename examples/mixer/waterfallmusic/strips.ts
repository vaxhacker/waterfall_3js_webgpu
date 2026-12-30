import { html } from 'lit'
import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
import { generators } from '@waterfallmusic/sdk/generators/bank'
import { isBasic, midiDevices } from '@waterfallmusic/sdk/midi-effects'
import { listeners } from '@waterfallmusic/sdk/midi-routing'
import {
  channelNumbers,
  midiDials,
  midiFields,
  patternSlots,
  type StepSequence,
} from '@waterfallmusic/sdk/sequence'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import {
  mixerBuses,
  mixerDefaults,
  mixerKeys,
  mixerOwners,
  mixKey,
  type Bus,
} from '@waterfallsim/studio/scene/mixer'
import { rackOrder } from '@waterfallsim/studio/scene/rack-edit'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'

// Empty strips are workspace state. They never allocate a route or change a
// saved channel number. Keep them across window close and reopen.
export class StripLayout extends EventTarget {
  midi = new Set<number>()
  audio = new Set<Bus>()
  change<T>(set: Set<T>, id: T, add: boolean) {
    if (add) set.add(id)
    else set.delete(id)
    this.dispatchEvent(new Event('change'))
  }
  snapshot() {
    return { midi: [...this.midi], audio: [...this.audio] }
  }
  restore(data: ReturnType<StripLayout['snapshot']>) {
    if (
      !Array.isArray(data?.midi) ||
      !Array.isArray(data.audio) ||
      data.midi.some(n => !channelNumbers.includes(n)) ||
      data.audio.some(id => !mixerBuses.some(b => b.id === id))
    )
      throw TypeError('Invalid channel layout')
    this.midi = new Set(data.midi)
    this.audio = new Set(data.audio)
    this.dispatchEvent(new Event('change'))
  }
}

export function midiStrips(s: StepSequence, project?: MusicProject, armed: readonly number[] = []) {
  const used = new Set(armed)
  const roots = new Map<number, string>()
  const tracks = new Map<number, number[]>()
  for (const n of channelNumbers) {
    const dest = s.track(n).channel
    const layers = s.layerChannels(n)
    const source = s.generator(n).active
    if (source) {
      const active = tracks.get(dest) ?? []
      active.push(n)
      tracks.set(dest, active)
      if (!roots.has(dest)) roots.set(dest, generators[source]!.title)
    }
    if (
      source ||
      dest !== n ||
      layers.length ||
      project?.sequence.pattern(n).on ||
      patternSlots.some(slot => s.occupied(n, slot))
    )
      used.add(dest)
    for (const target of layers) used.add(target)
    const { to, feed, take } = s.routing(n)
    if (to) used.add(to)
    if (feed?.stage.startsWith('channel')) used.add(feed.source)
    const channel = s.channel(n, false)
    if (
      to ||
      feed ||
      take ||
      channel.mute ||
      channel.solo ||
      s.channelName(n) ||
      midiFields.some(key => channel[key] !== midiDials[key][2])
    )
      used.add(n)
  }
  if (project)
    for (const trigger of project.constellationTriggers()) {
      if (trigger.channel) used.add(trigger.channel)
    }
  for (const n of channelNumbers) {
    const chain = s.chain(n)
    const receiver = project && listeners(project, n, chain)[0]
    const root = chain.order.find(id => ['generator', 'instrument'].includes(deviceBank.get(id)?.kind ?? ''))
    const first = root ?? chain.order[0]
    if (first || receiver) used.add(n)
    if (!roots.has(n)) {
      const title = first && (isBasic(first) ? midiDevices[first].name : deviceBank.get(first)?.title)
      roots.set(n, (root && title) || receiver || title || (used.has(n) ? 'MIDI' : 'Empty'))
    }
  }
  return { used, roots, tracks }
}

export function stripControls<T extends string | number>(
  kind: string,
  all: readonly T[],
  visible: readonly T[],
  used: ReadonlySet<T>,
  selected: T | undefined,
  change: (id: T, add: boolean) => void,
) {
  const next = all.find(id => !visible.includes(id))
  const remove = selected !== undefined && !used.has(selected) && visible.includes(selected)
  const reason =
    selected !== undefined && used.has(selected)
      ? 'This channel has content, settings or routing.'
      : 'Select an empty channel.'
  return html`<div role="group" class="strip-count" aria-label=${kind + ' channels'}>
    <button type="button" aria-label=${'Remove ' + kind + ' channel'} ?disabled=${!remove}
      title=${remove ? 'Remove empty channel' : reason}
      @click=${() => remove && change(selected!, false)}>−</button>
    <span>${visible.length} / ${all.length}</span>
    <button type="button" aria-label=${'Add ' + kind + ' channel'} ?disabled=${next === undefined}
      title=${next === undefined ? 'All channels are visible' : 'Add channel ' + (all.indexOf(next) + 1)}
      @click=${() => next !== undefined && change(next, true)}>+</button>
    <select aria-label=${'Show ' + kind + ' channel'} title="Choose a channel number"
      @change=${(e: Event) => {
        const field = e.currentTarget as HTMLSelectElement
        const id = all[field.selectedIndex - 1]
        field.selectedIndex = 0
        if (id !== undefined) change(id, true)
      }}>
      <option disabled selected>CH</option>
      ${all.map((id, i) => html`<option value=${i + 1}>${String(i + 1).padStart(2, '0')}${visible.includes(id) ? ' •' : ''}</option>`)}
    </select>
  </div>`
}

export function audioBank(project: MusicProject, layout: StripLayout, inputs: ReadonlyMap<Bus, unknown>) {
  const all = mixerBuses.map(b => b.id)
  const used = new Set(inputs.keys())
  const names = project.audioNames
  const s = project.settings
  for (const [index, id] of all.entries()) {
    if (names[index] || project.submix[id] || rackOrder(s, id).length) used.add(id)
    const tap = project.stripFeeds[id]
    if (tap) used.add(tap.bus)
  }
  for (const key of mixerKeys) {
    const id = mixerOwners.get(key)!
    if (s[key] !== (key === mixKey(id, 'TapeB') ? -60 : mixerDefaults[key])) used.add(id)
  }
  const visible = all.filter(id => used.has(id) || layout.audio.has(id))
  return {
    visible,
    controls(track: TrackId, select: (id: TrackId) => void) {
      return stripControls(
        'audio',
        all,
        visible,
        used,
        all.find(id => id === track),
        (id, add) => {
          if (!used.has(id)) layout.change(layout.audio, id, add)
          select(add ? id : (visible.find(v => v !== id) ?? 'Master'))
        },
      )
    },
  }
}
