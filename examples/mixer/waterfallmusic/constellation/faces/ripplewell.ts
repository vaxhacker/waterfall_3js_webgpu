import { html, svg } from 'lit'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  cells,
  contour,
  intervals,
  potential,
  potentials,
  projections,
  seed,
  seeds,
  sketch,
  snapshot,
  type Well,
} from '@waterfallmusic/sdk/constellation/ripplewell'

const nodes = Array.from({ length: seeds }, (_, i) => i)
const phrase = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
]
const accent = { a: '#ffbc51', b: '#5fe6d5' }

function drawSeed(e: PointerEvent, well: Well, { patch, change }: Face) {
  if (!e.isPrimary || e.button !== 0) return
  const scope = e.currentTarget as SVGSVGElement
  const rect = scope.getBoundingClientRect()
  const levels = nodes.map(i => patch[well + i] ?? 0)
  let last = -1
  const paint = (p: PointerEvent) => {
    if (p.pointerId !== e.pointerId) return
    const x = ((p.clientX - rect.left) * 256) / rect.width
    const index = Math.max(0, Math.min(seeds - 1, Math.round(((x - 8) * seeds) / 240)))
    const value = Math.min(
      100,
      Math.max(-100, Math.round(((66 - ((p.clientY - rect.top) * 132) / rect.height) * 100) / 52)),
    )
    if (last >= 0) {
      const delta = index - last
      const start = levels[last] ?? 0
      for (let i = 1; i < Math.abs(delta); i++) {
        levels[last + i * Math.sign(delta)] = start + ((value - start) * i) / Math.abs(delta)
      }
    }
    levels[index] = value
    change(sketch(well, levels))
    last = index
  }
  scope.setPointerCapture(e.pointerId)
  scope.onpointermove = paint
  scope.onlostpointercapture = () => {
    scope.onpointermove = null
    scope.onlostpointercapture = null
  }
  paint(e)
}

