import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import { pads, scales, stroke, strokeAt, voicingSeed } from '@waterfallmusic/sdk/constellation/tinharp'

const gold = '#ffd48d'
const mint = '#82e2cb'
const coral = '#ff947d'
const keycap =
  'min-height:40px;flex:1 1 90px;padding:5px;font:600 13px system-ui;border-radius:6px;box-shadow:inset 0 2px #ffffff24,0 3px #091417'
const legend = 'font:600 12px/1.4 system-ui;letter-spacing:.04em'
const trim = svg`<defs>
  <linearGradient id="tin-brass" x1="0" y1="0" x2=".4" y2="1">
    <stop stop-color="#86513c"/><stop offset=".17" stop-color="#ffda8d"/><stop offset=".32" stop-color="#fff1c2"/>
    <stop offset=".58" stop-color="#d19a53"/><stop offset=".83" stop-color="#8c5039"/><stop offset="1" stop-color="#ffbc69"/>
  </linearGradient>
  <radialGradient id="tin-well" cx=".52" cy=".36" r=".72">
    <stop stop-color="#196864"/><stop offset=".69" stop-color="#0c353e"/><stop offset="1" stop-color="#06191f"/>
  </radialGradient>
  <linearGradient id="tin-vane" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#f59062"/><stop offset=".55" stop-color="#b85547"/><stop offset="1" stop-color="#572733"/>
  </linearGradient>
</defs>`
const pin = svg`<circle r="9" cy="1.5" fill="#091a1f"/><circle r="8" stroke="#64372b" fill="url(#tin-brass)"/>
  <circle r="4.5" fill="#643729" stroke="#ffebb3"/><path d="M-3 2L3 -2" stroke="#ffd185" stroke-width="1.6"/>`

function soundboard({ patch: p, tick, barSteps }: Face) {
  const { start, next } = strokeAt(p, tick, barSteps)
  const hits = stroke(p, start)
  const offsets = hits.map(hit => (hit.offset > 0 ? '+' : '') + hit.offset)
  // Look back far enough for the last string of a four-step stroke to ring.
  const recent = hits.map(() => -Infinity)
  for (let pos = start; pos >= tick - 24; pos = strokeAt(p, pos - 1, barSteps).start) {
    stroke(p, pos).forEach((hit, i) => {
      if (hit.at <= tick && hit.at > recent[i]!) recent[i] = hit.at
    })
    if (!pos) break
  }
  return html`<div style="border:1px solid #9a704a;border-radius:10px;overflow:hidden;background:#0a232c">
    <svg viewBox="0 0 360 172" role="img" aria-label=${'Six strings, semitones from root ' + offsets.join(', ')}
      style="display:block;width:100%">
      ${trim}
      <rect width="360" height="172" fill="url(#tin-well)"/>
      <g fill="none" stroke="#8de3cf" opacity=".23">
        ${Array.from({ length: 8 }, (_, i) => svg`<path d=${'M6 ' + (60 + i * 6) + 'q90 -44 174 0t174 0'}/>`)}
      </g>
      <g transform="translate(180 78)">
        <circle r="46" fill="#102830" stroke="#987142" stroke-width="3"/>
        <circle r="41" fill="#071820" stroke="#ffd885"/>
        ${Array.from(
          { length: 12 },
          (_, i) => svg`<path transform=${'rotate(' + i * 30 + ')'}
          d="M0 -39L4 -25L0 -12L-4 -25Z" fill=${i % 3 ? '#347776' : '#dda968'}/>`,
        )}
        <circle r="8" fill="url(#tin-brass)"/>
      </g>
      <path d="M18 12H342L315 46Q180 5 45 46Z" fill="url(#tin-vane)" stroke="#ffc67c" stroke-width="2"/>
      <path d="M15 121H345L337 142H23Z" fill="url(#tin-brass)" stroke="#5a3222" stroke-width="2"/>
      <path d="M24 135H336M22 138H338" fill="none" stroke="#634223" opacity=".7"/>
      ${hits.map((hit, i) => {
        const x = 40 + 56 * i
        const top = 180 + (x - 180) * 0.85
        const y = 22 + (2.5 - i) ** 2 * 1.95
        const age = tick - recent[i]!
        const power = age < 4 ? Math.exp(-1.6 * age) : 0
        const shake = power ? power * 7 * Math.sin(age * 15) : 0
        const wire = 'M' + top + ' ' + y + ' Q' + ((top + x) / 2 + shake) + ' 77 ' + x + ' 127'
        const bead = y + hit.position * (127 - y)
        return svg`<g>
          <g transform=${'translate(' + top + ' ' + y + ')'}>${pin}</g>
          <path d=${wire} fill="none" stroke="#09191f" stroke-width="4.7" opacity=".6"/>
          <path d=${wire} fill="none" stroke=${i % 2 ? '#f5d89d' : '#8cecd8'} stroke-width=${2.5 - i * 0.18}/>
          <path d=${wire} fill="none" stroke="#fff7be" stroke-width="10" opacity=${power * 0.35}/>
          <circle cx=${top + (x - top) * hit.position} cy=${bead} r=${3 + power * 3}
            fill=${power > 0.2 ? '#fff9dc' : coral} stroke="#622e25"/>
          <g transform=${'translate(' + x + ' 128)'}>${pin}</g>
          <text x=${x} y="162" text-anchor="middle" font-size="18" font-family="monospace"
            fill=${power > 0.2 ? gold : mint}>${offsets[i]}</text>
        </g>`
      })}
      ${Array.from(
        { length: 16 },
        (_, i) => svg`<rect x=${14 + i * 21} y="4" width="16" height="4" rx="2"
        fill=${i === Math.floor(tick) % 16 ? '#fff5c6' : i >= start % 16 && i < (start % 16) + next - start ? coral : '#397375'}/>`,
      )}
    </svg>
  </div>`
}

