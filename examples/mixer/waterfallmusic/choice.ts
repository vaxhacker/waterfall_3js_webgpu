import type { html as litHtml } from 'lit'
import type { DropRow } from '@waterfallmusic/sdk/dropdown'

// The instrument banks also load without Lit, so a face passes its own `html`.
// This is Lit's `nothing`, which leaves an attribute out.
const nothing = Symbol.for('lit-nothing')

export interface MenuField {
  /** The accessible name. */
  readonly label: string
  readonly hint?: string | undefined
  /** The setting it edits, for mapping and help. */
  readonly setting?: string | undefined
  /** Shown while the value is none of the choices. */
  readonly placeholder?: string | undefined
  readonly disabled?: boolean | undefined
  readonly class?: string | undefined
  readonly style?: string | undefined
}

/** A Dial fits as it is. Spread it to change its label or add a hint. */
export interface ChoiceField extends MenuField {
  readonly choices?: readonly string[] | undefined
  /** The value of the first choice. The others count up in steps. */
  readonly min?: number | undefined
  readonly step?: number | undefined
  /** Values that the list leaves out. */
  readonly reserved?: readonly number[] | undefined
}

const nameOf = ({ label, detail }: DropRow) => (detail ? label + ' · ' + detail : label)

/** A drop-down that a panel lays out and colours like a native select. The panel
 * keeps the choice and gets the id of the picked row.
 *
 * A host that has not registered music-dropdown gets a native select. Style both
 * with `:is(select, music-dropdown)`. */
export function rowMenu(
  html: typeof litHtml,
  field: MenuField,
  rows: readonly DropRow[],
  value: string,
  choose: (id: string, event: Event) => void,
) {
  const { label, hint, setting, placeholder, disabled = false } = field
  const row = rows.find(({ id }) => id === value) ?? (placeholder === undefined ? rows[0] : undefined)
  const id = row?.id ?? ''
  const pick = (id: string, event: Event) => {
    if (rows.some(row => row.id === id && !row.blocked)) choose(id, event)
  }
  if (!globalThis.customElements?.get('music-dropdown'))
    return html`<select class=${field.class ?? nothing} style=${field.style ?? nothing} aria-label=${label}
      title=${hint ?? label} data-setting=${setting ?? nothing} ?disabled=${disabled}
      @change=${(event: Event) => {
        const select = event.currentTarget as HTMLSelectElement
        const picked = select.value
        // Lit compares with what it drew last. The panel draws the new choice.
        select.value = id
        pick(picked, event)
      }}>
      ${rows.map(row => html`<option value=${row.id} ?disabled=${!!row.blocked} .selected=${row.id === id}>${nameOf(row)}</option>`)}
      ${row ? null : html`<option value="" disabled hidden .selected=${true}>${placeholder}</option>`}
    </select>`
  // The widest name sets the width. Chrome counts four spaces before a grouped one.
  const names = rows.map(row => (row.group ? '    ' : '') + nameOf(row))
  return html`<music-dropdown class=${field.class ?? nothing} style=${field.style ?? nothing} .label=${label}
    .hint=${hint} .setting=${setting} .disabled=${disabled} .value=${id} .text=${row ? nameOf(row) : placeholder}
    .fit=${[...names, placeholder].join('\n')} .rows=${() => rows}
    @drop-choose=${(event: CustomEvent<string>) => {
      event.stopPropagation()
      pick(event.detail, event)
    }}></music-dropdown>`
}

/** One numbered setting with a fixed list of choices, such as a waveform. */
export function choiceMenu(
  html: typeof litHtml,
  field: ChoiceField,
  value: number,
  change: (value: number, event: Event) => void,
) {
  const { choices = [], min = 0, step = 1, reserved } = field
  const rows = choices.flatMap((label, i) => {
    const code = min + i * step
    return reserved?.includes(code) ? [] : { id: String(code), label }
  })
  return rowMenu(html, field, rows, String(value), (id, event) => change(Number(id), event))
}

/** What keptMenu puts in a panel. */
export type KeptMenu = HTMLElement & { value: string; text: string }

/** A list that only another control of the panel reads, such as what a button
 * loads. The element keeps the choice itself and nothing is saved. */
export function keptMenu(html: typeof litHtml, field: MenuField, rows: readonly DropRow[]) {
  return rowMenu(html, field, rows, rows[0]!.id, (value, { currentTarget }) => {
    const menu = currentTarget as KeptMenu
    menu.value = value
    menu.text = nameOf(rows.find(({ id }) => id === value)!)
  })
}
