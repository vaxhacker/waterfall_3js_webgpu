import { html, type HTMLTemplateResult } from 'lit'

/** Named presets and a native custom RGB input. The host owns the choice and
 * layout. Style .swatch and .custom-color for the available space. */
export function colorPicker(options: {
  label: string
  value: string
  colors: Readonly<Record<string,string>>
}, change: (hex:string) => void): HTMLTemplateResult {
  const { label, value, colors } = options
  return html`<div class="color-picker" role="group" aria-label=${label}>
    ${Object.entries(colors).map(([name,hex]) => html`<button class="swatch" type="button"
      title=${name} aria-label=${label+' '+name} aria-pressed=${value.toLowerCase()===hex.toLowerCase()}
      @click=${() => change(hex)}><span style=${'display:block;background-color:'+hex+';width:1em;height:1em;border-radius:50%'}></span></button>`)}
    <input class="custom-color" type="color" aria-label=${'Custom '+label.toLowerCase()} title=${'Custom · '+value}
      .value=${value} @change=${(event: Event) => change((event.currentTarget as HTMLInputElement).value)}>
  </div>`
}
