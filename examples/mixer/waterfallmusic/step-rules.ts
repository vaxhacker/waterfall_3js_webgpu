import { css, html, LitElement, type PropertyValues } from 'lit'

/** A bit per excluded row. Paint a whole group of cells as one undoable edit. */
export class StepRules extends LitElement {
  static override properties = {
    masks: {
      attribute: false,
      hasChanged: (a: number[], b?: number[]) => !b || b.length !== a.length || a.some((v, i) => v !== b[i]),
    },
    rows: { type: Number },
    label: {},
    readMasks: { attribute: false, hasChanged: () => false },
    commit: { attribute: false, hasChanged: () => false },
    selected: { state: true },
  }
  declare masks: number[]
  declare rows: number
  declare label: string
  declare readMasks?: () => number[]
  declare commit: (a: number[]) => void
  declare private selected: number
  private edit?: { id: number; mask: number[]; remove: boolean; col: number; row: number } | undefined
  constructor() {
    super()
    this.masks = []
    this.rows = 8
    this.label = 'Rules'
    this.selected = 0
  }
  protected override willUpdate(changes: PropertyValues) {
    if (['label', 'rows', 'masks'].some(key => changes.has(key))) {
      this.edit = undefined
      this.selected = Math.min(this.selected, Math.max(0, this.masks.length * this.rows - 1))
    }
  }
  private toggle(a: number[], col: number, bit: number, remove: boolean) {
    const next = remove ? (a[col]! | bit) >>> 0 : (a[col]! & ~bit) >>> 0
    const all = 2 ** this.rows - 1
    if ((next & all) >>> 0 !== all) a[col] = next
  }
  private paint(e: PointerEvent) {
    if (!e.isPrimary) return
    const node = e.currentTarget as HTMLElement
    const box = node.getBoundingClientRect()
    const col = Math.max(
      0,
      Math.min(this.masks.length - 1, Math.floor(((e.clientX - box.left) * this.masks.length) / box.width)),
    )
    const row = Math.max(
      0,
      Math.min(this.rows - 1, Math.floor(((box.bottom - e.clientY) * this.rows) / box.height)),
    )
    const bit = 1 << row
    if (e.type === 'pointerdown') {
      if (e.button || this.edit) return
      const mask = (this.readMasks?.() ?? this.masks).slice()
      if (mask.length !== this.masks.length) return
      node.setPointerCapture(e.pointerId)
      this.edit = { id: e.pointerId, mask, remove: !(mask[col]! & bit), col, row }
    }
    if (!this.edit || e.pointerId !== this.edit.id) return
    e.preventDefault()
    this.selected = (this.rows - 1 - row) * this.masks.length + col
    const { mask, remove, col: fromCol, row: fromRow } = this.edit
    // Pointer events can skip entire columns, particularly at 32 steps.
    const dx = col - fromCol
    const dy = row - fromRow
    const distance = Math.max(Math.abs(dx), Math.abs(dy))
    for (let i = 1; i < distance; i++) {
      const x = Math.round(fromCol + (dx * i) / distance)
      const y = Math.round(fromRow + (dy * i) / distance)
      this.toggle(mask, x, 1 << y, remove)
    }
    this.edit.col = col
    this.edit.row = row
    this.toggle(mask, col, bit, remove)
    this.requestUpdate()
    if (e.type === 'pointerup') {
      this.edit = undefined
      this.commit(mask)
    }
  }
  private cancel(e?: PointerEvent) {
    if (e && this.edit?.id !== e.pointerId) return
    this.edit = undefined
    this.requestUpdate()
  }
  private key(e: KeyboardEvent) {
    if (e.key === 'Escape' && this.edit) {
      e.preventDefault()
      e.stopPropagation()
      this.cancel()
      return
    }
    const n = this.masks.length
    const delta = ({ ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 } as Record<string, number>)[
      e.key
    ]
    if (!delta) return
    e.preventDefault()
    this.selected = Math.max(0, Math.min(this.rows * n - 1, this.selected + delta))
    this.renderRoot.querySelectorAll('button')[this.selected]?.focus()
  }
  protected override render() {
    const a = this.edit?.mask ?? this.masks
    return html`<div role="group" aria-label=${this.label} style=${'--columns:' + a.length + ';--rows:' + this.rows}
      @keydown=${this.key} @pointerdown=${this.paint} @pointermove=${this.paint} @pointerup=${this.paint}
      @pointercancel=${this.cancel} @lostpointercapture=${this.cancel}>
    ${Array.from({ length: this.rows * a.length }, (_, i) => {
      const col = i % a.length,
        row = this.rows - 1 - Math.floor(i / a.length),
        bit = 1 << row
      const included = !(a[col]! & bit)
      return html`<button type="button" title=${'Step ' + (col + 1) + ' · Row ' + (row + 1)} aria-pressed=${included}
        aria-label=${'Allow step ' + (col + 1) + ' row ' + (row + 1)} tabindex=${i === this.selected ? 0 : -1}
        @click=${(e: MouseEvent) => {
          if (!e.detail) {
            const next = (this.readMasks?.() ?? this.masks).slice()
            if (next.length !== this.masks.length) return
            this.toggle(next, col, bit, !(next[col]! & bit))
            this.commit(next)
          }
        }}></button>`
    })}
   </div>`
  }
  static override styles = css`
  :host{display:block;min-width:0}
  div{display:grid;grid-template-columns:repeat(var(--columns),minmax(0,1fr));grid-template-rows:repeat(var(--rows),1fr);
  gap:2px;height:clamp(160px,25vw,235px);background:#081820;touch-action:none;user-select:none;cursor:crosshair}
  button{min-height:0;min-width:0;border:none;border-radius:2px;background:repeating-linear-gradient(-45deg,#33212c,#33212c 3px,#622b37 3px,#622b37 4px);padding:0;cursor:inherit}
  button[aria-pressed=true]{background:color-mix(in srgb,var(--signal,#65e6d2) 48%,#132732)}
  button:is(:hover,:focus-visible){outline:2px solid white;z-index:1}
 `
}
export function registerStepRules() {
  if (!customElements.get('music-step-rules')) customElements.define('music-step-rules', StepRules)
}
