import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import {
  divisions,
  spans,
  gatePosition,
  gateShape,
  gates,
  type Lane,
} from '@waterfallmusic/sdk/constellation/spillway'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const amber = '#ffbd74',
  aqua = '#78edd4',
  ivory = '#fff3d1'
const pad = (i: number) => String(i + 1).padStart(2, '0')
const color = (lane: Lane) => (lane === 'Send' ? amber : aqua)
const glass = 'background:#15152a;border:1px solid #635375;border-radius:4px;color:#fff1cb'
const plate = 'font:700 11px/1.3 monospace;letter-spacing:.12em;text-transform:uppercase'
const select =
  glass + ';padding:2px;font:600 12px system-ui;font-variant-numeric:tabular-nums;width:100%;min-height:34px'
const divisionLabels = divisions.map(([label]) => label.replace(' D', ' dotted').replace(' T', ' triplet'))
const divider = 'border-top:1px solid #855169;box-shadow:inset 0 1px #160f23'
const steps = Array.from({ length: 16 }, (_, i) => i)

function car(x: number, y: number, size: number, paint: string) {
  return svg`<g transform="translate(${x} ${y}) scale(${size})" stroke="#150f27" stroke-width="2">
    <ellipse cy="4" rx="44" ry="6" fill="#130e22"/>
    <path d="M-34 2v5h10V2M34 2v5H24V2" fill="#050711"/>
    <path d="M-38 2l-2-19 10 2 9-14Q0-34 21-29l9 14 10-2-2 19Z" fill=${paint}/>
    <path d="M-23-15l5-11Q0-29 18-26l5 11Q0-12-23-15Z" fill="#201831"/>
    <path d="M-20-17l4-8L5-26-5-16Z" fill="#ffe9bc" opacity=".3" stroke="none"/>
    <path d="M-38-17l8 2 3 11M38-17l-8 2-3 11M-24-10Q0-5 24-10" fill="none" stroke="#ffefce" opacity=".7"/>
    <path d="M-39-1Q0 2 39-1L36 4H-36Z" fill="#b7b2b4"/>
    <path d="M-36-11h6v5h-6ZM30-11h6v5h-6Z" fill="#ff505e" stroke="#fff3bc"/>
    <rect x="-8" y="-6" width="16" height="7" fill="#ffdb89"/>
  </g>`
}

