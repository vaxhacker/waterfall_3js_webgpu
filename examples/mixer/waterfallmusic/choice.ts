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
  /** Lets the panel around a nested editor style it with ::part. */
  readonly part?: string | undefined
  readonly grouped?: boolean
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
    return html`<select part=${field.part ?? nothing} class=${field.class ?? nothing} style=${field.style ?? nothing} aria-label=${label}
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
  return html`<music-dropdown ?data-grouped=${field.grouped} part=${field.part ?? nothing} class=${field.class ?? nothing} style=${field.style ?? nothing} .label=${label}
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

export interface KeyField extends Omit<MenuField, 'placeholder'> {
  /** On, off or partly on. Leave it out for a key that only acts. */
  readonly pressed?: boolean | 'mixed' | undefined
  /** The one that plays now in a row of keys. */
  readonly current?: boolean | 'step' | undefined
  /** The panel's own data-* attributes, for its styles. True writes an empty
   * one. False and undefined leave it out. */
  readonly data?: Readonly<Record<string, string | number | boolean | undefined>> | undefined
  /** Hears the keys that a button has no use for, such as arrows. */
  readonly keydown?: ((event: KeyboardEvent) => void) | undefined
}

// Lit keeps one template for each strings object. Panels differ in the data-*
// names they use, so every set of names gets one strings object, made once.
const shapes = new Map<string, TemplateStringsArray>()
function shape(open: string, close: string, names: readonly string[]) {
  const id = [open, ...names].join(' ')
  let strings = shapes.get(id)
  if (!strings) {
    const parts = [...names.map((name, i) => (i ? ' ' : `<${open} `) + name + '='), '>', `</${close}>`]
    // Lit takes the raw strings as the sign that code wrote them, as its static html does.
    strings = Object.assign(parts, { raw: parts })
    shapes.set(id, strings)
  }
  return strings
}

/** A push button that a panel lays out and colours like a native one. The panel
 * keeps what is on and draws the key again.
 *
 * A key that shows only a symbol, such as − or ›, says its name on hover.
 *
 * A host that has not registered music-key gets a native button. Style both with
 * `:is(button, music-key)`, and the ring with
 * `:is(button:focus-visible, music-key[data-ring])`. */
export function keyButton(
  html: typeof litHtml,
  key: KeyField,
  content: unknown,
  act: (event: Event) => void,
) {
  const marks = Object.entries(key.data ?? {})
  const own = !!globalThis.customElements?.get('music-key')
  const names = [
    ...(own ? ['label', 'hint'] : ['aria-label', 'title']),
    'class',
    'style',
    'data-setting',
    'aria-pressed',
    'aria-current',
    '?disabled',
    '@click',
    '@keydown',
    ...marks.map(([name]) => 'data-' + name),
  ]
  return html(
    own ? shape('music-key', 'music-key', names) : shape('button type="button"', 'button', names),
    key.label,
    key.hint ?? (typeof content === 'string' && !/[\p{L}\p{N}]/u.test(content) ? key.label : nothing),
    key.class ?? nothing,
    key.style ?? nothing,
    key.setting ?? nothing,
    key.pressed ?? nothing,
    key.current ?? nothing,
    !!key.disabled,
    act,
    key.keydown,
    ...marks.map(([, value]) => (value === true ? '' : value === false ? nothing : (value ?? nothing))),
    content,
  )
}
