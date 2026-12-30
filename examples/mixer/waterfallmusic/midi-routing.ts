import { css, html } from 'lit'
import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
import { rackInstruments } from '@waterfallmusic/sdk/gates'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import { mixerBuses } from '@waterfallsim/studio/scene/mixer'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'
import { audioDestinations, type MusicProject } from '@waterfallmusic/sdk/project'

const number = (n: number) => String(n).padStart(2, '0')
const buses = ['Instrument', ...mixerBuses.map((b, i) => number(i + 1) + ' · ' + b.name)]
const names = ['Instrument', ...mixerBuses.map(b => b.name)]
const nativeGates = mixerBuses.filter(b => b.id !== 'Wf33')
const gates = [...rackInstruments, ...nativeGates]
const instruments = [...deviceBank.values()].filter(d => d.render && d.kind !== 'effect')

export function listeners(project: MusicProject, n: number) {
  const chain = project.sequence.chain(n)
  return [
    ...chain.order.flatMap(id => {
      const d = deviceBank.get(id)
      return d?.render && d.kind !== 'effect' && !chain.bypassed.includes(id) ? [d.title] : []
    }),
    ...(project.receiver.channel === n ? ['WF-33'] : []),
    ...(project.sampler.routing.channel === n ? ['Sampler'] : []),
    ...gates.filter(b => project.channel(b.id) === n).map(b => b.name + ' gate'),
  ]
}

export function audioLabel(project: MusicProject, n: number) {
  return buses[audioDestinations.indexOf(project.audioTo(n))]
}

/** The strip owns its source. Picking a track plays it here. Picking it again
 * returns it to the strip with its own number, so no track is left unrouted. */
function midiFrom(project: MusicProject, n: number, label: string) {
  const { sequence } = project
  const tracks = channelNumbers.filter(t => sequence.track(t).channel === n)
  const summary = tracks.length ? 'Track ' + tracks.map(number).join(' + ') : 'None'
  return html`<label class="routing midi-from" title=${summary}>MIDI From
    <select aria-label=${label + ' MIDI From'} @change=${(e: Event) => {
      const select = e.currentTarget as HTMLSelectElement
      const t = Number(select.value)
      select.value = ''
      sequence.setTrack(t, { channel: sequence.track(t).channel === n ? t : n })
    }}>
      <option value="" selected disabled>${summary}</option>
      ${channelNumbers.map(t => {
        const { channel } = sequence.track(t)
        const title = 'Track ' + number(t)
        return html`<option value=${t} ?disabled=${channel === n && t === n}>
          ${channel === n ? (t === n ? '✓ ' : 'Remove ') + title : channel === t ? title : title + ' · move from CH ' + number(channel)}
        </option>`
      })}
    </select>
  </label>`
}

// A channel can feed several instruments. Moving a receiver never clears its
// neighbours or changes the track sends, audio mix or external port grants.
export function channelRouting(project: MusicProject, n: number, label = 'MIDI channel ' + n) {
  const attached = listeners(project, n)
  const chain = project.sequence.chain(n)
  const summary = attached.length > 1 ? attached[0] + ' +' + (attached.length - 1) : (attached[0] ?? 'None')
  const input = (id: string, title: string, channel: number, gate = false) =>
    html`<option value=${id} ?disabled=${channel === n && !gate}>
      ${channel === n ? (gate ? 'Remove ' : '✓ ') + title : channel ? title + ' · move from CH ' + number(channel) : title}
    </option>`
  const target = audioDestinations.indexOf(project.audioTo(n))
  return html`${midiFrom(project, n, label)}
  <label class="routing midi-to" title=${attached.join(' · ') || 'No instrument'}>MIDI To
    <select aria-label=${label + ' MIDI To'} @change=${(e: Event) => {
      const select = e.currentTarget as HTMLSelectElement
      const id = select.value
      select.value = ''
      if (id === 'Sampler') project.sampler.route({ channel: n })
      else if (id === 'Wf33') project.receive('Wf33', n)
      else if (id.startsWith('device:')) {
        const key = id.slice(7)
        if (!instruments.some(d => d.id === key)) return
        project.sequence.editChain(
          n,
          chain.order.includes(key) ? { bypass: key, off: !chain.bypassed.includes(key) } : { add: key },
        )
      } else {
        const gate = gates.find(b => b.id === id)
        if (gate) project.receive(gate.id, project.channel(gate.id) === n ? 0 : n)
      }
    }}>
      <option value="" selected disabled>${summary}</option>
      <optgroup label="Instruments">
        ${input('Wf33', 'WF-33', project.receiver.channel)}
        ${input('Sampler', 'Sampler', project.sampler.routing.channel)}
        ${instruments.map(d => {
          const action = !chain.order.includes(d.id)
            ? ''
            : chain.bypassed.includes(d.id)
              ? 'Enable '
              : 'Bypass '
          return html`<option value=${'device:' + d.id}>${action + d.title}</option>`
        })}
      </optgroup>
      <optgroup label="Instrument gates">
        ${rackInstruments.map(b => input(b.id, b.name, project.channel(b.id), true))}
      </optgroup>
      <optgroup label="Strip gates">
        ${nativeGates.map(b => input(b.id, b.name, project.channel(b.id), true))}
      </optgroup>
    </select>
  </label>
  <label class="routing" title=${buses[target]}><span>Audio To <b>${target ? number(target) : ''}</b></span>
    ${indexedSelect({ label: label + ' Audio To' }, names, target, i => project.routeAudio(n, audioDestinations[i]!))}
  </label>`
}

export const routingStyles = css`
  .routing {
    display:grid;
    min-width:0;
    gap:3px;
    color:#bccbd2;
    font:600 10px/1.2 system-ui,sans-serif;
    letter-spacing:.03em;
  }
  .routing span {display:flex;justify-content:space-between}
  .routing b {color:#f5cb94;font:600 10px/1.2 monospace}
  .routing select {
    width:100%;
    min-width:0;
    min-height:32px;
    padding:4px 12px 4px 4px;
    appearance:none;
    text-overflow:ellipsis;
    color:#e0e8ef;
    background: #122027 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='5'%3E%3Cpath stroke='%2398b6bf' fill='none' d='m1 1 3 3 3-3'/%3E%3C/svg%3E") no-repeat right 4px center;
    font:600 11px system-ui,sans-serif;
    border:1px solid #4b5c65;
    border-radius:4px;
    color-scheme:dark;
    box-shadow:none;
  }
  @media (forced-colors:active){.routing select {appearance:auto}}
  :is(.midi-from,.midi-to) select {color:#8debd4}
  .routing option,.routing optgroup {color:#e0e8ef;background:#122027;font-size:13px}
  .routing option:disabled {color:#9faeb9}
  .routing select:hover,.routing select:focus-visible {border-color:#8debd4}
`