function screen({ patch: p, tick }: Face) {
  const phase = (Math.max(0, tick) % 8) / 8
  const hold = p.repeat === 100
  const film = hold ? 0.5 : phase
  // Animated film depicts the selected playback direction. Chase lights follow the gate clock.
  function comet(reverse: boolean) {
    return svg`<g transform="translate(${reverse ? 364 - film * 168 : 196 + film * 168} ${reverse ? 60 : 44}) scale(${reverse ? -1 : 1} 1)">
      <path d="M-54-3H0V3H-32L-25 0Z" fill="#fb945d"/>
      <path d="M-29-1H0V1H-35Z" fill="#fff1b7"/>
      <path d="M0-12L3-3 13 0 3 3 0 12-3 3-13 0-3-3Z" fill="#fffce3"/>
    </g>`
  }
  const lamp = Math.floor(tick * 2)
  const chase = (i: number) => ((lamp + i) % 4 === 0 ? '#ff9457' : '#ffefb8')
  return html`<svg viewBox="0 0 560 154" aria-hidden="true" style="width:100%;display:block">
    <defs>
      <linearGradient id="sw-sky" x2="0" y2="1">
        <stop stop-color="#141831"/><stop offset=".48" stop-color="#844071"/>
        <stop offset=".78" stop-color="#ff976b"/><stop offset="1" stop-color="#2a1626"/>
      </linearGradient>
      <linearGradient id="sw-print" x2="0" y2="1">
        <stop stop-color="#30437c"/><stop offset=".55" stop-color="#e56868"/><stop offset="1" stop-color="#ffcb79"/>
      </linearGradient>
      <linearGradient id="sw-road" x2="0" y2="1">
        <stop stop-color="#26172c"/><stop offset="1" stop-color="#090f22"/>
      </linearGradient>
      <pattern id="sw-grain" width="3" height="3" patternUnits="userSpaceOnUse">
        <path d="M0 0H3" stroke="#350e36" stroke-opacity=".34"/>
      </pattern>
      <path id="sw-fir" d="M0 0l-8 21h4l-9 15h7l-12 17h36L6 36h7L4 21h4Z"/>
    </defs>
    <rect width="560" height="154" fill="url(#sw-sky)"/>
    ${Array.from(
      { length: 40 },
      (_, i) => svg`<circle cx=${(23 + i * 97) % 555} cy=${(17 + i * 53) % 74}
      r=${i % 4 ? 0.9 : 1.5} fill="#ffebc0"/>`,
    )}
    <path d="M70 13a21 21 0 1 0 17 33A24 24 0 0 1 70 13" fill="#fff3c6"/>
    <path d="M467 12l2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM514 35l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z" fill="#fff9cb"/>
    <path d="M0 77L24 60 57 89 104 54 180 103H360L460 57 507 92 550 59 560 67V130H0Z" fill="#45284e"/>
    <path d="M0 79L24 60 13 78 16 76 0 91M64 84L104 54 87 83 86 76 74 84M421 79L460 57 443 82Z" fill="#b85e7d"/>
    <g fill="#221931">${steps.map(
      i => svg`<use href="#sw-fir"
      transform="translate(${(i % 8) * 20 + (i > 7 ? 424 : 0)} ${62 + ((i * 23) % 31)}) scale(${i % 2 ? 0.8 : 1.1})"/>`,
    )}</g>
    <path d="M0 109L214 122H352L560 108V154H0Z" fill="url(#sw-road)"/>
    <path d="M153 113V133M407 113V133M175 113V133M385 113V133" stroke="#0d1025" stroke-width="7"/>
    <path d="M178 119L154 130M382 119L406 130" stroke="#ff9086" stroke-width="2"/>
    <rect x="127" y="10" width="306" height="112" rx="5" fill="#451f3a" stroke="#d38569" stroke-width="3"/>
    <rect x="139" y="21" width="282" height="90" fill="url(#sw-print)" stroke="#160f26" stroke-width="3"/>
    <g fill="#ffde88">
      <path d="M247 76a33 33 0 1 1 66 0Z"/>
      <path d="M247 79h66l-2 5h-62ZM252 88h56l-4 5h-48Z"/>
    </g>
    <path d="M140 78L182 49 223 80 251 72 278 87 343 59 377 82 419 49V110H140Z" fill="#753666"/>
    <path d="M140 91L193 63 244 88 314 91 387 68 419 83V110H140Z" fill="#272249"/>
    <path d="M265 88H294L370 110H190Z" fill="#436779"/>
    <path d="M273 89H289M266 92H293M280 96H301M246 101H290M303 104H319" stroke="#ffe5a1" stroke-width="2"/>
    ${p.direction !== 1 ? comet(false) : null}${p.direction ? comet(true) : null}
    <rect x="140" y="22" width="280" height="88" fill="url(#sw-grain)"/>
    ${Array.from(
      { length: 24 },
      (_, i) => svg`<g fill=${chase(i)}>
      <circle cx=${137 + i * 12.45} cy="16" r="2.6"/><circle cx=${137 + i * 12.45} cy="116" r="2.6"/></g>`,
    )}
    ${Array.from(
      { length: 7 },
      (_, i) => svg`<g fill=${chase(i)}>
      <circle cx="133" cy=${29 + i * 12.4} r="2.6"/><circle cx="427" cy=${29 + i * 12.4} r="2.6"/></g>`,
    )}
    <path d="M280 154L141 21H419ZM280 154L141 110H419Z" fill="#fff1b3" opacity=".08"/>
    ${[92, 212, 348, 468].map((x, i) => car(x, 135, 0.68, i % 2 ? '#bd4564' : '#437188'))}
    ${car(32, 153, 1.22, '#ed7c47')}${car(145, 151, 0.96, '#50c7bb')}
    ${car(415, 151, 0.96, '#ffb55b')}${car(528, 153, 1.22, '#c95078')}
    <path d="M180 154L241 126M380 154L319 126" stroke="#ffddac" opacity=".48" stroke-width="2"/>
    <path d="M280 131V135M280 142V149" stroke="#ffddac" opacity=".78" stroke-width="4"/>
  </svg>`
}

