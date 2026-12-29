import { html, nothing, type HTMLTemplateResult } from 'lit'

interface Toggle {
  text: string
  label?: string
  hint?: string | undefined
  setting?: string | undefined
  disabled?: boolean
  pressed: boolean
}

/** The owner supplies the current state and decides how toggling affects
 * the other settings in its group. */
export function toggleButton(button: Toggle, press: () => void): HTMLTemplateResult {
  return html`<button type="button" ?disabled=${button.disabled}
    data-setting=${button.setting ?? nothing} aria-label=${button.label ?? button.text}
    aria-pressed=${button.pressed} aria-description=${button.hint ?? nothing}
    @click=${press}>${button.text}</button>`
}
