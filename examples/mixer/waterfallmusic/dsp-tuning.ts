import { css, html, LitElement, nothing } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import type { defineTuning, DspParameter, DspValues } from '@waterfallsim/studio/scene/dsp-tuning'
import { controlStyles } from '@waterfallsim/studio/ui/control-styles'
import { downloadText, readJSON } from '@waterfallsim/studio/ui/json-files'
import { numberInput } from '@waterfallsim/studio/ui/number-field'
import { rangeInput } from '@waterfallsim/sdk/controls/range'
import { rowMenu } from '@waterfallmusic/sdk/choice'

const controls = css`
  :host{display:block;min-width:0;font:inherit;color:inherit}
  button,input[type=number]{border:1px solid currentColor;border-radius:5px;
    min-height:36px;min-width:0;padding:4px 9px;color:inherit;background:transparent;font:inherit}
  button:disabled{opacity:.5}
  @media(pointer:coarse){button,input[type=number]{min-height:44px}}
`

/** Controlled numeric editor. The slider uses the suggested increment,
 * while the adjacent field accepts arbitrary precision within the bounds. */
export class DspParameterControl extends LitElement {
  static override properties = { parameter: { attribute: false }, value: { type: Number } }
  static override styles = [
    ...controlStyles,
    controls,
    css`
    :host{display:grid;gap:4px;align-content:start;padding:10px;background:#102027;
      color:#d8e6e6;border-radius:6px;color-scheme:dark}
    .pair{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    b,input[type=range]{flex:1;min-width:48px}
    input[type=range]{width:100%;accent-color:#80ead8;margin:0;min-height:32px}
    input[type=number]{width:8em;font:13px ui-monospace,monospace;color:#80ead8;border-color:#52737b}
    button{font-size:12px;color:#ffca81}
  `,
  ]
  declare parameter: DspParameter
  declare value: number

  protected override render() {
    const { parameter: spec, value } = this
    if (!spec) return nothing
    const change = (detail: number) => this.dispatchEvent(new CustomEvent('value-change', { detail }))
    const props = { ...spec, value, change }
    return html`<div class="pair"><b>${spec.label}</b>
      ${numberInput({ ...props, name: spec.label + ' ' + spec.unit, retainFocus: true })}
      <span>${spec.unit}</span></div>
      <div class="pair">${rangeInput(props)}
        <button part="key" type="button" aria-label=${'Reset ' + spec.label} ?disabled=${value === spec.initial}
          title=${'Default ' + spec.initial + ' ' + spec.unit} @click=${() => change(spec.initial)}>Reset</button>
      </div>`
  }
}
customElements.define('dsp-parameter', DspParameterControl)

/** A host owns the active snapshot. No scene or device dependencies. */
export class DspTuningEditor extends LitElement {
  static override properties = {
    schema: { attribute: false },
    values: { attribute: false },
    group: { attribute: false },
    error: { state: true },
  }
  static override styles = [
    ...controlStyles,
    controls,
    css`
    .tools{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:9px}
    music-dropdown{flex:1 1 140px;font-weight:bold}
    .grid{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,255px),1fr))}
    [role=alert]{overflow-wrap:anywhere;font-weight:bold;margin-bottom:8px}
    span{font-variant-numeric:tabular-nums}
  `,
  ]
  declare schema: ReturnType<typeof defineTuning>
  declare values: DspValues
  declare group?: string
  declare private error?: string
  private revision = 0

  private change(values: DspValues) {
    this.revision++
    this.error = ''
    this.dispatchEvent(new CustomEvent('tuning-change', { detail: values, bubbles: true, composed: true }))
  }

  private async open(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    const revision = ++this.revision
    const { schema, values } = this
    try {
      const text = await readJSON(file)
      if (this.isConnected && revision === this.revision && schema === this.schema && values === this.values)
        this.change(schema.read(text))
    } catch (e) {
      if (revision === this.revision)
        this.error = e instanceof SyntaxError ? 'Choose a valid JSON profile.' : String(e)
    }
  }

  protected override render() {
    const { schema, values } = this
    if (!schema || !values) return nothing
    const groups = Object.keys(schema.groups)
    const name = this.group && groups.includes(this.group) ? this.group : groups[0]!
    const active = schema.groups[name]!
    const changes = (id: string) =>
      Object.keys(schema.defaults[id]!).filter(key => schema.defaults[id]![key] !== values[id]![key]).length
    const count = groups.reduce((n, id) => n + changes(id), 0)
    const edit = (patch: Readonly<Record<string, number>>) =>
      this.change(schema.create({ ...this.values, [name]: patch }))
    return html`<div class="tools">
      ${rowMenu(
        html,
        { label: 'Parameter group', part: 'menu' },
        groups.map(id => ({
          id,
          label: schema.groups[id]!.label,
          detail: changes(id) ? String(changes(id)) : '',
        })),
        name,
        id => {
          this.group = id
        },
      )}
      <span role="status">${count ? count + ' changed' : 'Stock'}</span>
      <button part="key" type="button" ?disabled=${!changes(name)} @click=${() => edit(schema.defaults[name]!)}>Reset group</button>
      <button part="key" type="button" ?disabled=${!count} @click=${() => this.change(schema.defaults)}>Reset all</button>
      <input type="file" accept=".json,application/json" hidden @change=${this.open}>
      <button part="key" type="button" @click=${() => this.renderRoot.querySelector('input')?.click()}>Load profile</button>
      <button part="key" type="button" @click=${() => downloadText(schema.write(values), schema.id + '.tuning.json', 'json')}>Save profile</button>
    </div>
    ${this.error ? html`<div role="alert">${this.error}</div>` : nothing}
    <div class="grid">${keyed(
      name,
      Object.entries(active.parameters).map(
        ([key, spec]) => html`
      <dsp-parameter exportparts="key" .parameter=${spec} .value=${values[name]![key]}
        @value-change=${(e: CustomEvent<number>) => edit({ ...this.values[name], [key]: e.detail })}>
      </dsp-parameter>`,
      ),
    )}</div>`
  }
}
customElements.define('dsp-tuning-editor', DspTuningEditor)
