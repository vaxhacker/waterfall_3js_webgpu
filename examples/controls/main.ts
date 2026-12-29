import { requiredElements } from '@waterfallsim/sdk/dom'
import { html, render } from 'lit'
import { defineDials, dialOptions } from '@waterfallsim/sdk/parameters'
import {
  durationInput,
  indexedSelect,
  rangeField,
  rangeInput,
  selectField,
  toggleButton,
} from '@waterfallsim/sdk/controls'

const palette = {
  Poppy: '#ff482e',
  Apricot: '#ffbf77',
  Lemon: '#ffea83',
  Mint: '#84efd0',
  Lake: '#128da7',
  Cobalt: '#2843ef',
  Lilac: '#c9a9ff',
  Plum: '#692167',
  Ink: '#1b1930',
}
const pairs = [
  ['Sunrise', palette.Poppy, palette.Lemon],
  ['Lagoon', palette.Cobalt, palette.Mint],
  ['Orchid', palette.Plum, palette.Lilac],
  ['Dusk', palette.Ink, palette.Apricot],
] as const
const colors = Object.values(palette)
const names = Object.keys(palette)
const colorName = (value: string) => names[colors.indexOf(value)] ?? value
const dials = defineDials({
  angle: [135, 'Angle', 0, 360, 1, 'degrees', 'Turn clockwise from the top'],
  midpoint: [46, 'Midpoint', 1, 99, 1, '%', 'Position of the equal blend between colors'],
})
const defaults = { start: palette.Poppy, end: palette.Lemon, ...dials.defaults, moving: false, seconds: 8 }
let design = defaults
const host = requiredElements(document)('main')

function edit(patch: Partial<typeof defaults>) {
  design = { ...design, ...patch }
  draw()
}

async function copyCSS() {
  const source = host.querySelector('code')
  if (!source?.textContent) return
  const current = design
  try {
    await navigator.clipboard.writeText(source.textContent)
    if (design === current) draw('Copied')
  } catch {
    if (design !== current) return
    window.getSelection()?.selectAllChildren(source)
    draw('Use your device’s Copy command')
  }
}

function colorField(id: 'start' | 'end') {
  const label = id === 'start' ? 'Start color' : 'End color'
  const value = design[id]
  const choices = colors.includes(value) ? colors : [...colors, value]
  const update = (next: string) => edit({ [id]: next })
  return html`
    <div>
      <label for=${id}>${label}</label>
      <label class="swatch" style="background: ${value}">
        <b>${value}</b>
        <input type="color" .value=${value} aria-label="Custom ${label.toLowerCase()}"
          @input=${(event: Event) => update((event.currentTarget as HTMLInputElement).value)}>
      </label>
      ${
        id === 'start'
          ? indexedSelect({ id, label }, choices.map(colorName), choices.indexOf(value), index =>
              update(choices[index] ?? value),
            )
          : selectField(
              { id, label },
              choices.map(
                color =>
                  html`<option value=${color} .selected=${color === value}>${colorName(color)}</option>`,
              ),
              update,
            )
      }
    </div>
  `
}

function draw(message = '') {
  const { start, end, angle, midpoint, moving, seconds } = design
  const gradient = `linear-gradient(${angle}deg, ${start}, ${midpoint}%, ${end})`

  render(
    html`
    <header>
      <h1>Gradient Press</h1>
      <button id="reset" @click=${() => edit(defaults)}>Reset</button>
    </header>
    <div class="pairs" role="group" aria-label="Color pairs">
      ${pairs.map(
        ([name, a, b]) => html`
        <button aria-pressed=${start === a && end === b} @click=${() => edit({ start: a, end: b })}>
          <span style="background: linear-gradient(125deg, ${a}, ${b})"></span>${name}
        </button>`,
      )}
    </div>
    <div class="studio">
      <div id="preview" role="img" aria-label="${colorName(start)} to ${colorName(end)} at ${angle} degrees"
        class=${moving ? 'moving' : ''} style="background-image: ${gradient}; animation-duration: ${seconds}s">
        <svg viewBox="0 0 60 60" aria-hidden="true" style="transform: rotate(${angle}deg)">
          <circle cx="30" cy="30" r="27" fill="none" stroke-dasharray="1 6.07" stroke-width="4"/>
          <path d="M30 48V12m-9 10 9-10 9 10" fill="none" stroke-width="2.5"/>
        </svg>
      </div>
      <section aria-label="Gradient settings">
        <div class="colors">
          ${colorField('start')}
          <button id="swap" aria-label="Swap colors" title="Swap colors" @click=${() => edit({ start: end, end: start })}>⇄</button>
          ${colorField('end')}
        </div>
        <div class="sliders">
          <label>Angle
            ${rangeInput(dialOptions(dials, 'angle', angle, angle => edit({ angle })))}
            <output>${angle}°</output>
          </label>
          ${rangeField(dialOptions(dials, 'midpoint', midpoint, midpoint => edit({ midpoint })))}
        </div>
        <div class="motion">
          ${toggleButton({ text: 'Animate preview', pressed: moving }, () => edit({ moving: !moving }))}
          <label>${durationInput({ label: 'Loop duration in seconds', seconds, min: 1, max: 60 }, seconds =>
            edit({ seconds }),
          )} s</label>
        </div>
      </section>
    </div>
    <footer>
      <div><span class="caption">Static CSS</span><code id="css">background: ${gradient};</code></div>
      <button id="copy" @click=${copyCSS}>Copy CSS</button>
    </footer>
    <small role="status">${message}</small>
  `,
    host,
  )
}

draw()
