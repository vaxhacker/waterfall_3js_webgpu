import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { rangeInput } from '@waterfallsim/sdk/controls'
import {
  characters,
  moveBin,
  opening,
  pins,
  randomTexture,
  resizeBins,
  windows,
} from '@waterfallmusic/sdk/constellation/icesieve'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const ink = '#072f53',
  cream = '#fff8df',
  gold = '#ffda73'
const tray =
  'display:grid;min-width:0;gap:6px;align-content:space-between;padding:7px;border-radius:11px;' +
  'background:linear-gradient(#dffaff,#a9dfed);box-shadow:inset 0 1px 2px #f5ffff,0 2px 1px #20577d;'
const row = 'display:flex;align-items:center;justify-content:space-between;gap:4px;min-width:0;'
const keys = 'display:grid;grid-auto-columns:minmax(0,1fr);grid-auto-flow:column;gap:4px;min-width:0;'
const key = (on: boolean) =>
  'font-weight:750;padding:3px 1px;outline-color:#cc4657;min-height:35px;' +
  'border:1px solid #397b93;border-radius:7px;box-shadow:inset 0 2px #ffffff73,inset 0 -3px #0002,0 2px 1px #07335465;' +
  (on
    ? 'color:#112f50;background:linear-gradient(#fff4bf,#ffc051);'
    : 'color:#ebfdff;background:linear-gradient(#23649a,#113b6d);')

// The syrup colour follows Character. This illustration only moves with the transport.
function floatGlass({ patch: p, tick }: Face) {
  const syrup = ['#ffb343', '#ff537c', '#b786fc'][p.shape!]!
  return svg`<g transform="translate(394 7)" stroke-linejoin="round">
    <defs>
      <linearGradient id="ice-cream" x2="0" y2="1">
        <stop stop-color="#fffada"/><stop offset=".32" stop-color=${syrup}/>
        <stop offset="1" stop-color=${syrup} stop-opacity=".55"/>
      </linearGradient>
      <linearGradient id="ice-chunk" x2=".6" y2="1">
        <stop stop-color="#f3ffff"/><stop offset=".4" stop-color="#63edff"/><stop offset="1" stop-color="#2584ca"/>
      </linearGradient>
    </defs>
    <ellipse cx="57" cy="166" rx="45" ry="7" fill="#021a42" opacity=".65"/>
    <ellipse cx="57" cy="164" rx="35" ry="5" fill="#7bceef" stroke="#e8ffff" stroke-width="2"/>
    <path d="M51 145V154Q51 160 34 163H80Q63 160 63 154V145Z" fill="#a8e7f4" stroke="white"/>
    <g transform="rotate(-12 26 52)">
      <circle cx="26" cy="50" r="24" fill="#ffa92f" stroke="#ffc740" stroke-width="3"/>
      <circle cx="26" cy="50" r="21" fill="#ffe250" stroke="#fffcdf" stroke-width="3"/>
      <path d="M5 50H47M26 29V71M11 35L41 65M11 65L41 35" stroke="#fff9da" stroke-width="2"/>
      <circle cx="26" cy="50" r="4" fill="#fff7ce"/>
    </g>
    <path d="M16 55Q16 75 31 134Q34 151 57 151Q80 151 83 134Q98 75 98 55Z"
      fill="#5bb4e2" stroke="#e0fffb" stroke-width="3"/>
    <path d="M23 64L36 132Q38 145 57 145Q76 145 78 132L91 64Z" fill="url(#ice-cream)"/>
    <path d="M62 98L89 13L108 6" stroke="#fff3dc" stroke-width="9" fill="none"/>
    <path d="M62 98L89 13L108 6" stroke="#ff4963" stroke-width="8.5" stroke-dasharray="7 6" fill="none"/>
    <ellipse cx="57" cy="61" rx="40" ry="11" fill="#fff3d9"/>
    ${[
      [37, 60, -16],
      [61, 43, 15],
      [75, 68, 28],
    ].map(
      ([x, y, angle]) => svg`
      <g transform=${`translate(${x} ${y}) rotate(${angle})`} stroke="#e8ffff" stroke-width="2">
        <rect x="-14" y="-14" width="28" height="28" rx="6" fill="url(#ice-chunk)"/>
        <path d="M-8 -3V-7Q-8 -9 -4 -9H3M8 2V7M-7 5L5 -5" fill="none" stroke-linecap="round"/>
      </g>`,
    )}
    <path d="M16 54Q58 75 98 54M25 71L35 118" fill="none" stroke="#e5ffff" stroke-width="3"/>
    <path d="M88 77L79 122M43 130Q49 137 58 136" fill="none" stroke="white" stroke-width="3" opacity=".6"/>
    <path d="M38 31Q38 7 59 6" stroke="#9cfdc0" stroke-width="3" fill="none"/>
    <circle cx="36" cy="34" r="11" fill="#fa4660" stroke="#ffd1c8" stroke-width="1.8"/>
    <path d="M30 33Q30 29 34 29" stroke="white" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${Array.from({ length: 13 }, (_, i) => {
      const y = 136 - ((23 * i + tick * (2 + (i % 3))) % 61)
      return svg`<circle cx=${41 + ((i * 17) % 32)} cy=${y} r=${1.2 + (i % 3) * 0.7}
        fill="none" stroke="#fffcdf" stroke-width="1.1" opacity=".78"/>`
    })}
    <path d="M6 92l2.2 7L14 101l-5.8 2L6 110l-2-7L-2 101l6-2ZM105 126l2.4 7L114 136l-6.6 2-2.4 8-2-8-6-2 6-3Z"
      fill="#fff7b6"/>
  </g>`
}

