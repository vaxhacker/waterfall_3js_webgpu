import { knobKey, knobTurn } from '@waterfallsim/studio/ui/knob-response'
import { choiceMenu, keyButton } from '@waterfallmusic/sdk/choice'
import { defaultsFor, deviceView, patchFor } from '@waterfallmusic/sdk/devices/bank'
import { registerOneWave } from '@waterfallmusic/sdk/devices/one-panel'
import { registerPads } from '@waterfallmusic/sdk/devices/pad-view'
import { registerStepLane } from '@waterfallmusic/sdk/step-lane'
import type { Device, Face, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { openValue, slotKey } from '@waterfallmusic/sdk/devices/types'
import { guitarDevices } from '@waterfallmusic/sdk/guitar/devices'
import { registerGuitar } from '@waterfallmusic/sdk/guitar/face'
import { illustratedDial } from '@waterfallmusic/sdk/illustrated'
import type { StepSequence } from '@waterfallmusic/sdk/sequence'
import { rangeInput } from '@waterfallsim/sdk/controls'
import { html, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'

// A transport tick changes the playhead without changing the programs.
// Validate each factory bank once, including the larger scene memories.
const banks = new WeakMap<Device, Patch[]>()

// Redrawing the monitor must not encode an entire performance every
// frame. A delayed or recalled first lap can differ from the steady one.
const monitored = new WeakMap<
  StepSequence,
  {
    revision: number
    lap: number
    packets: ReturnType<NonNullable<Face['outputMessages']>>
  }
>()
export function monitorOutput(sequence: StepSequence, position?: number) {
  const revision = sequence.scheduleVersion
  const lap = position === undefined ? Infinity : sequence.heardLap(position)
  const cached = monitored.get(sequence)
  if (cached?.revision === revision && cached.lap === lap) return cached.packets
  const read = () => sequence.messages().map(({ seconds, bytes }) => ({ seconds, bytes }))
  const packets = lap === Infinity ? read() : sequence.laps(read, lap, lap)[0]!
  monitored.set(sequence, { revision, lap, packets })
  return packets
}

/** The host owns accessible numeric controls. Devices supply their own
 * interactive instrument face and can use the same change callback. */
export function devicePanel(
  d: Device,
  sequence: StepSequence,
  n: number,
  tick: number,
  patch: Patch,
  now: () => number,
) {
  const change = (values: Patch, expected?: Patch) => {
    const chain = sequence.chain(n)
    if (!chain.order.includes(d.id)) return
    if (expected && Object.entries(expected).some(([key, value]) => chain.patches?.[d.id]?.[key] !== value))
      return
    sequence.editChain(n, { configure: d.id, patch: values })
  }
  return drawPanel(d, sequence.score(n, d.id), patch, change, tick, now, sequence, false, {
    readPatch: () => sequence.chain(n).patches?.[d.id] ?? patch,
    outputMessages: () => monitorOutput(sequence),
  })
}

type PanelOptions = Pick<
  Face,
  'audition' | 'copy' | 'player' | 'outputMessages' | 'readPatch' | 'titled' | 'now'
>

/** Mount a channel device in an independent host. The supplied snapshot
 * stays read-only. An edit is a partial patch and may carry preconditions
 * for a long gesture whose starting patch could have changed. */
export function rackPanel(
  device: Device,
  score: Score,
  patch: Patch,
  change: Face['change'],
  options: PanelOptions & { tick?: number } = {},
) {
  return preparePanel(device, score, patch, change, options)(options.tick ?? 0)
}

/** A visible chain can draw many playhead positions from one validated
 * snapshot. The next edit replaces this reader and its private patch. */
export function preparePanel(
  device: Device,
  score: Score,
  patch: Patch,
  change: Face['change'],
  { now = () => -1, titled, audition, copy, player, outputMessages, readPatch }: PanelOptions,
) {
  const own = { audition, copy, player, outputMessages, readPatch }
  const values = patchFor(device, patch)
  return (tick: number) => drawPanel(device, score, values, change, tick, now, change, titled, own)
}

function drawPanel(
  d: Device,
  score: Score,
  patch: Patch,
  change: Face['change'],
  tick: number,
  now: () => number,
  owner: object,
  /** The titlebar around it shows the name and the presets. */
  titled = false,
  desk: Pick<Face, 'audition' | 'copy' | 'player' | 'outputMessages' | 'readPatch'> = {},
) {
  const n = score.channel
  // The guitar face owns its power and program selector where no titlebar has them.
  if (guitarDevices.some(model => model === d)) {
    registerGuitar()
    const before = deviceView(d, score, tick, now, patch)
    const reveal = (event: Event) => {
      const target = event.target
      if (!(target instanceof Element) || !target.closest('.deviceControls')) return
      const unit = event.currentTarget as HTMLElement
      const radio = unit.querySelector<HTMLInputElement>(
        target.closest('[data-advanced]')
          ? '.panelMode input[value=values]'
          : '.panelMode input:not([value])',
      )
      if (radio) radio.checked = true
    }
    return html`<div class="unit" @reveal-control=${reveal} data-model=${d.id} data-kind=${d.kind}>
      ${d.face({ ...before, html, svg, illustratedDial, patch, change, titled, ...desk })}
    </div>`
  }
  // Custom faces can own all edits while the host supplies program recall.
  const ownControls = d.panelOnly
  if (d.id === 'onewave') registerOneWave()
  if (d.id === 'legowelt') registerPads()
  if (d.id === 'riffle') registerStepLane()
  // A rack titlebar already compares and displays the program. Only
  // standalone faces need a second bank of fully expanded patches.
  let programs = titled ? [] : banks.get(d)
  if (!programs) {
    programs = d.presets.map(p => patchFor(d, p.patch))
    banks.set(d, programs)
  }
  const program = programs.findIndex(p =>
    d.dials.every(f => f.key === d.viewKey || p[f.key] === patch[f.key]),
  )
  const shown = (advanced: boolean) =>
    d.dials.filter(field => !field.hidden && !!field.advanced === advanced && (field.shown?.(patch) ?? true))
  const buildControls = (advanced: boolean) => {
    const fields = shown(advanced)
    if (!fields.length) return null
    return html`<div class="deviceControls" ?data-advanced=${advanced}>${fields.map(field => {
      const value = patch[field.key]!
      const name = d.title + ' ' + field.label
      const set = (v: number) => change({ [field.key]: openValue(field, v, value) })
      if (field.choices) {
        const picture = illustratedDial(field, value, set, name)
        if (picture)
          return html`<label data-control=${field.key} class="selector"><span>${field.label}</span>${picture}</label>`
        const index = value - field.min
        return html`<label data-control=${field.key} class="selector" title=${name}>
          <span>${field.label}</span>
          <span class="selectorCap" aria-hidden="true">
            ${field.choices.length === 2 ? html`<i data-position=${index}></i>` : null}
            ${field.choices[index]}
          </span>
          ${choiceMenu(html, { ...field, step: 1, label: name }, value, set)}
        </label>`
      }
      // A linear scale makes adjacent levels and numbered lanes easy to compare.
      // The dial and its index follow the same horizontal native range.
      const linear = advanced || /(?:level|gain|mix|pan|balance|volume|wet|dry|\d+)$/i.test(field.key)
      const span = field.max - field.min
      const position = span > 0 ? Math.min(1, Math.max(0, (value - field.min) / span)) : 0
      return html`<label data-control=${field.key} class=${linear ? 'rail' : 'dial'} title=${name}
        style=${`--travel:${position * 100}%;--angle:${position * 270 - 135}deg`}>
        ${linear ? null : html`<i aria-hidden="true"><b></b></i>`}
        <span>${field.label}</span>
        <output>${Number(value.toFixed(4))} ${field.unit ?? ''}</output>
        ${rangeInput({ ...field, response: linear ? 'slider' : 'dial', unit: field.unit ?? '', name, value, tip: field.label, change: set })}
      </label>`
    })}</div>`
  }
  const controls = (advanced: boolean) =>
    guard([d, owner, n, ...shown(advanced).flatMap(f => [f.key, patch[f.key]])], () =>
      buildControls(advanced),
    )
  // A device keeps the same view when moved, reordered or recalled.
  const view = Array.from(d.id).reduce((value, letter) => (value * 31 + letter.charCodeAt(0)) % 5, 0)
  const before = deviceView(d, score, tick, now, patch)
  const group = d.id + '-' + slotKey({ channel: n, copy: desk.copy })
  return html`<div class="unit" data-model=${d.id} data-kind=${d.kind} data-view=${view}
    style=${`--light:${d.accent};--surface:${d.surface};--cascade:var(--cascade-${view})`}>
    ${
      titled
        ? null
        : html`<div class="identity">
      <div>
        <svg aria-hidden="true" viewBox="0 0 44 46" fill="none" stroke="currentColor" stroke-width="3">
          <path d="M2 5h9q12 0 12 12v12q0 8 8 8h10M2 12h8q6 0 6 7v10q0 15 15 15h10M2 19h4q3 0 3 4v5q0 9 4 15"/>
          <path d="M22 2q8 4 8 15v9q0 4 4 4h7M33 2q4 6 4 15v6h4" opacity=".58"/>
        </svg>
        <small>WATERFALL · ${d.kind}</small>
        <h3>${d.title}</h3>
      </div>
      <label>Program <b aria-hidden="true">${program < 0 ? '––' : String(program + 1).padStart(2, '0')}</b>
        ${choiceMenu(
          html,
          { label: d.title + ' program', placeholder: 'Custom', choices: d.presets.map(p => p.name) },
          program,
          i => change(programs[i]!),
        )}
      </label>
      ${keyButton(html, { label: 'Reset' }, 'Reset', () => change(defaultsFor(d)))}
    </div>`
    }
    ${
      !ownControls && d.dials.some(f => f.advanced)
        ? html`<div class="panelMode" role="group" aria-label=${d.title + ' view'}>
      <label><input type="radio" name=${group} checked>Panel</label>
      <label><input type="radio" name=${group} value="values">Parameters</label>
    </div>`
        : null
    }
    <div class="art" data-device-ranges>${d.face({ ...before, html, svg, knobTurn, knobKey, illustratedDial, patch, change, ...desk })}</div>
    ${ownControls ? null : controls(false)}
    ${ownControls ? null : controls(true)}
  </div>`
}
