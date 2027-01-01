import { css, html, LitElement, nothing } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import type { DropRow } from '@waterfallmusic/sdk/dropdown'
import '@waterfallmusic/sdk/dropdown'

export interface RouteChoice {
  readonly id: string
  /** Set when only the tap changes. */
  readonly point?: string
}

/** A captioned routing choice made of drop-downs. Once a source is chosen, a
 * second one says where it is tapped, such as before or after its effects.
 * The host owns the routes and gets `route-choose` with a RouteChoice. */
export class MusicRouteMenu extends LitElement {
  static override properties = {
    label: {},
    caption: {},
    text: {},
    hint: {},
    value: {},
    more: { type: Number },
    rows: { attribute: false },
    point: {},
    pointLabel: {},
    points: { attribute: false },
  }
  declare label: string
  declare caption: string
  declare text: string
  declare hint?: string | undefined
  declare value: string
  declare more?: number
  declare rows: () => readonly DropRow[]
  /** The current tap. Leave it out while there is no source. */
  declare point?: string | undefined
  declare pointLabel?: string
  declare points?: () => readonly DropRow[]

  static override styles = css`
    :host { display: grid; gap: 2px; min-width: 0; }
    .caption { font: 600 10px/1.2 system-ui, sans-serif; letter-spacing: .03em; }
  `

  choice(tap: boolean) {
    return this.renderRoot.querySelectorAll('music-dropdown')[tap ? 1 : 0]
  }
  protected override render() {
    const { label, caption, text, hint, value, more, rows, point } = this
    const tap = point === undefined ? undefined : this.points?.().find(({ id }) => id === point)
    const full = [caption + ' ' + text, tap?.label, hint].filter(Boolean).join(' · ')
    return html`<span class="caption" aria-hidden="true">${caption}</span>
      <music-dropdown .label=${label} .text=${text} .hint=${full} .value=${value} .more=${more} .rows=${rows}
        @drop-choose=${({ detail: id }: CustomEvent<string>) =>
          emit<RouteChoice>(this, 'route-choose', { id })}></music-dropdown>
      ${
        tap
          ? html`<music-dropdown .label=${this.pointLabel ?? label} .text=${tap.label} .hint=${full}
              .value=${tap.id} .rows=${this.points}
              @drop-choose=${({ detail }: CustomEvent<string>) =>
                emit<RouteChoice>(this, 'route-choose', { id: value, point: detail })}></music-dropdown>`
          : nothing
      }`
  }
}
customElements.define('music-route-menu', MusicRouteMenu)