function surface(state: Face, well: Well, phase: number) {
  const { patch, change } = state
  const color = accent[well]
  const name = well.toUpperCase()
  const view = `${well}view`
  const mode = `${well}field`
  const energy = snapshot(patch, well, phase)
  const height = (patch[`${well}depth`] ?? 0) / 100
  const center = (patch[`${well}center`] ?? 0) / 100
  const path = (size: number, lookup: (i: number) => number) =>
    Array.from(
      { length: size + 1 },
      (_, i) => `${8 + (240 * i) / size},${(66 - 52 * lookup(i % size)).toFixed(2)}`,
    ).join(' ')
  // Keep Capture in the projected domain. Tone controls then apply once
  // to the new seed, even when a stepped waveform is on screen.
  const shaped = contour(patch, energy)
  const trace = path(cells, i => shaped[i] ?? 0)
  const original = shaped === energy ? null : path(cells, i => energy[i] ?? 0)
  const environment = path(cells, i => potential(patch[mode] ?? 0, i / cells, center) * height)
  const start = path(seeds, i => (patch[well + i] ?? 0) / 100)
  const capture = () =>
    change({
      ...sketch(
        well,
        nodes.map(i => (energy[(i * cells) / seeds] ?? 0) * 100),
      ),
      [view]: 0,
      [`${well}speed`]: 0,
    })
  const pick = (key: string, label: string, choices: string[]) => html`
    <label style="display:grid;gap:3px;min-width:0;font-size:12px;color:#bfcdd8">${label}
      <select aria-label=${`${name} ${label}`} style="width:100%;padding:4px;color:#f2f3f4"
        @change=${(event: Event) => change({ [key]: Number((event.target as HTMLSelectElement).value) })}>
        ${choices.map((option, i) => html`<option value=${i} .selected=${patch[key] === i}>${option}</option>`)}
      </select>
    </label>`

  return html`
    <section style="background:#12191f;border:1px solid ${color}58;padding:8px;min-width:0;border-radius:6px">
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:5px">
        <strong style="color:${color};font:600 12px monospace;letter-spacing:1px">WELL ${name}</strong>
        <span style="flex:1;height:4px;border-radius:2px;overflow:hidden;background:#36444f">
          <span style="display:block;background:${color};width:${100 * phase}%;height:4px"></span>
        </span>
        <button type="button" style="font-size:12px;padding:4px 7px" @click=${capture}
          aria-label=${`Capture ${name} as a new starting wave`}>Capture</button>
      </div>
      <svg viewBox="0 0 256 132" role="img" preserveAspectRatio="none"
        aria-label=${`Well ${name}, seed waveform, potential and evolving wave`}
        style="width:100%;height:135px;display:block;touch-action:none;cursor:crosshair;background:#090e12;border-radius:4px"
        @pointerdown=${(e: PointerEvent) => drawSeed(e, well, state)}>
        ${nodes.map(i => svg`<path d=${`M${8 + i * 15} 8v116`} stroke=${i % 4 === 0 ? '#30404b' : '#1a2630'}/>`)}
        ${[14, 40, 66, 92, 118].map(y => svg`<path d=${`M8 ${y}h240`} stroke=${y === 66 ? '#708999' : '#26333d'}/>`)}
        <polygon points=${`8,66 ${environment} 248,66`} fill="#fe7152" fill-opacity=".13"/>
        <polyline points=${environment} fill="none" stroke="#fa735c" stroke-width="1.5"/>
        ${original ? svg`<polyline points=${original} fill="none" stroke="#b9caec" stroke-width="1.2"/>` : null}
        <polygon points=${`8,66 ${trace} 248,66`} fill=${color} fill-opacity=".1"/>
        <polyline points=${trace} fill="none" stroke=${color} opacity=".12" stroke-width="7" stroke-linejoin="round"/>
        <polyline points=${trace} fill="none" stroke=${color} stroke-width="2.1" stroke-linejoin="round"/>
        <polyline points=${start} fill="none" stroke="#eee" opacity=".6" stroke-dasharray="3 4"/>
        ${nodes.map(
          i => svg`<circle cx=${8 + i * 15} cy=${66 - (patch[well + i] ?? 0) * 0.52}
          r="2.6" stroke="#fff" fill="#1b2830"/>`,
        )}
      </svg>
      ${
        original
          ? html`<div style="display:flex;flex-wrap:wrap;gap:4px 12px;color:#b9caec;font:11px monospace;margin:5px 0">
        <span>─ Capture</span><span style="color:${color}">━ Shaped</span>
      </div>`
          : null
      }
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:7px 0">
        ${pick(view, 'Projection', projections)}${pick(mode, 'Potential', potentials)}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:4px">
        ${(['sine', 'packet', 'twin'] as const).map(
          kind => html`
          <button type="button" style="font-size:12px;flex:1;text-transform:capitalize"
            aria-label=${`Seed ${name} with ${kind}`}
            @click=${() => change(seed(well, kind))}>${kind}</button>`,
        )}
      </div>
      <section aria-label="Well ${name} seed points">
        <div style="display:flex;justify-content:space-between;gap:4px;margin:10px 0 4px;font:11px monospace">
          <span style="color:#eee">SEED POINTS</span><span style="color:#ff8972">POTENTIAL</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px 2px">
          ${nodes.map(
            i => html`<label style="display:grid;justify-items:center;gap:2px;min-width:0;background:#151f29;border-radius:3px;padding:3px 0">
            <span style="font:11px monospace">${String(i + 1).padStart(2, '0')}</span>
            <input type="range" min="-100" max="100" step="1" .value=${String(patch[well + i])}
              aria-label=${`${name} seed point ${i + 1}`}
              style="writing-mode:vertical-lr;direction:rtl;min-width:0;margin:0;width:100%;height:66px;accent-color:${color};cursor:ns-resize"
              @input=${(e: Event) => change({ [well + i]: (e.target as HTMLInputElement).valueAsNumber })}>
          </label>`,
          )}
        </div>
      </section>
    </section>`
}

export const face: Draw = state => {
  const { tick, patch, change } = state
  const pulse = patch.pulse ?? 4
  const phase = Math.min(1, (tick % pulse) / ((pulse * (patch.span ?? 100)) / 100))
  const playing = Math.floor(tick / pulse) % 8

  return html`
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:8px">
      ${surface(state, 'a', phase)}
      ${surface(state, 'b', phase)}
    </div>
    <div style="padding:9px 0;color:#bac9d3;font:11px monospace">PITCH · SEMITONES</div>
    <div style="display:flex;flex-wrap:wrap;gap:4px">
      ${phrase.map(
        group => html`<div style="display:grid;min-width:0;flex:1 1 212px;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px">
        ${group.map(i => {
          const key = `note${i}`
          const index = patch[key] ?? 2
          const note = intervals[index] ?? 0
          const value = note > 0 ? `+${note}` : String(note)
          return html`<button type="button" aria-label=${`Step ${i + 1}, ${value} semitones. Advance interval.`}
            title="Step ${i + 1} · ${value} st"
            @click=${(event: MouseEvent) => change({ [key]: (index + (event.shiftKey ? -1 : 1) + intervals.length) % intervals.length })}
            style="font:600 14px monospace;min-height:46px;padding:5px 3px;
              border-color:${i === playing ? '#ffbc51' : '#3e4c59'};background:${i === playing ? '#483622' : '#18232b'}">
            <span style="display:block;color:#c4d4de;font-size:12px;padding:2px 0">${i + 1}</span>
            ${value}
          </button>`
        })}
      </div>`,
      )}
    </div>`
}
