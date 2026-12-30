import { html } from 'lit'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { mixerBuses } from '@waterfallsim/studio/scene/mixer'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'
import { devices, ids, fresh } from '@waterfallsim/studio/scene/constellation/bank'

// The strip owns all MIDI routing. Devices never pick a channel. A receiver
// moves between channels. Several different receivers may listen together.
const gates = mixerBuses.filter(b => b.id !== 'Wf33')
const playable = ids.filter(id => devices[id]!.midi)
// A modulator only follows notes while its trigger is set to MIDI. It listens
// to channel 1 until a strip picks it.
const slotChannel = (project: MusicProject, id: string) => {
  const slot = project.settings.constellation?.[id]
  if (!slot || devices[id]!.kind === 'instrument') return slot?.channel ?? 0
  return slot.patch.noteSource ? slot.channel || 1 : 0
}
export function listeners(project: MusicProject, n: number) {
  return [
    ...(project.receiver.channel === n ? ['WF-33'] : []),
    ...(project.sampler.routing.channel === n ? ['Sampler'] : []),
    ...playable.filter(id => slotChannel(project, id) === n).map(id => devices[id]!.title),
    ...gates.filter(b => project.channel(b.id) === n).map(b => b.name + ' gate'),
  ]
}
/** Picking a track plays it here. Picking it again returns it to the strip
 * with its own number, so no track is left unrouted. */
function midiFrom(project: MusicProject, n: number, label: string) {
  const { sequence } = project
  const tracks = channelNumbers.filter(t => sequence.track(t).channel === n)
  const summary = tracks.length ? 'Track ' + tracks.join(' + ') : 'None'
  return html`<label class="routing midi-from" title=${summary}>
  <span>MIDI From</span>
  <select aria-label=${label + ' MIDI From'} @change=${(e: Event) => {
    const el = e.currentTarget as HTMLSelectElement
    const t = Number(el.value)
    el.value = ''
    sequence.setTrack(t, { channel: sequence.track(t).channel === n ? t : n })
  }}>
    <option value="" disabled selected>${summary}</option>
    ${channelNumbers.map(t => {
      const { channel } = sequence.track(t)
      const title = 'Track ' + t
      return html`<option value=${t} ?disabled=${channel === n && t === n}>
        ${channel === n ? (t === n ? '✓ ' : 'Remove ') + title : channel === t ? title : title + ' · move from CH ' + channel}
      </option>`
    })}
  </select></label>`
}
export function channelRouting(project: MusicProject, n: number, label = 'MIDI channel ' + n) {
  const names = listeners(project, n)
  const summary = names.length > 1 ? names[0] + ' +' + (names.length - 1) : (names[0] ?? 'None')
  const item = (id: string, title: string, ch: number, disconnect = false) => html`
    <option value=${id} ?disabled=${ch === n && !disconnect}>
      ${ch === n ? (disconnect ? 'Remove ' : '✓ ') + title : ch ? title + ' · move from CH ' + ch : title}
    </option>`
  return html`${midiFrom(project, n, label)}
  <label class="routing midi-to" title=${names.join(' · ') || 'None'}>
  <span>MIDI To</span>
  <select aria-label=${label + ' MIDI To'} @change=${(e: Event) => {
    const el = e.currentTarget as HTMLSelectElement
    const id = el.value
    el.value = ''
    if (id === 'Wf33') project.receive('Wf33', n)
    else if (id === 'Sampler') project.sampler.route({ channel: n })
    else if (id.startsWith('device:')) {
      const key = id.slice(7)
      if (!playable.includes(key)) return
      const rack = project.settings.constellation
      const slot = rack?.[key] ?? fresh(key)
      const active = slotChannel(project, key) !== n
      const patch =
        devices[key]!.kind === 'instrument' ? slot.patch : { ...slot.patch, noteSource: active ? 1 : 0 }
      project.tune({
        constellation: { ...rack, [key]: { ...slot, patch, channel: active ? n : 0, on: active || slot.on } },
      })
    } else {
      const b = gates.find(g => g.id === id)
      if (b) project.receive(b.id, project.channel(b.id) === n ? 0 : n)
    }
  }}>
    <option value="" disabled selected>${summary}</option>
    <optgroup label="Instruments">
      ${item('Wf33', 'WF-33', project.receiver.channel)}
      ${item('Sampler', 'Sampler', project.sampler.routing.channel)}
      ${playable.map(k => item('device:' + k, devices[k]!.title, slotChannel(project, k), true))}
    </optgroup>
    <optgroup label="Strip gates">${gates.map(b => item(b.id, b.name, project.channel(b.id), true))}</optgroup>
  </select></label>`
}