function selector(state: Face, key: string, label: string, labels: string[], min = 0) {
  return html`<select style=${select} aria-label=${label}
    @change=${(event: Event) => state.change({ [key]: Number((event.currentTarget as HTMLSelectElement).value) })}>
    ${labels.map((text, i) => html`<option value=${i + min} .selected=${i + min === state.patch[key]}>${text}</option>`)}
  </select>`
}

function timeControl(state: Face, slice: boolean) {
  const mode = slice ? 'spanMode' : 'delayMode'
  const name = slice ? 'Slice' : 'Delay'
  const key = slice ? 'windowMs' : 'delayMs'
  const update = (event: Event) => {
    const input = event.currentTarget as HTMLInputElement
    const ms = Math.min(Number(input.max), Math.max(5, Math.round(input.valueAsNumber)))
    if (Number.isFinite(ms)) state.change({ [key]: ms })
    input.value = String(Number.isFinite(ms) ? ms : state.patch[key])
  }
  const tracks = slice ? '1.8fr 1fr' : '1fr 1.8fr'
  return html`<div style="display:grid;grid-template-columns:43px ${tracks};align-items:center;gap:4px">
    <b style="${plate};color:${slice ? aqua : amber}">${name}</b>
    ${selector(state, mode, name + ' units', [slice ? 'Delay fraction' : 'Note', 'ms'])}
    ${
      state.patch[mode]
        ? html`<input type="number" style="${select};padding-left:6px" min="5" max=${slice ? 2000 : 4000}
          aria-label=${name + ' milliseconds'} .value=${String(state.patch[key])} inputmode="numeric"
          @change=${update} @keydown=${focusedKey((event: KeyboardEvent) => {
            event.stopPropagation()
            if (event.key === 'Enter') (event.currentTarget as HTMLInputElement).blur()
          })}>`
        : slice
          ? selector(
              state,
              'span',
              'Slice as a fraction of the delay',
              spans.map(s => s[0]),
            )
          : selector(state, 'division', 'Delay division', divisionLabels)
    }
  </div>`
}

function projection(state: Face) {
  const { patch: p, change } = state
  const held = p.repeat === 100
  const hold = () => change(held ? { repeat: p.prior!, prior: 0 } : { repeat: 100, prior: p.repeat! })
  return html`<div style="padding:6px;display:grid;gap:6px;background:linear-gradient(#452335,#301b30)">
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:5px 13px">
      ${timeControl(state, false)}${timeControl(state, true)}
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr .72fr .8fr;gap:3px">
      ${['Forward', 'Reverse', 'Both'].map((label, direction) => {
        const chosen = p.direction === direction
        return html`<button type="button" aria-pressed=${chosen} title=${direction === 2 ? 'Mix both directions' : 'Play ' + label.toLowerCase()}
          style="font:bold 12px system-ui;padding:2px;min-height:34px;background:${chosen ? amber : '#352537'};color:${chosen ? '#31172b' : ivory};
            border:1px solid ${chosen ? ivory : '#855169'};box-shadow:inset 0 2px #fff2, inset 0 -3px #12061b44"
          @click=${() => change({ direction })}>${label}</button>`
      })}
      <button type="button" style="font:bold 12px system-ui;min-height:34px;padding:2px;border-color:#d47780;
          color:${held ? '#260f20' : '#ffb4b0'};background:${held ? '#ff9a91' : '#461933'}"
        aria-pressed=${held} title=${held ? 'Restore ' + p.prior + '% repeat chance' : 'Set repeat chance to 100%'}
        @click=${hold}>${held ? 'Release' : 'Hold'}</button>
    </div>
  </div>`
}

const indexOf = (lane: Lane, i: number) => i + (lane === 'Send' ? 0 : 16)
const clamp = (x: number) => Math.min(100, Math.max(0, Math.round(x)))

