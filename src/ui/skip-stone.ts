import { html, LitElement, svg } from 'lit'
import {
  stoneColors,
  stoneProfiles,
  stoneShapes,
  stoneTints,
  type StoneColor,
  type StoneShape,
} from '@waterfallsim/studio/scene/stone'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import stoneStyles from './styles/skip-stone.css'

// Oblique silhouettes show the thickness of each profile as well as its outline.
const silhouettes: Record<StoneShape, string> = {
  Pebble: 'M5 19C4 12 16 7 28 6S52 7 58 15S50 29 37 30C21 32 7 28 5 19Z',
  Disc: 'M3 18A29 10 0 0 1 61 18L61 21A29 10 0 0 1 3 21Z',
  Oval: 'M2 24C-1 15 45 1 59 9S39 27 22 29C12 30 4 29 2 24Z',
  Wedge: 'M6 16Q4 8 15 6L57 13Q66 16 56 21L22 31Q13 34 10 28Z',
  Tile: 'M5 15L27 5Q30 4 33 5L58 13Q61 14 61 17V21Q61 22 58 23L37 32Q34 33 31 32L5 23Q3 22 3 20V18Q3 16 5 15Z',
  Cobble: 'M12 18C13 7 23 2 32 2C44 2 52 10 52 19C52 30 43 34 31 34S11 28 12 18Z',
}

const colorHex = (color: StoneColor) => `#${(stoneTints[color] || 0xa99e8e).toString(16).padStart(6, '0')}`

function stonePicture(shape: StoneShape) {
  const face = `face-${shape}`
  const rim = `rim-${shape}`
  const clip = `clip-${shape}`
  return svg`<svg aria-hidden="true" viewBox="0 0 64 38">
    <defs>
      <radialGradient id=${face} cx="36%" cy="20%" r="78%">
        <stop stop-color="white" stop-opacity=".54"/>
        <stop offset=".48" stop-color="white" stop-opacity=".04"/>
        <stop offset=".75" stop-color="#09141e" stop-opacity=".19"/>
        <stop offset="1" stop-color="#060b13" stop-opacity=".73"/>
      </radialGradient>
      <linearGradient id=${rim} x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="white" stop-opacity=".82"/>
        <stop offset="1" stop-color="white" stop-opacity=".08"/>
      </linearGradient>
      <clipPath id=${clip}><path d=${silhouettes[shape]}/></clipPath>
    </defs>
    <ellipse cx="32" cy="32" rx="24" ry="4" fill="#020912" opacity=".45"/>
    <g clip-path=${`url(#${clip})`}>
      <path d=${silhouettes[shape]} fill="var(--mineral)"/>
      <path d="M0 16Q13 14 29 19T64 19M0 13Q19 13 31 17T64 16"
            stroke="white" stroke-width="1" opacity=".42" fill="none"/>
      <path d="M13 10h1m3 4h.5m6-3h1m16 2h1m-8 8h1m8 5h.5m-32-4h2m31-9h1m7 4h1"
            stroke="#020710" stroke-width="1.4" stroke-linecap="round" opacity=".22"/>
      <path d=${silhouettes[shape]} fill=${`url(#${face})`}/>
      ${
        shape === 'Tile' || shape === 'Disc'
          ? svg`<path d=${shape === 'Tile' ? 'M2 17L34 28 63 16V36H2Z' : 'M1 17Q28 36 63 17V34H1Z'}
              fill="#09141e" stroke="#ffffff66" opacity=".48"/>`
          : ''
      }
      <path d="M14 12Q21 9 27 9" fill="none" stroke="white" stroke-linecap="round" opacity=".65"/>
    </g>
    <path d=${silhouettes[shape]} stroke=${`url(#${rim})`} fill="none"/>
  </svg>`
}

export class SkipStonePicker extends LitElement {
  static override properties = { shape: {}, color: {} }
  declare shape: StoneShape
  declare color: StoneColor
  static override styles = [...foundation, stoneStyles]

  protected override render() {
    return html`
      <div class="heading">Rock shape <slot name="shape"></slot></div>
      <div class="shapes" role="group" data-setting="skipShape" aria-label="Rock shape" style="--mineral:${colorHex(this.color)}">
        ${stoneShapes.map(
          (shape) => html`
            <button
              type="button"
              aria-pressed=${shape === this.shape}
              aria-description=${stoneProfiles[shape].hint}
              data-tip=${stoneProfiles[shape].hint}
              @click=${() => emit(this, 'tune', { skipShape: shape })}
            >
              ${stonePicture(shape)}${shape}
            </button>
          `,
        )}
      </div>
      <small part="hint">${stoneProfiles[this.shape].hint}</small>
      <div class="tint">
        <div class="heading">Rock color <span>${this.color}</span><slot name="color"></slot></div>
        <div class="colors" part="colors" role="group" data-setting="skipColor" aria-label="Rock color">
          ${stoneColors.map(
            (color) => html`
              <button
                type="button"
                part="color"
                aria-label=${color}
                aria-pressed=${color === this.color}
                data-tip=${color === 'Natural' ? 'Use the original river stone texture.' : `Tint the next stone ${color.toLowerCase()}.`}
                @click=${() => emit(this, 'tune', { skipColor: color })}
              >
                <i style="--mineral:${colorHex(color)}"></i>
              </button>
            `,
          )}
        </div>
      </div>
    `
  }
}
customElements.define('skip-stone-picker', SkipStonePicker)
