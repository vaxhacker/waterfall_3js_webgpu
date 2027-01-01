import { html, nothing } from 'lit'
import { videoLayers } from '@waterfallsim/studio/scene/switcher'
import type { Transition } from '@waterfallsim/studio/scene/slides'

export const blends = { through: 'Through water', zones: 'Material zones' }
const effects = ['Iris', 'Wipe', 'Bitshift', 'Ring mod'] satisfies Transition[]

/** Both editors offer the same devices, followed by the modes their host supports.
 * The fader can preview a switch without taking it live. A cue edits the tour draft. */
export function transitionOptions(host: 'mix' | 'tour', selected: string, video?: string, exit = true) {
  const option = (value: string, label = value) => html`<option value=${value} .selected=${value === selected}>${label}</option>`
  const mix = host === 'mix'
  const switcher = mix ? 'video' : 'Video transition'
  return html`
    <optgroup label="Morpheus">
      ${option('Soft morph')}${option('Cascade morph')}
    </optgroup>
    ${exit || selected === switcher ? html`<option value=${switcher} .selected=${selected === switcher} ?disabled=${!exit}
      >${video ? 'TOASTER · ' + video : 'TOASTER'}</option>` : nothing}
    ${mix ? html`
      <optgroup label="Align scenes">${option('Match')}</optgroup>
      <optgroup label="Reveal through surfaces">
        ${option('through', blends.through)}${option('zones', blends.zones)}
      </optgroup>
      <optgroup label="Video layer">${videoLayers.map(name => option(name))}</optgroup>
    ` : html`
      <optgroup label="Cuts & fades">${option('Cut')}${option('Match')}${option('Fade')}</optgroup>
      <optgroup label="Scene effects">${effects.map(name => option(name))}</optgroup>
    `}`
}