// Capture on the row, so one sweep can paint several gates without losing the pointer.
// The numbered bases are selection handles. Touching a number preserves its level.
function paint(event: PointerEvent, state: Face, lane: Lane) {
  if (event.button || !event.isPrimary) return
  const row = event.currentTarget as HTMLElement
  const cells = Array.from(row.querySelectorAll<HTMLElement>('[data-step]'))
  const hit = (event.target as Element).closest<HTMLElement>('[data-step]')
  if (!hit) return
  const i = cells.indexOf(hit)
  event.preventDefault()
  hit.focus({ preventScroll: true })
  const boxes = cells.map(cell => cell.getBoundingClientRect())
  if (event.clientY >= boxes[i]!.bottom - 17) {
    state.change({ edit: indexOf(lane, i) })
    return
  }
  row.setPointerCapture(event.pointerId)
  let previous = i,
    last = 0
  const draw = (e: PointerEvent) => {
    if (e.pointerId !== event.pointerId) return
    const top = boxes.find(b => e.clientY >= b.top && e.clientY <= b.bottom)?.top ?? boxes[previous]!.top
    const j = boxes.findIndex(b => b.top === top && e.clientX >= b.left - 1 && e.clientX <= b.right + 1)
    if (j < 0) return
    const box = boxes[j]!
    const level = clamp((100 * (box.bottom - 20 - e.clientY)) / (box.height - 32))
    const edits: Face['patch'] = { edit: indexOf(lane, j), [lane + j]: level }
    if (boxes[previous]!.top === box.top) {
      const count = Math.abs(j - previous)
      for (let k = 1; k < count; k++) {
        edits[lane + (previous + k * Math.sign(j - previous))] = clamp(last + ((level - last) * k) / count)
      }
    }
    previous = j
    last = level
    state.change(edits)
  }
  row.addEventListener('pointermove', draw)
  row.addEventListener('lostpointercapture', () => row.removeEventListener('pointermove', draw), {
    once: true,
  })
  draw(event)
}

function gateKey(event: KeyboardEvent, state: Face, lane: Lane, i: number) {
  const value = state.patch[lane + i]!
  const step = event.shiftKey ? 10 : 1
  const levels: Record<string, number> = {
    ArrowUp: value + step,
    ArrowDown: value - step,
    ArrowRight: value + step,
    ArrowLeft: value - step,
    Home: 0,
    End: 100,
    PageUp: value + 10,
    PageDown: value - 10,
  }
  if (!Object.hasOwn(levels, event.key)) return
  event.preventDefault()
  event.stopPropagation()
  state.change({ edit: indexOf(lane, i), [lane + i]: clamp(levels[event.key]!) })
}

function ticket(state: Face, lane: Lane, i: number, position: number) {
  const { patch: p, change } = state
  const { level, rise, fall } = gateShape(p, lane, i)
  const y = 100 * (1 - level)
  const active = Math.floor(position) === i
  const on = p.edit === indexOf(lane, i)
  const hue = color(lane)
  const line = `M0 100L${rise * 100} ${y}H${100 - fall * 100}L100 100`
  const shade = lane === 'Send' ? '#592b34' : '#16434a'
  return html`<button type="button" role="slider" data-step=${i} aria-orientation="vertical"
    aria-label=${lane + ' gate ' + (i + 1)} aria-valuemin="0" aria-valuemax="100"
    aria-valuenow=${p[lane + i]} aria-valuetext=${p[lane + i] + ' percent'}
    aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight PageUp PageDown Home End Enter"
    title=${lane + ' ' + (i + 1) + ' · ' + p[lane + i] + '%'}
    style="display:grid;grid-template-rows:10px 1fr 17px;justify-items:center;align-items:center;
      position:relative;padding:0;border:0;touch-action:none;user-select:none;cursor:crosshair;
      color:${on ? '#26152a' : active ? ivory : hue};height:clamp(73px,15cqi,94px);
      background:${active ? shade : i % 4 === 0 ? '#251e36' : '#16162b'};outline-offset:-2px;
      box-shadow:inset 0 0 0 ${on ? '2px ' + ivory : '1px #4d3a53'}"
    @click=${(e: MouseEvent) => {
      if (e.detail === 0) change({ edit: indexOf(lane, i) })
    }}
    @keydown=${focusedKey((e: KeyboardEvent) => gateKey(e, state, lane, i))}>
    <span style="border-radius:50%;width:6px;height:6px;pointer-events:none;
      background:${active ? ivory : '#615169'};box-shadow:0 0 7px ${active ? hue : 'transparent'}"></span>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"
      style="display:block;position:absolute;top:12px;left:10%;width:80%;height:calc(100% - 32px);pointer-events:none">
      <path d="M0 25H100M0 50H100M0 75H100" stroke="#fff2" stroke-width="1.5"/>
      <path d=${line + 'Z'} fill=${hue} opacity=${active ? 1 : 0.75}/>
      <path d=${line} stroke=${active ? ivory : hue} stroke-width="1.4" fill="none" vector-effect="non-scaling-stroke"/>
      ${
        active
          ? svg`<path d=${'M' + ((position % 1) * 100) + ' 0V100'} stroke="#fff" opacity=".84"
        stroke-width="1" vector-effect="non-scaling-stroke"/>`
          : null
      }
    </svg>
    <span style="grid-row:3;width:100%;pointer-events:none;line-height:17px;font:bold 11px/17px monospace;
      background:${on ? ivory : '#fff1'};border-radius:0 0 3px 3px">${pad(i)}</span>
  </button>`
}