const floor = 171
const yAt = (db: number) => 12 - (Math.max(-96, Math.min(0, db)) * (floor - 12)) / 96
const xAt = (bin: number, last: number) => 14 + (357 * Math.log(bin)) / Math.log(last)

/** An illustrative bank of bursts, independent of the source. The gate uses the
 * same knee and step-response time constants as the audio processor. */
function preview({ patch: p, tick }: Face) {
  const max = windows[p.size!]! / 2 - 1
  const gateY = yAt(p.threshold!)
  const steps = 54
  const marked = new Map<number, number>()
  for (const id of pins) {
    const i = Math.round(((steps - 1) * Math.log(p['bin' + id]!)) / Math.log(max))
    if (!marked.has(i) || p.focus === id) marked.set(i, id)
  }
  const columns = Array.from({ length: steps }, (_, i) => {
    const x = 14 + (i * 357) / (steps - 1)
    const phase = 0.22 * tick + 1.77 * i
    const floorDb = -69 + 9 * Math.sin(2.8 * i) + 4 * Math.cos(phase * 0.6)
    const tone = 43 * Math.max(0, Math.cos(0.78 * i + 0.22)) ** 4
    const db = Math.min(-3, floorDb + tone + 7 * Math.cos(phase) + p.trim!)
    const id = marked.get(i) ?? 0
    const attack = p['attack' + id]!,
      release = p['release' + id]!
    const age = 84 + 76 * Math.cos(phase)
    const open = opening(10 ** ((db - p.threshold!) / 20))
    const gain =
      open * (1 - Math.exp(-age / Math.max(0.1, attack))) +
      (1 - open) * 0.3 * Math.exp(-age / Math.max(0.1, release))
    const cut = ((1 - gain) * p.amount!) / 100
    const wet = db + 20 * Math.log10(Math.max(1e-6, p.delta ? cut : 1 - cut))
    const y = yAt(wet)
    return svg`<g>
      <rect x=${x - 2.5} width="5" y=${yAt(db)} height=${floor - yAt(db)} rx="2" fill="#4183b6" opacity=".63"/>
      <rect x=${x - 2.5} width="5" y=${y} height=${floor - y} rx="2" fill=${p.delta ? '#ff8d9d' : 'url(#ice-bars)'}/>
      ${y < floor - 3 ? svg`<rect x=${x - 2.5} y=${y} width="5" height="2.5" fill="#ecffff"/>` : null}
    </g>`
  })
  return svg`<defs>
      <linearGradient id="ice-bars" x2="0" y2="1">
        <stop stop-color="#adfff4"/><stop offset=".45" stop-color="#35dffe"/><stop offset="1" stop-color="#1268cc"/>
      </linearGradient>
      <pattern id="ice-grate" width="23" height="20" patternUnits="userSpaceOnUse">
        <path d="M23 0H0V20" fill="none" stroke="#71bffc" stroke-opacity=".24"/>
      </pattern>
    </defs>
    <rect x="7" y="10" width="377" height="162" fill="url(#ice-grate)" rx="7"/>
    ${columns}
    <path d="M9 172H379" stroke="#7ed5f9" opacity=".6"/>
    ${
      p.focus
        ? svg`<path d=${'M' + xAt(p['bin' + p.focus]!, max) + ' 12V171'} stroke="#f9ffe7"
      stroke-width="1.5" stroke-dasharray="3 6" vector-effect="non-scaling-stroke"/>`
        : null
    }
    <g transform=${'translate(0 ' + gateY + ')'}>
      <path d="M9 0H383" stroke="#08234b" stroke-width="6" opacity=".46"/>
      <path d="M9 0H383" stroke=${gold} stroke-width="3"/>
    </g>`
}