const clamp = (n: number) => Math.round(Math.max(0, Math.min(100, n)))
function freeze({ patch, tick }: Face) {
  const { spacing, ring, shine, delay } = pads(patch, tick)
  return { auto: 0, spacing: clamp(spacing), ring: clamp(ring), shine: clamp(shine), delay: clamp(delay) }
}

function plate(state: Face, right: boolean) {
  const { patch, tick, change } = state
  const pad = pads(patch, tick)
  const x = right ? 'shine' : 'spacing'
  const y = right ? 'delay' : 'ring'
  const a = pad[x],
    b = pad[y]
  const ink = right ? coral : mint
  const top = right ? 'Release + tone' : 'Spacing'
  const bottom = right ? 'Echo' : 'Reflection'
  const horizontal = right
    ? pad.release.toFixed(2) + ' s · ' + Math.round(pad.cutoff) + ' Hz'
    : pad.gap.toFixed(2) + ' × 1/16'
  const vertical = right ? Math.round(pad.echo * 1000) + ' ms' : Math.round(b) + '%'
  function set(ax: number, by: number) {
    change({ ...freeze(state), [x]: clamp(ax), [y]: clamp(by) })
  }
  function move(e: PointerEvent) {
    const button = e.currentTarget as HTMLButtonElement
    if (!e.isPrimary) return
    if (e.type === 'pointerdown' && e.button === 0) button.setPointerCapture(e.pointerId)
    if (!button.hasPointerCapture(e.pointerId)) return
    const box = button.getBoundingClientRect()
    set(
      ((e.clientX - box.left) / box.width) * 120 - 10,
      (((e.clientY - box.top) / box.height) * 86 - 7) / 0.72,
    )
  }
  function steer(e: KeyboardEvent) {
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
    if (!dx && !dy && e.key !== 'Home') return
    e.preventDefault()
    e.stopPropagation()
    const step = e.shiftKey ? 10 : 1
    if (e.key === 'Home') set(50, 50)
    else set(a + dx * step, b + dy * step)
  }
  return html`<div style=${'min-width:0;display:grid;align-content:start;gap:5px;color:' + ink}>
    <div style=${legend}>${top} →</div>
    <button type="button"
      aria-label=${top + ' ' + horizontal + ', ' + bottom + ' ' + vertical + '. Arrow keys move. Home centers.'}
      aria-keyshortcuts="ArrowLeft ArrowUp ArrowDown ArrowRight Home"
      @pointerdown=${move} @pointermove=${move} @keydown=${focusedKey(steer)}
      @click=${(e: MouseEvent) => {
        if (e.detail === 0) set(50, 50)
      }}
      style=${'display:block;width:100%;padding:0;touch-action:none;background:#061b22;border-radius:9px;cursor:crosshair;line-height:0;border:1px solid ' + ink}>
      <svg viewBox="0 0 120 86" aria-hidden="true" style="display:block;width:100%;pointer-events:none">
        ${Array.from(
          { length: 6 },
          (_, i) => svg`<path d=${'M' + (10 + i * 20) + ' 7V79M10 ' + (7 + i * 14.4) + 'H110'}
          stroke=${ink} opacity=".21" stroke-dasharray="2 2"/>`,
        )}
        <ellipse cx="60" cy="43" rx="39" ry="29" fill="none" stroke=${ink} opacity=".28"/>
        <path d=${'M' + (10 + a) + ' 4V82 M4 ' + (7 + b * 0.72) + 'H116'} stroke=${ink} stroke-width="1.2"/>
        <g transform=${'translate(' + (10 + a) + ' ' + (7 + b * 0.72) + ')'}>
          <path d="M-7 -4Q0 -9 7 -4Q9 0 0 7Q-9 0 -7 -4Z" fill=${gold} stroke="#9f5935"/>
          <circle r="2.3" cy="-1" fill="#663c2b"/>
        </g>
      </svg>
    </button>
    <span style="font:12px/1.3 monospace;color:#fff1ce;overflow-wrap:anywhere">${horizontal}</span>
    <div style=${legend}>${bottom} ↓ ${vertical}</div>
  </div>`
}

