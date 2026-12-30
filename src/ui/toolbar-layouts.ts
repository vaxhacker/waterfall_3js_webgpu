import { html, LitElement, nothing, svg } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/face-picker'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import { barIds, type BarId, type ToolbarConfig, type ToolbarLayout } from '@waterfallsim/studio/ui/toolbar-config'
import styles from './styles/toolbar-layouts.css'

// Width, automatic x and y, and ink in a miniature 16:9 viewport.
const marks: Record<BarId, [number, number, number, string]> = {
  apps: [20, .5, .76, '#95c5ff'], scene: [21, .5, 0, '#e3f4f7'],
  utilities: [16, 1, 0, '#fff0b0'], tools: [32, .5, 1, '#5dfbe1'],
  readouts: [11, 0, 1, '#e3f4f7'], corner: [9, 1, 1, '#e3f4f7'],
}

export function toolbarMiniature({ bars, orb }: ToolbarLayout) {
  const box = (id: BarId) => {
    const [length, x, y, fill] = marks[id]
    const place = bars[id], edge = place?.edge
    const vertical = id !== 'scene' && (edge === 'left' || edge === 'right')
    const w = vertical ? 4 : length, h = vertical ? Math.min(length, 24) : 4
    const u = edge === 'left' ? 0 : edge === 'right' ? 1 : place?.x ?? x
    const v = edge === 'top' ? 0 : edge === 'bottom' ? 1 : place?.y ?? y
    return { x: 4 + u * (72 - w), y: 4 + v * (37 - h), w, h, fill }
  }
  const home = box('utilities')
  const cx = orb ? orb.endsWith('left') ? 6 : 74 : home.x + home.w / 2
  const cy = orb ? orb.startsWith('top') ? 6 : 39 : home.y + home.h / 2
  return svg`<svg viewBox="0 0 80 45" width="72" height="41" aria-hidden="true">
    <rect width="80" height="45" rx="6" fill="#102b36"/>
    <path fill="#205061" d="M1 29L18 14L32 19L46 11L62 25L79 16V38H1Z"/>
    <path fill="#377888" d="M29 18L48 16L47 29L54 34H23L32 29Z"/>
    <path fill="#518790" d="M8 33Q39 29 72 33Q42 40 8 33"/>
    ${barIds.map(id => {
      const { x, y, w, h, fill } = box(id)
      return svg`<rect x=${x} y=${y} width=${w} height=${h} rx="2" fill=${fill} stroke="#061422" stroke-width=".8"/>`
    })}
    <circle cx=${cx} cy=${cy} r="3.5" fill="#79f6ff" stroke="#072638"/>
    <circle cx=${cx - .8} cy=${cy - .8} r="1.3" fill="white"/>
  </svg>`
}

/** This view shares the shell's workspace. Opening it never edits a scene. */
export class ToolbarLayouts extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { config: { attribute: false }, current: { attribute: false } }
  declare config: ToolbarConfig
  declare current: ToolbarLayout
  private catalog?: ToolbarConfig['catalog']
  private options: FaceChoice[] = []
  private error = ''

  private changed() {
    this.error = ''
    this.requestUpdate()
    emit(this, 'layout-change', undefined)
  }

  private save(event: SubmitEvent) {
    event.preventDefault()
    const input = this.renderRoot.querySelector('input')!
    this.error = this.config.save(input.value.trim()) ?? ''
    if (this.error) input.focus()
    else input.value = ''
    this.requestUpdate()
  }

  protected override render() {
    const config = this.config
    if (!config) return nothing
    const selected = config.selected
    if (this.catalog !== config.catalog) {
      // Saving or removing a layout replaces the catalog. Selecting,
      // dragging and undoing only change which diagram is active.
      const saved = new Set(config.personal)
      this.catalog = config.catalog
      this.options = config.catalog.presets.map(p => {
        const image = toolbarMiniature(p.layout)
        return { id: p.name, label: p.name, diagram: image, thumbnail: image,
          group: saved.has(p) ? 'Saved layouts' : '' }
      })
    }
    return html`<section aria-label="Toolbar layouts">
      <header><strong>Toolbar layout</strong>
        ${config.canUndo ? html`<button aria-label="Undo layout" @click=${() => {
          config.undo()
          this.changed()
        }}>${icon('undo', 15)} Undo</button>` : nothing}
      </header>
      <div class="row">
        <face-picker label="Toolbar layout" .value=${selected?.name} placeholder="Custom"
          .placeholderImage=${selected ? undefined : toolbarMiniature(config.current)}
          .options=${this.options} @choose=${(event: CustomEvent<string>) => {
            event.stopPropagation()
            config.choose(event.detail)
            this.changed()
          }}></face-picker>
        ${selected && config.personal.includes(selected) ? html`<button class="remove"
          aria-label=${'Remove layout ' + selected.name} title="Remove saved layout"
          @click=${() => {
            config.remove(selected)
            this.error = ''
            this.requestUpdate()
          }}>${icon('close', 16)}</button>` : nothing}
      </div>
      <form @submit=${this.save}>
        <input aria-label="Layout name" maxlength="40" placeholder="Name this layout" autocomplete="off">
        <button type="submit" aria-label="Save layout">${icon('plus', 15)} Save</button>
      </form>
      <small>Applies across scenes. Only the bars and Apps orb move.</small>
      <small role="status">${this.error || config.message}</small>
    </section>`
  }
}
customElements.define('toolbar-layouts', ToolbarLayouts)
