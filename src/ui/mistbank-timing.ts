import { html, type TemplateResult } from 'lit'
import { deviceKeys, insertOwners } from '@waterfallsim/studio/scene/insert-design'
import { mistbankOptions } from '@waterfallsim/studio/scene/mistbank-design'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import '@waterfallsim/studio/ui/beat-strip'
import { emit } from '@waterfallsim/studio/ui/events'
import { mistDelay, mistScale } from '@waterfallsim/studio/ui/mistbank-clock'
import { choicePath } from '@waterfallsim/studio/ui/picture-choice'

// Three straight intervals fit the same space as two dotted ones.
// Six straight intervals show the complete triplet grouping as well.
const feels = mistbankOptions.audioMistFeel.map((label, i) => {
  const count = [6, 9, 4][i] ?? 6
  const strokes = Array.from({ length: count }, (_, n) =>
    `M${3 + n * 66 / count} 17V${n ? 6 : 2}`).join('')
  return { id: String(i), label, picture: choicePath(`M3 17H69${strokes}`, '0 0 72 20') }
})

/** Same clock in a strip, its pin, and the setting inspector. */
export function mistTiming(key: Parameter, label: string, s: Settings, base: Settings,
  scene: object | undefined, routing: TemplateResult) {
  const owner = insertOwners.get(key)
  if (owner?.key === 'audioMistClock') return html`<beat-strip .scene=${scene} .param=${key} .label=${label}
    .value=${base[key]} .live=${s[key]} .scale=${mistScale} .ms=${mistDelay(key, s)}
    .hint=${advice[key]}>${routing}</beat-strip>`
  if (owner?.key !== 'audioMistFeel') return
  const clock = s[deviceKeys(owner.id).audioMistClock]
  const selected = Math.round(base[key]), live = Math.round(s[key])
  const state = Math.round(clock) === 0 ? 'Saved for sync'
    : live !== selected ? `Live ${mistbankOptions.audioMistFeel[live]}` : ''
  return html`<div class="device-choice mist-feel" ?data-rest=${Math.round(clock) === 0}>
    <span data-tip=${advice[key]}>${label}${state && ` · ${state}`}</span>
    <picture-choice .label=${label} .hint=${advice[key]} .options=${feels} .setting=${key}
      .value=${String(selected)} @choose=${(e: CustomEvent<string>) => {
        e.stopPropagation()
        if (Number(e.detail) !== selected) emit(e.currentTarget as Element, 'tune', { [key]: Number(e.detail) })
      }}></picture-choice>
    ${routing}
  </div>`
}
