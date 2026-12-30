import { html } from 'lit'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { mixerBuses } from '@waterfallsim/studio/scene/mixer'
import { devices, ids, fresh } from '@waterfallsim/studio/scene/constellation/bank'

// A generator and the strip edit the same receiver assignments. A receiver
// moves between channels. Several different receivers may listen together.
const gates = mixerBuses.filter(b => b.id !== 'Wf33')
const playable = ids.filter(id => devices[id]!.midi && devices[id]!.kind === 'instrument')
export function listeners(project: MusicProject, n: number) {
  return [
    ...(project.receiver.channel === n ? ['WF-33'] : []),
    ...(project.sampler.routing.channel === n ? ['Sampler'] : []),
    ...playable
      .filter(id => project.settings.constellation?.[id]?.channel === n)
      .map(id => devices[id]!.title),
    ...gates.filter(b => project.channel(b.id) === n).map(b => b.name + ' gate'),
  ]
}
export function channelRouting(project: MusicProject, n: number, label = 'MIDI channel ' + n) {
  const names = listeners(project, n)
  const summary = names.length > 1 ? names[0] + ' +' + (names.length - 1) : (names[0] ?? 'None')
  const item = (id: string, title: string, ch: number, disconnect = false) => html`
    <option value=${id} ?disabled=${ch === n && !disconnect}>
      ${ch === n ? (disconnect ? 'Remove ' : '✓ ') + title : ch ? title + ' · move from CH ' + ch : title}
    </option>`
  return html`<label class="routing midi-to" title=${names.join(' · ') || 'None'}>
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
      const active = slot.channel !== n
      project.tune({
        constellation: { ...rack, [key]: { ...slot, channel: active ? n : 0, on: active || slot.on } },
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
      ${playable.map(k => item('device:' + k, devices[k]!.title, project.settings.constellation?.[k]?.channel ?? 0, true))}
    </optgroup>
    <optgroup label="Strip gates">${gates.map(b => item(b.id, b.name, project.channel(b.id), true))}</optgroup>
  </select></label>`
}