export const face: Draw = state => {
  const { patch: p, tick, change, sockets, barSteps } = state
  const { start } = strokeAt(p, tick, barSteps)
  const button = (active: boolean) =>
    keycap + (active ? ';background:#f7c278;color:#182527' : ';background:#27434a;color:#ffe7be')
  return html`<section style="min-width:0;display:grid;gap:9px;padding:8px;border-radius:8px;border:1px solid #a37148;background:linear-gradient(125deg,#204848,#132833 55%,#263836);color:#ffdead">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap">
      <strong style="font:700 16px Georgia,serif">${scales[p.scale!]}</strong>
      <span style=${legend}>${p.pin ? 'Pinned' : 'Voicing'} · ${voicingSeed(p, start) + 1}</span>
    </div>
    ${soundboard(state)}
    <div style="display:flex;gap:5px;flex-wrap:wrap">
      <button type="button" style=${button(!!p.pin)} aria-pressed=${!!p.pin}
        @click=${() => change({ pin: p.pin ? 0 : voicingSeed(p, start) + 1 })}>${p.pin ? 'Unpin' : 'Pin voicing'}</button>
      <button type="button" style=${button(false)} @click=${() => {
        const seed = (p.seed! + 1) % 65536
        change({ seed, pin: p.pin ? (p.pin % 65536) + 1 : 0 })
      }}>New voicing</button>
      <button type="button" style=${button(!!p.auto)} aria-pressed=${!!p.auto}
        @click=${() => change(p.auto ? freeze(state) : { auto: 1 })}>${p.auto ? 'Freeze pads' : 'Move pads'}</button>
    </div>
    <div style="display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr))">
      ${plate(state, false)}${plate(state, true)}
    </div>
    ${
      sockets
        ? html`<div style="display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(min(100%,172px),1fr))">
      ${[
        ['spacing', 'Spacing'],
        ['ring', 'Reflection'],
        ['shine', 'Release + tone'],
        ['delay', 'Echo'],
      ].map(
        ([key, label]) =>
          html`<div style="min-width:0;padding:5px;background:#071c23;border-radius:5px"><div style=${legend}>${label}</div>${sockets(key!)}</div>`,
      )}
    </div>`
        : null
    }
  </section>`
}