function glass(state: Face) {
  const { patch: p, change } = state
  const last = windows[p.size!]! / 2 - 1
  const set = (n: number) => change({ threshold: Math.round(Math.max(-96, Math.min(0, n))) })
  function drag(e: PointerEvent) {
    const target = e.currentTarget as SVGSVGElement
    if (e.type === 'pointerdown') {
      if (!e.isPrimary || e.button !== 0) return
      target.setPointerCapture(e.pointerId)
      target.focus()
    }
    if (!target.hasPointerCapture(e.pointerId)) return
    const { top, height } = target.getBoundingClientRect()
    if (height) set(((12 - ((e.clientY - top) / height) * 190) * 96) / (floor - 12))
  }
  function adjust(e: KeyboardEvent) {
    const n = p.threshold!
    const values: Record<string, number> = {
      ArrowLeft: n - 1,
      ArrowRight: n + 1,
      ArrowUp: n + 1,
      ArrowDown: n - 1,
      PageUp: n + 6,
      PageDown: n - 6,
      Home: -96,
      End: 0,
    }
    if (!Object.hasOwn(values, e.key)) return
    e.preventDefault()
    e.stopPropagation()
    set(values[e.key]!)
  }
  return html`<div style="padding:7px 4px 2px;border:2px solid #153d68;border-radius:14px;
    background:radial-gradient(ellipse at 82% 32%,#1c658d,#0e395f 39%,#081c42 90%);
    box-shadow:inset 0 3px 7px #030d2dbb,0 2px 1px #e1feff">
    <div style="${row}padding:0 4px;color:#bdedff;flex-wrap:wrap">
      <span>Spectrum preview</span>
      <span style="color:#ffdb79">Threshold <output style="font-family:monospace">${p.threshold} dB</output></span>
    </div>
    <div style="position:relative">
      <svg viewBox="0 0 516 190" width="100%" role="slider" tabindex="0" aria-label="Threshold"
        aria-valuemin="-96" aria-valuemax="0" aria-valuenow=${p.threshold} aria-valuetext=${p.threshold + ' dB'}
        aria-orientation="vertical" @pointerdown=${drag} @pointermove=${drag} @keydown=${focusedKey(adjust)}
        style="display:block;touch-action:none;cursor:ns-resize;user-select:none;border-radius:9px">
        <title>Gate threshold in dB · Test bursts by FFT bin</title>
        ${preview(state)}${floatGlass(state)}
      </svg>
      <span aria-hidden="true" style="position:absolute;pointer-events:none;right:${(100 * (516 - 385)) / 516}%;
        top:${(100 * yAt(p.threshold!)) / 190}%;transform:translateY(-50%);width:22px;height:15px;
        border:1px solid #fff7de;border-radius:5px;box-shadow:0 1px 3px #08234b;
        background:repeating-linear-gradient(#6c3b0b 0 1px,transparent 1px 3px) center/12px 7px no-repeat,${gold}"></span>
    </div>
    <div aria-hidden="true" style="position:relative;height:25px;pointer-events:none;color:#bde7fb;font:600 11px monospace">
      ${pins.map(
        id => html`<span style="position:absolute;left:${(100 * xAt(p['bin' + id]!, last)) / 516}%;top:3px;
        transform:translate(-50%,-50%);border-radius:50%;aspect-ratio:1;border:1px solid #093356;
        ${p.focus === id ? 'width:11px;background:#ffda73;outline:1px solid #fffbe0;z-index:1' : 'width:7px;background:#98d7f2'}"></span>`,
      )}
      ${[1, 8, 64, last]
        .filter(k => k !== 64 || last > 180)
        .map(
          k => html`
        <span style="position:absolute;top:10px;left:${(100 * xAt(k, last)) / 516}%;
          transform:translateX(-50%)">${k}</span>`,
        )}
      <span style="position:absolute;right:8%;top:10px">Bins</span>
    </div>
  </div>`
}

function switches({ patch: p, change }: Face) {
  return html`<div style="display:grid;gap:6px;grid-template-columns:minmax(82px,1fr) minmax(53px,1fr) minmax(70px,1.25fr)">
    <label style="${row}color:#063358;justify-content:center;gap:3px">
      FFT
      ${choiceMenu(
        html,
        {
          label: 'FFT size',
          style: `padding:3px;font-weight:700;outline-color:#a13c54;--drop-focus:#a13c54;color:#0b365a;background:#edfffb;
        box-shadow:0 2px 1px #08265166;border-radius:7px;border-color:#165583;min-height:35px`,
          choices: windows.map(String),
        },
        p.size!,
        size => change(resizeBins(p, size)),
      )}
    </label>
    <button type="button" style=${key(!!p.delta)} aria-pressed=${!!p.delta}
      title="Monitor the sound rejected by the gate" @click=${() => change({ delta: 1 - p.delta! })}>Hear rejects</button>
    <button type="button" style="${key(false)}background:linear-gradient(#d54748,#ab1e42);color:#fff;
      text-shadow:0 1px 1px #69232e;display:flex;align-items:center;justify-content:center;gap:3px"
      @click=${() => change(randomTexture(p))}>
      <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
        <g transform="rotate(-9 10 10)"><rect x="1" y="1" width="18" height="18" rx="4" fill=${cream}/>
          ${[5, 10, 15].map(i => svg`<circle cx=${i} cy=${i} r="1.7" fill="#c53843"/>`)}
          <circle cx="15" cy="5" r="1.7" fill="#c53843"/><circle cx="5" cy="15" r="1.7" fill="#c53843"/>
        </g>
      </svg><span>Reroll texture</span>
    </button>
  </div>`
}

function envelopes({ patch: p, change }: Face) {
  const id = p.focus!,
    bin = p['bin' + id]!,
    max = windows[p.size!]! / 2 - 1
  const attack = p['attack' + id]!,
    release = p['release' + id]!
  const start = 4 + 37 * Math.sqrt(attack / 500)
  const end = 53 + 45 * Math.sqrt(release / 1500)
  const curve = `M2 26Q${2 + (start - 2) * 0.3} 4 ${start} 4H51Q${51 + (end - 51) * 0.3} 26 ${end} 26H100`
  function edit(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const value = input.valueAsNumber
    const next = moveBin(p, Number.isFinite(value) ? value : bin)
    input.value = String(next['bin' + id])
    change(next)
  }
  const fader = (name: string, ms: number, limit: number) => html`
    <label style="display:grid;gap:3px;min-width:0;accent-color:#0c508d">
      <span style="${row}flex-wrap:wrap;gap:1px">
        ${name}<output style="font-family:monospace">${ms} ms</output>
      </span>
      ${rangeInput({
        value: ms,
        max: limit,
        min: 0,
        unit: 'ms',
        step: 1,
        label: name,
        tip: id ? 'Bin ' + bin : 'Base for all other bins',
        change: v => change({ [name.toLowerCase() + id]: v }),
      })}
    </label>`
  return html`<div style=${tray}>
    <div style="${row}min-height:33px">
      <b>Envelopes</b>
      <svg viewBox="0 0 102 30" aria-hidden="true" style="min-width:26px;flex:1;max-width:112px;height:30px">
        <path d=${curve + 'H2Z'} fill="#3eabce" opacity=".37"/>
        <path d=${curve} fill="none" stroke="#134d7c" stroke-width="3" stroke-linejoin="round"/>
      </svg>
      ${
        id
          ? html`<label style="${row}flex:none">Bin
        <input type="number" min="1" max=${max} step="1" aria-label="Envelope bin" .value=${String(bin)}
          @change=${edit} style="width:62px;outline-color:#a13c54;border:1px solid #4284ac;border-radius:6px;padding:3px;
          min-height:32px;background:#123b66;color:#ffde91;font:700 12px monospace">
      </label>`
          : html`<span>Other bins</span>`
      }
    </div>
    <div style="${keys}gap:2px;font:700 clamp(10px,2.4cqi,12px)/1 monospace">
      ${[0, ...pins].map(
        i => html`<button type="button" aria-pressed=${i === id}
        aria-label=${i ? 'Edit bin ' + p['bin' + i] : 'Edit base envelope for all other bins'}
        style=${key(i === id)} @click=${() => change({ focus: i })}>
        ${i ? p['bin' + i] : 'Base'}
      </button>`,
      )}
    </div>
    <div style="${keys}gap:9px">
      ${fader('Attack', attack, 500)}${fader('Release', release, 1500)}
    </div>
  </div>`
}

function character({ patch: p, change }: Face) {
  return html`<div style=${tray}>
    <div style="${row}gap:8px">
      <b>Character</b>
      <div style="${keys}flex:1">
        ${['Pre', 'Post'].map(
          (name, i) => html`<button type="button" style=${key(i === p.post)}
          title=${'Character ' + (i ? 'after' : 'before') + ' the gate'}
          aria-pressed=${i === p.post} @click=${() => change({ post: i })}>${name}</button>`,
        )}
      </div>
    </div>
    <div style=${keys}>
      ${characters.map((name, i) => {
        const stroke = i === p.shape ? ink : '#9befef'
        const path = Array.from({ length: 65 }, (_, j) => {
          const x = Math.sin((j * Math.PI) / 32) * (1 + 0.06 * p.drive!)
          const y = i === 0 ? Math.tanh(x) : i === 1 ? Math.min(1, Math.max(-1, x)) : Math.sin(x)
          return (j ? 'L' : 'M') + (j + 3) + ' ' + (19 - y * 14)
        }).join(' ')
        return html`<button type="button" style="${key(i === p.shape)}padding:6px 1px 8px"
          aria-pressed=${i === p.shape} @click=${() => change({ shape: i })}>
          <svg viewBox="0 0 70 38" aria-hidden="true" style="display:block;width:100%;height:36px">
            <path d="M3 19H67" stroke=${stroke} stroke-width="1.2" opacity=".4"/>
            <path d=${path} fill="none" stroke=${stroke} stroke-width="2.8" stroke-linecap="round"/>
          </svg>${name}
        </button>`
      })}
    </div>
  </div>`
}

export const face: Draw = state => {
  // Normalize an imported patch with duplicate or out-of-window bin assignments.
  const model = { ...state, patch: { ...state.patch, ...resizeBins(state.patch, state.patch.size!) } }
  return html`<div style="display:grid;gap:9px;min-width:0;padding:clamp(6px,1.75cqi,11px);border-radius:16px;
    font:700 clamp(11px,2.5cqi,13px)/1.3 system-ui,sans-serif;color:${ink};color-scheme:light;
    background:linear-gradient(112deg,#edffff55,transparent 38%,#61d7ff42),
      repeating-linear-gradient(125deg,#ffffff10 0 10px,transparent 10px 20px),
      linear-gradient(#7adcff,#92e2fb 54%,#3187c8);
    box-shadow:inset 0 2px #edffff,inset 0 -4px #0d528e,inset 2px 0 #c6f8ff,inset -2px 0 #2983b8">
    ${glass(model)}${switches(model)}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,222px),1fr));gap:8px;min-width:0">
      ${envelopes(model)}${character(model)}
    </div>
  </div>`
}
