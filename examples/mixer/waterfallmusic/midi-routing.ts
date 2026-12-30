import { css, html } from 'lit'
import { live } from 'lit/directives/live.js'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'
import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import { mixerBuses } from '@waterfallsim/studio/scene/mixer'
import { audioDestinations, type MusicProject } from '@waterfallmusic/sdk/project'

const outputs = (project: MusicProject) => [...mixerBuses.map(b => project.audioLabel(b.id)), 'No Output']
const gates = mixerBuses.filter(b => b.id !== 'Wf33')
const instruments = [...deviceBank.values()].filter(d => d.render && d.kind !== 'effect')

export function listeners(project: MusicProject, n: number, chain = project.sequence.chain(n)) {
  return [
    ...chain.order.flatMap(id => {
      const d = deviceBank.get(id)
      return d?.render && d.kind !== 'effect' && !chain.bypassed.includes(id) ? [d.title] : []
    }),
    ...project
      .constellationReceivers()
      .filter(r => r.channel === n)
      .map(r => r.title),
    ...(project.receiver.channel === n ? ['WF-33'] : []),
    ...(project.sampler.routing.channel === n ? ['Sampler'] : []),
    ...gates.filter(b => project.channel(b.id) === n).map(b => b.name + ' gate'),
  ]
}

// A root swap leaves every other listener in place. A receiver already on
// another channel must be explicitly moved via the Instrument menu.
export function receiverCycle(project: MusicProject, n: number, root: string) {
  const choices = [
    { title: 'WF-33', channel: project.receiver.channel, set: (ch: number) => project.receive('Wf33', ch) },
    {
      title: 'Sampler',
      channel: project.sampler.routing.channel,
      set: (channel: number) => project.sampler.route({ channel }),
    },
    ...project.constellationReceivers().map(({ id, title, channel }) => ({
      title,
      channel,
      set: (ch: number) => project.receiveConstellation(id, ch),
    })),
    ...gates.map(({ id, name }) => ({
      title: name + ' gate',
      channel: project.channel(id),
      set: (ch: number) => project.receive(id, ch),
    })),
  ].filter(item => !item.channel || (item.channel === n && item.title === root))
  const i = choices.findIndex(item => item.channel === n)
  if (i < 0 || choices.length < 2) return
  return (by: number) =>
    project.batch(() => {
      choices[i]!.set(0)
      choices[(i + by + choices.length) % choices.length]!.set(n)
    })
}

export function audioLabel(project: MusicProject, n: number) {
  const bus = project.audioTo(n)
  return bus === 'source' ? 'Legacy output' : bus === 'off' ? 'No Output' : project.audioLabel(bus)
}

// A channel can feed several instruments. Moving a receiver never clears its
// neighbours or changes the track sends, audio mix or external port grants.
export function channelRouting(
  project: MusicProject,
  n: number,
  label: string,
  edit: (action: () => void) => void,
  chain = project.sequence.chain(n),
) {
  const attached = listeners(project, n, chain)
  const summary = attached.length > 1 ? attached[0] + ' +' + (attached.length - 1) : (attached[0] ?? 'None')
  const input = (id: string, title: string, channel: number) =>
    html`<option value=${id}>
      ${channel === n ? 'Remove ' + title : channel ? title + ' · move from ' + project.sequence.channelLabel(channel) : title}
    </option>`
  const names = outputs(project)
  const legacyNames = ['Legacy output', ...names]
  const target = audioDestinations.indexOf(project.audioTo(n))
  const sequence = project.sequence
  const to = sequence.routing(n).to
  return html`<label class="routing midi-to" title=${attached.join(' · ') || 'No instrument'}>Instrument
    <select aria-label=${label + ' Instrument'} @change=${(e: Event) => {
      const select = e.currentTarget as HTMLSelectElement
      const id = select.value
      select.value = ''
      if (id === 'Sampler') project.sampler.route({ channel: project.sampler.routing.channel === n ? 0 : n })
      else if (id === 'Wf33') project.receive('Wf33', project.receiver.channel === n ? 0 : n)
      else if (id.startsWith('trigger:')) {
        const key = id.slice('trigger:'.length)
        const trigger = project.constellationTriggers().find(t => t.id === key)
        if (trigger) edit(() => project.routeTrigger(key, trigger.channel === n ? 0 : n))
      } else if (id.startsWith('constellation:')) {
        const key = id.slice('constellation:'.length)
        const receiver = project.constellationReceivers().find(r => r.id === key)
        if (receiver) edit(() => project.receiveConstellation(key, receiver.channel === n ? 0 : n))
      } else if (id.startsWith('device:')) {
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
      <optgroup label="Constellation instruments">
        ${project.constellationReceivers().map(r => input('constellation:' + r.id, r.title, r.channel))}
      </optgroup>
      <optgroup label="Modulation triggers">
        ${project.constellationTriggers().map(t => input('trigger:' + t.id, t.title + ' trigger', t.channel))}
      </optgroup>
      <optgroup label="Studio instruments">
        ${gates.map(b => input(b.id, b.name, project.channel(b.id)))}
      </optgroup>
    </select>
  </label>
  ${
    !attached.length
      ? html`<label class="routing" title=${to ? sequence.channelLabel(to) : 'No Output'}>MIDI To
    <select aria-label=${label + ' MIDI To'} @change=${(event: Event) => {
      const select = event.currentTarget as HTMLSelectElement
      const value = Number(select.value)
      select.value = String(to ?? 0)
      edit(() => {
        const route = sequence.routing(n)
        if (value) route.to = value
        else delete route.to
        sequence.setRouting(n, route)
      })
    }}>
      <option value="0" .selected=${live(!to)}>No Output</option>
      ${channelNumbers.filter(i => i !== n).map(i => html`<option value=${i} .selected=${live(i === to)}>${sequence.channelLabel(i)}</option>`)}
    </select></label>`
      : html`<label class="routing" title=${legacyNames[target]}><span>Audio To</span>
    ${indexedSelect({ label: label + ' Audio To' }, target ? names : legacyNames, target, i => project.routeAudio(n, audioDestinations[i]!), target ? 1 : 0)}
  </label>`
  }`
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
  .midi-to select {color:#8debd4}
  .routing option,.routing optgroup {color:#e0e8ef;background:#122027;font-size:13px}
  .routing option:disabled {color:#9faeb9}
  .routing select:hover,.routing select:focus-visible {border-color:#8debd4}
`
