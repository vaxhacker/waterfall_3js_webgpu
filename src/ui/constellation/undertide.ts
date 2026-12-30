import { html, svg } from 'lit'
import {
  capture,
  contour,
  modes,
  position,
  reels,
  row,
  weight,
} from '@waterfallsim/studio/scene/constellation/undertide'
import type { Draw } from '@waterfallsim/studio/ui/constellation/types'

const color = (i: number) => `hsl(${(294 + 137.5 * i) % 360} 74% 73%)`
const grid = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(23%,56px),1fr));gap:4px'
const bar = 'display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:5px'

export const face: Draw = ({ patch: p, tick, change }) => {
  const { state, age } = position(p, tick)
  const edit = Math.min(p.edit!, p.count! - 1)
  const points = Array.from({ length: p.count! }, (_, i) => {
    const angle = Math.PI * ((2 * i) / p.count! - 0.5)
    return { x: 120 + 94 * Math.cos(angle), y: 120 + 94 * Math.sin(angle), i }
  })
  const kind = p[`reel${edit}`]!
  const elapsed = tick - Math.floor(tick)
  const trail = Array.from({ length: 8 }, (_, i) => position(p, Math.floor(tick / 8) * 8 + i).state)
  const total = points.reduce((sum, { i }) => sum + weight(p, edit, i), 0)
  const set = (key: string) => (e: Event) =>
    change({ [key]: Number((e.currentTarget as HTMLInputElement).value) })
  const select = (key: string, label: string, options: string[]) =>
    html` <select style="flex:1;font-size:12px;padding:5px" aria-label=${label} @change=${set(key)}>
      ${options.map((name, i) => html`<option value=${i} .selected=${p[key] === i}>${name}</option>`)}
    </select>`
  const slider = (field: string, label: string, min: number, max: number, unit: string, disabled = false) => {
    const key = field + edit
    return html`<label
      style=${`display:grid;grid-template-columns:48px minmax(0,1fr) 8ch;gap:4px;align-items:center;opacity:${disabled ? 0.55 : 1}`}
    >
      <span>${label}</span>
      <input
        style="margin:0;width:100%;height:30px"
        type="range"
        min=${min}
        max=${max}
        .value=${String(p[key])}
        ?disabled=${disabled}
        @input=${set(key)}
      />
      <output style="text-align:right;color:var(--accent)">${p[key]}${field === 'stay' && p[key] === 1 ? ' step' : unit}</output>
    </label>`
  }
  const edited = points[edit]!
  return html` <div
    style="display:grid;gap:8px;padding:6px;color:#eedff4;background:#181521;font:12px/1.3 monospace;border-radius:5px"
  >
    <div style=${bar}>
      <span style=${`color:${color(state)}`}>● ${state + 1} · ${reels[p[`reel${state}`]!]} · ${age + 1}</span>
      <button
        type="button"
        aria-pressed=${!!p.lock}
        @click=${() => change(p.lock ? { lock: 0 } : capture(p, tick))}
      >
        ${p.lock ? 'Unlock route' : 'Lock 8 steps'}
      </button>
    </div>
    <div
      style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(205px,100%),1fr));align-items:center;gap:8px"
    >
      <svg
        viewBox="0 0 240 240"
        role="img"
        aria-label=${`Transition graph. Playing state ${state + 1}, editing state ${edit + 1}`}
        style="width:100%;max-height:258px;display:block;background:#100f19;border-radius:6px"
      >
        <g fill="none" stroke="#44364b">
          <circle cx="120" cy="120" r="94" />
          <circle cx="120" cy="120" r="68" stroke-dasharray="1 4" />
          <circle cx="120" cy="120" r="112" stroke-dasharray="1 6" />
        </g>
        ${points.map(({ i, x, y }) =>
          points.map(dest => {
            const amount = weight(p, i, dest.i)
            if (!amount || i === dest.i) return null
            const focus = i === edit || i === state
            return svg`<line x1=${x} y1=${y} x2=${dest.x} y2=${dest.y}
              stroke-width=${focus ? amount * 0.72 : 0.7} stroke=${color(i)}
              opacity=${amount * (focus ? 0.28 : 0.072)}/>`
          }),
        )}
        <circle cx="120" cy="120" r="32" fill="#14111f" stroke="#56475e" />
        <circle
          cx="120"
          cy="120"
          r="32"
          fill="none"
          stroke=${color(state)}
          stroke-width="3"
          stroke-dasharray=${`${elapsed * 201} 202`}
          transform="rotate(-90 120 120)"
        />
        <text x="120" y="117" text-anchor="middle" font-size="10" fill="#b5adbb">STATE</text>
        <text x="120" y="137" text-anchor="middle" font-size="20" fill=${color(state)}>${state + 1}</text>
        <circle cx=${edited.x} cy=${edited.y} r="14" stroke="#fff" fill="none" stroke-dasharray="2 2" />
        ${points.map(
          ({ i, x, y }) => svg`
            ${i === state ? svg`<circle cx=${x} cy=${y} r=${12 + elapsed * 7} stroke=${color(i)} stroke-width="3" opacity=${1 - elapsed} fill="none"/>` : null}
            <circle cx=${x} cy=${y} r="10.5" fill=${i === state ? '#fff' : color(i)}/>
            <text x=${x} y=${y + 4} text-anchor="middle" fill="#191323" font-size="12" font-weight="700">${i + 1}</text>`,
        )}
      </svg>
      <div style="min-width:0;display:grid;gap:4px">
        <strong style=${`color:${color(edit)}`}>EDIT ${edit + 1}</strong>
        <div style=${bar}>
          ${select(`reel${edit}`, 'Source tape', reels)} ${select(`mode${edit}`, 'Playback mode', modes)}
        </div>
        <svg
          viewBox="0 0 256 56"
          role="img"
          aria-label="Tape waveform and slice start"
          style="display:block;width:100%;background:#100f19;border-radius:4px"
        >
          <path
            d=${contour(kind)
              .map((v, i) => `M${2 * i + 1} ${28 - v * 25}v${50 * v}`)
              .join('')}
            stroke=${color(edit)}
            opacity=".77"
          />
          <path d=${`M${p[`cut${edit}`]! * 2.54 + 1} 0v56`} stroke="white" stroke-width="2" />
        </svg>
        ${slider('cut', 'Start', 0, 99, '%')} ${slider('pitch', 'Pitch', -12, 24, ' st')}
        ${slider('stay', 'Stay', 1, 8, ' steps', !!p.trigger || !!p.lock)} ${slider('fold', 'Fold', 0, 100, '%')}
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(8,1fr);gap:3px" aria-label="Eight-step route">
      ${trail.map((n, i) => html`<span style=${`text-align:center;padding:3px;background:${color(n)};color:#171321;border-radius:2px;opacity:${Math.floor(tick) % 8 === i ? 1 : 0.52}`}>${n + 1}</span>`)}
    </div>
    <span>${p.trigger === 3 && !p.lock ? 'Solo state' : 'State'} · ${edit + 1}</span>
    <div style=${grid}>
      ${points.map(
        ({ i }) =>
          html`<button
            type="button"
            aria-label=${`Select state ${i + 1}`}
            aria-pressed=${i === edit}
            style=${`--accent:${color(i)};border-bottom:3px solid ${color(i)};padding:2px;min-height:38px`}
            @click=${() => change({ edit: i })}
          >
            ${i + 1}
          </button>`,
      )}
    </div>
    <span>Transition odds · State ${edit + 1} ${!total ? '· hold' : ''}</span>
    <div style=${grid}>
      ${points.map(({ i }) => {
        const v = weight(p, edit, i)
        const key = row(edit, i)
        const shift = 2 * (i % 8)
        const percent = total ? Math.round((100 * v) / total) : Number(i === edit) * 100
        return html`<button
          type="button"
          aria-label=${`State ${edit + 1} to ${i + 1}, weight ${v}, next ${(v + 1) % 4}`}
          style=${`display:grid;padding:2px;min-height:40px;background:rgba(151,88,162,${0.09 + v * 0.18});border-color:${v ? color(i) : '#514657'}`}
          @click=${() => change({ [key]: (p[key]! & ~(3 << shift)) | (((v + 1) % 4) << shift) })}
        >
          <strong>${i + 1}</strong><span style="font-size:11px">${v || !total ? `${percent}%` : '—'}</span>
        </button>`
      })}
    </div>
  </div>`
}