function marquee(state: Face, lane: Lane) {
  const { patch: p, tick, change } = state
  const count = p[lane + 'Count']!
  const current = gatePosition(p, lane, tick)
  const resize = (event: Event) => {
    const n = Number((event.currentTarget as HTMLSelectElement).value)
    const edit = p.edit! % 16
    const same = gates[Math.floor(p.edit! / 16)] === lane
    change({ [lane + 'Count']: n, edit: same && edit >= n ? indexOf(lane, n - 1) : p.edit! })
  }
  return html`<section style="${divider};padding:5px;background:linear-gradient(115deg,#352238,#19192e)">
    <div style="display:grid;grid-template-columns:1fr minmax(0,78px) minmax(0,100px);gap:4px;align-items:center;margin-bottom:5px">
      <strong style="color:${color(lane)};${plate};padding-left:2px;font-size:13px">${lane}</strong>
      <select style=${select} @change=${resize} aria-label=${lane + ' length'}>
        ${steps.map(i => html`<option value=${i + 1} .selected=${count === i + 1}>${i + 1} ${i ? 'steps' : 'step'}</option>`)}
      </select>
      ${selector(state, lane + 'Time', lane + ' step division', divisionLabels)}
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(198px,100%),1fr));gap:3px;touch-action:none"
      @pointerdown=${(event: PointerEvent) => paint(event, state, lane)}>
      ${[0, 8]
        .filter(offset => offset < count)
        .map(
          offset => html`
        <div style="display:grid;grid-template-columns:repeat(${Math.min(count, 8)},minmax(0,1fr));gap:2px">
          ${steps.slice(offset, Math.min(offset + 8, count)).map(i => ticket(state, lane, i, current))}
        </div>`,
        )}
    </div>
  </section>`
}

function inspector({ patch: p, change }: Face) {
  const lane = gates[Math.floor(p.edit! / 16)]!
  const i = p.edit! % 16
  const accent = color(lane)
  const descriptor = lane + ' ' + pad(i)
  function slider(name: string, key: string) {
    return html`<label style="display:grid;min-width:0;gap:1px;font:12px system-ui;accent-color:${accent}">
      <span style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,52px),1fr));gap:2px 6px;align-items:center;text-align:center">
        <span>${name}</span><output style="color:${accent};font:bold 12px monospace">${p[key]}%</output>
      </span>
      <input type="range" min="0" max="100" step="1" aria-label=${descriptor + ' ' + name}
        aria-valuetext=${p[key] + '%'} style="margin:0;height:30px;width:100%;cursor:pointer" .value=${String(p[key])}
        @input=${(event: Event) => change({ [key]: (event.currentTarget as HTMLInputElement).valueAsNumber })}>
    </label>`
  }
  return html`<section style="${divider};background:#281c30;padding:6px 8px 3px;color:${ivory}">
    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;margin-bottom:4px;align-items:center">
      <b style="${plate};color:${accent}">${descriptor}</b>
      <span style="font:11px system-ui;color:#e5c1bb">Fades</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:end">
      ${slider('Level', lane + i)}${slider('Rise', lane + 'In' + i)}${slider('Fall', lane + 'Out' + i)}
    </div>
  </section>`
}

export const face: Draw = state => html`
  <div style="overflow:hidden;border:1px solid #a2686a;border-radius:6px;background:#1b132a">
    ${screen(state)}
    ${projection(state)}
    ${gates.map(lane => marquee(state, lane))}
    ${inspector(state)}
  </div>`
