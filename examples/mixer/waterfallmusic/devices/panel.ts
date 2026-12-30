import { html, svg, type TemplateResult } from 'lit'
import { indexedSelect, rangeInput, selectField } from '@waterfallsim/sdk/controls'
import { defaultsFor, patchFor } from '@waterfallmusic/sdk/devices/bank'
import type { Device, Patch } from '@waterfallmusic/sdk/devices/types'
import { openValue } from '@waterfallmusic/sdk/devices/types'
import type { StepSequence } from '@waterfallmusic/sdk/sequence'

/** The host owns accessible numeric controls. Devices supply their own
 * interactive instrument face and can use the same change callback. */
export function devicePanel(
  d: Device,
  sequence: StepSequence,
  n: number,
  tick: number,
  patch: Patch,
  now: () => number,
  bypass?: TemplateResult,
) {
  const change = (values: Patch, expected?: Patch) => {
    const chain = sequence.chain(n)
    if (!chain.order.includes(d.id)) return
    if (expected && Object.entries(expected).some(([key, value]) => chain.patches?.[d.id]?.[key] !== value))
      return
    sequence.editChain(n, { configure: d.id, patch: values })
  }
  const programs = d.presets.map(p => patchFor(d, p.patch))
  const program = programs.findIndex(p => d.dials.every(f => p[f.key] === patch[f.key]))
  const controls = (advanced: boolean) =>
    html`<div class="deviceControls">${d.dials
      .filter(field => !!field.advanced === advanced)
      .map(field => {
        const value = patch[field.key]!
        const name = d.title + ' ' + field.label
        return html`<label title=${name}>${field.label}
      ${
        field.choices
          ? selectField(
              { label: name },
              field.choices.map((label, i) =>
                field.reserved?.includes(field.min + i)
                  ? null
                  : html`<option value=${field.min + i} .selected=${field.min + i === value}>${label}</option>`,
              ),
              v => change({ [field.key]: Number(v) }),
            )
          : html`<output>${Number(value.toFixed(4))} ${field.unit ?? ''}</output>${rangeInput({ ...field, unit: field.unit ?? '', name, value, tip: field.label, change: v => change({ [field.key]: openValue(field, v, value) }) })}`
      }</label>`
      })}</div>`
  const before = sequence.score(n, d.id)
  return html`<div class="unit" data-model=${d.id} style=${'--light:' + d.accent + ';--surface:' + d.surface}>
    <div class="identity">${bypass ?? html`<small>${d.kind}</small>`}
      <label>Program ${indexedSelect(
        { label: d.title + ' program' },
        ['Custom', ...d.presets.map(p => p.name)],
        program + 1,
        i => {
          if (i) change(programs[i - 1]!)
        },
      )}</label>
      <button type="button" @click=${() => change(defaultsFor(d))}>Reset</button>
    </div>
    <div class="art">${d.face({ ...before, html, svg, patch, tick, change, now })}</div>
    ${controls(false)}
    <details><summary>How it works</summary><p>${d.help}</p></details>
    ${d.dials.some(f => f.advanced) ? html`<details><summary>Advanced values</summary>${controls(true)}</details>` : null}
  </div>`
}
