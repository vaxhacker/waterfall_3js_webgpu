import { html, render } from 'lit'
import {
  durationInput, indexedSelect, rangeField, rangeInput, selectField, toggleButton
} from '@waterfallsim/sdk/controls'

const palette = {
  Poppy: '#ff482e', Apricot: '#ffbf77', Lemon: '#ffea83', Mint: '#84efd0',
  Lake: '#128da7', Cobalt: '#2843ef', Lilac: '#c9a9ff', Plum: '#692167', Ink: '#1b1930'
}
const names = Object.keys(palette)
const colors = Object.values(palette)
const defaults = { start: 0, end: 2, angle: 135, midpoint: 46, moving: false, seconds: 8 }
let design = defaults
function container() {
  const element = document.querySelector('main')
  if (!element) throw Error('Missing controls host')
  return element
}
const host = container()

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

function draw(message = '') {
  const { start, end, angle, midpoint, moving, seconds } = design
  const from = colors[start]
  const to = colors[end]
  const gradient = `linear-gradient(${angle}deg, ${from}, ${midpoint}%, ${to})`

  render(html`
    <header>
      <h1>Gradient Press</h1>
      <button id="reset" @click=${() => edit(defaults)}>Reset</button>
    </header>
    <div class="studio">
      <div id="preview" role="img" aria-label="${names[start]} to ${names[end]} at ${angle} degrees"
        class=${moving ? 'moving' : ''} style="background-image: ${gradient}; animation-duration: ${seconds}s">
        <svg viewBox="0 0 60 60" aria-hidden="true" style="transform: rotate(${angle}deg)">
          <circle cx="30" cy="30" r="27" fill="none" stroke-dasharray="1 6.07" stroke-width="4"/>
          <path d="M30 48V12m-9 10 9-10 9 10" fill="none" stroke-width="2.5"/>
        </svg>
      </div>
      <section aria-label="Gradient settings">
        <div class="colors">
          <label>Start color
            <span class="swatch" style="background: ${from}"><b>${from}</b></span>
            ${indexedSelect({ id: 'start', label: 'Start color' }, names, start, start => edit({ start }))}
          </label>
          <label>End color
            <span class="swatch" style="background: ${to}"><b>${to}</b></span>
            ${selectField({ id: 'end', label: 'End color' }, names.map((name, i) =>
              html`<option value=${colors[i]} .selected=${i === end}>${name}</option>`),
              (_, end) => edit({ end }))}
          </label>
        </div>
        <div class="sliders">
          <label>Angle
            ${rangeInput({ label: 'Angle', value: angle, min: 0, max: 360, step: 1, unit: 'degrees',
              tip: 'Turn clockwise from the top', change: angle => edit({ angle }) })}
            <output>${angle}°</output>
          </label>
          ${rangeField({ label: 'Midpoint', value: midpoint, min: 1, max: 99, step: 1, unit: '%',
            tip: 'Position of the equal blend between colors', change: midpoint => edit({ midpoint }) })}
        </div>
        <div class="motion">
          ${toggleButton({ text: 'Animate preview', pressed: moving }, () => edit({ moving: !moving }))}
          <label>${durationInput({ label: 'Loop duration in seconds', seconds, min: 1, max: 60 },
            seconds => edit({ seconds }))} s</label>
        </div>
      </section>
    </div>
    <footer>
      <code id="css">background: ${gradient};</code>
      <button id="copy" @click=${copyCSS}>Copy CSS</button>
    </footer>
    <small role="status">${message}</small>
  `, host)
}

draw()
