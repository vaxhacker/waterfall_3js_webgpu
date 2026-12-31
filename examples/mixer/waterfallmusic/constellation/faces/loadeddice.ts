import { keyButton } from '@waterfallmusic/sdk/choice'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import type { Patch } from '@waterfallmusic/sdk/constellation/types'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  flat,
  height,
  histogram,
  historySize,
  points,
  spillAt,
  uniform,
} from '@waterfallmusic/sdk/constellation/loadeddice'

type Spill = ReturnType<typeof spillAt>
const gold = '#ffd787'
const jade = '#68f6cb'
const pink = '#ff8893'
const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v))

function pips(count: number, transform: string, ink: string) {
  const dots = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]]
  return svg`<g transform=${transform} fill=${ink} stroke="#43112566" stroke-width=".9">
    ${dots[count]!.map(i => svg`<circle cx=${((i % 3) - 1) * 11} cy=${(Math.floor(i / 3) - 1) * 11} r="3.7"/>`)}
  </g>`
}

function die(x: number, y: number, angle: number, face: number, pearl: boolean) {
  const ink = pearl ? '#7d102e' : '#fff6cb'
  const top = face === 1 || face === 6 ? 2 : 1
  const right = [0, 3, 4, 2, 5, 3, 4][face]!
  return svg`<g transform=${'translate(' + x + ' ' + y + ') rotate(' + angle + ')'}>
    <rect x="-19" y="-14" width="44" height="41" rx="7" fill="#260913" opacity=".65"/>
    <path d="M-20 -17L-11 -26Q-9 -29 -5 -29H24Q30 -29 30 -23V7Q30 11 26 14L19 20Z"
      fill=${pearl ? '#e8b784' : '#9b103d'} stroke="#ffdb99" stroke-width="1.4"/>
    <path d="M-20 -17L-11 -26Q-9 -29 -5 -29H24L28 -27L19 -18Z"
      fill=${pearl ? '#fffdf3' : '#ff6b83'}/>
    ${pips(top, 'matrix(1 0 -.24 .24 5 -24)', ink)}
    ${pips(right, 'matrix(.23 -.22 0 1 25 -4)', ink)}
    <rect x="-21" y="-20" width="42" height="42" rx="7" fill=${pearl ? 'url(#spill-pearl)' : 'url(#spill-ruby)'}
      stroke="#fff1b4" stroke-width="1.5"/>
    <path d="M-18 3V-12Q-18 -17 -13 -17H14Q3 -10 -18 3" fill="white" opacity=".35"/>
    ${pips(face, 'translate(0 1)', ink)}
  </g>`
}

function dice({ roll, draw, phase }: Spill) {
  const tilt = 6 * (1 - phase) ** 4
  return html`<svg aria-hidden="true" viewBox="0 0 144 83" style="display:block;width:100%">
    <defs>
      <linearGradient id="spill-ruby" x2=".65" y2="1">
        <stop stop-color="#ffb794"/><stop offset=".27" stop-color="#ff3759"/>
        <stop offset=".75" stop-color="#c30037"/><stop offset="1" stop-color="#70062c"/>
      </linearGradient>
      <linearGradient id="spill-pearl" x2=".4" y2="1">
        <stop stop-color="white"/><stop offset=".68" stop-color="#fff6d5"/><stop offset="1" stop-color="#f2c78b"/>
      </linearGradient>
      <path id="spill-star" d="M0 -11L2 -2L10 0L2 2L0 11L-2 2L-10 0L-2 -2Z"/>
    </defs>
    <g fill="#ffe495">
      <path d="M6 16h2v2H6zM24 70h3v3h-3zM90 5h2v2h-2zM123 15h3v3h-3zM139 60h2v2h-2z"/>
      <use href="#spill-star" transform="translate(16 29) scale(.62)"/>
      <use href="#spill-star" transform="translate(78 67) scale(.62)"/>
      <use href="#spill-star" transform="translate(103 11) scale(.71)"/>
    </g>
    ${die(43, 44, -19 + tilt, 1 + Math.floor(roll * 6), false)}
    ${die(97, 45, 17 - tilt, Math.min(6, 1 + Math.floor(draw * 6)), true)}
    <g fill="white" opacity=${0.62 + tilt / 16}>
      <use href="#spill-star" transform="translate(50 12)"/>
      <use href="#spill-star" transform="translate(122 34) scale(.8)"/>
    </g>
  </svg>`
}

function meter(label: string, value: number, color: string) {
  return html`<div role="meter" aria-label=${label} aria-valuemin="0" aria-valuemax="1" aria-valuenow=${value.toFixed(3)}>
    <div style="display:flex;align-items:baseline;justify-content:space-between">
      <b style="font-size:12px;letter-spacing:.05em">${label}</b>
      <span style=${'font:700 clamp(14px,3.7cqw,21px) monospace;color:' + color}>${value.toFixed(3)}</span>
    </div>
    <div style="margin-top:5px;height:7px;background:#200e1c;border-radius:3px;box-shadow:0 1px #ffc88055,inset 0 2px 3px #0009">
      <div style="height:100%;border-radius:3px;background:${color};width:${value * 100}%;
        box-shadow:inset 0 1px #fff7,inset -2px 0 #fff9"></div>
    </div>
  </div>`
}

// The captured element survives Lit updates during the stroke. Interpolate
// over any crossed bars, including when the pointer leaves the drawing area.
function paint(e: PointerEvent, change: Face['change']) {
  const node = e.currentTarget as HTMLElement
  const begin = e.type === 'pointerdown'
  if (!e.isPrimary) return
  if (begin) {
    if (e.button !== 0) return
    node.setPointerCapture(e.pointerId)
  } else if (!node.hasPointerCapture(e.pointerId)) return
  const rect = node.getBoundingClientRect()
  if (!(rect.width && rect.height)) return
  const i = clamp(Math.floor(((e.clientX - rect.left) / rect.width) * points.length), points.length - 1)
  const y = clamp(Math.round(2 * (110 - ((e.clientY - rect.top) / rect.height) * 120)) / 2, 100)
  const prev = begin ? i : Number(node.dataset.bar)
  const old = begin ? y : Number(node.dataset.height)
  if (!begin && i === prev && old === y) return
  const edit: Patch = { [points[i]!]: y }
  const distance = Math.abs(i - prev)
  for (let k = 1; k < distance; k++) {
    const j = prev + k * Math.sign(i - prev)
    edit[points[j]!] = Math.round(2 * (old + ((y - old) * k) / distance)) / 2
  }
  node.dataset.bar = String(i)
  node.dataset.height = String(y)
  change(edit)
}

function key(e: KeyboardEvent, i: number, value: number, change: Face['change']) {
  const delta = e.shiftKey ? 5 : 0.5
  const values: Patch = {
    Home: 0,
    End: 100,
    ArrowUp: value + delta,
    ArrowDown: value - delta,
    ArrowRight: value + delta,
    ArrowLeft: value - delta,
    PageUp: value + 10,
    PageDown: value - 10,
  }
  if (!Object.hasOwn(values, e.key)) return
  e.preventDefault()
  e.stopPropagation()
  change({ [points[i]!]: clamp(values[e.key]!, 100) })
}

function editor({ patch, change }: Face, state: Spill) {
  const bars = points.map(p => patch[p]!)
  const coords = bars.map((v, i) => 20 + i * 40 + ',' + (110 - v)).join(' ')
  const x = 20 + 320 * (patch.drawing ? state.draw : state.roll)
  const y = 110 - 100 * (patch.drawing ? height(patch, state.draw) : state.draw)
  const brush = (e: PointerEvent) => paint(e, change)
  return html`<div role="group" aria-label="Distribution curve"
    style="position:relative;display:grid;grid-template-columns:repeat(9,minmax(0,1fr));cursor:crosshair;
      height:clamp(122px,29cqw,176px);touch-action:none;user-select:none;margin:6px 0 0;
      box-shadow:inset 0 3px 8px #001310,0 1px #d9ffdc40;border-radius:5px;
      background:radial-gradient(ellipse at center,#194f42,#052923)"
    @pointerdown=${brush} @pointermove=${brush} @pointerup=${brush}>
    <svg viewBox="0 0 360 120" preserveAspectRatio="none" aria-hidden="true"
      style="width:100%;height:100%;position:absolute;pointer-events:none">
      <defs>
        <linearGradient id="spill-stack" x2="0" y2="1">
          <stop stop-color="#ffc459" stop-opacity=".94"/>
          <stop offset=".55" stop-color="#ed912c" stop-opacity=".68"/>
          <stop offset="1" stop-color="#fa6950" stop-opacity=".22"/>
        </linearGradient>
        <pattern id="spill-groove" width="10" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 1H10" stroke="#001303" stroke-opacity=".38" stroke-width="2"/>
        </pattern>
      </defs>
      <path d="M2 10H358M2 35H358M2 60H358M2 85H358M2 110H358" stroke="#fbffc0" stroke-opacity=".23"
        stroke-dasharray="3 4"/>
      ${bars.map(
        (v, i) => svg`<g transform=${'translate(' + (4 + 40 * i) + ' 0)'}>
        <rect width="32" y="10" height="100" rx="2" fill="#000" opacity=".13"/>
        <rect width="32" y=${110 - v} height=${v} fill="url(#spill-stack)"/>
        <rect width="32" y=${110 - v} height=${v} fill="url(#spill-groove)"/>
      </g>`,
      )}
      <polyline points=${coords} stroke="#381f14" stroke-width="4" fill="none" stroke-linejoin="round"/>
      <polyline points=${coords} stroke="#fff1ac" stroke-width="2" fill="none" stroke-linejoin="round"/>
      ${bars.map(
        (v, i) => svg`<g transform=${'translate(' + (20 + i * 40) + ' ' + (110 - v) + ')'}>
        <rect x="-15" y="-4" width="30" height="9" rx="2" fill="#c97d3f" stroke="#432517"/>
        <rect x="-15" y="-4" width="30" height="6" rx="2" fill="#ffdf90"/>
        <path d="M-13 -3H13" stroke="#fffbd5"/><path d="M-4 -2V1M0 -2V1M4 -2V1" stroke="#a3592a"/>
      </g>`,
      )}
      <path d=${'M' + x + ' 119V' + y + 'H1'} fill="none" stroke=${pink} stroke-dasharray="4 3"
        stroke-width="1.5" vector-effect="non-scaling-stroke"/>
      <path transform=${'translate(' + x + ' ' + y + ')'} d="M0 -8L7 0L0 8L-7 0Z" fill="#ed1546" stroke="#fff7df" stroke-width="2"/>
    </svg>
    ${bars.map(
      (v, i) => html`<div role="slider" tabindex="0" aria-orientation="vertical"
      aria-label=${'Curve at ' + i * 12.5 + '%'} aria-valuemin="0" aria-valuemax="100" aria-valuenow=${v}
      aria-valuetext=${v + (patch.drawing ? '% weight' : '% draw')}
      title=${patch.drawing ? `${i * 12.5}% draw · ${v}% weight` : `${i * 12.5}% roll · ${v}% draw`}
      style="position:relative;border-radius:4px;outline-offset:-2px;outline-color:${jade}"
      @keydown=${focusedKey((e: KeyboardEvent) => key(e, i, v, change))}></div>`,
    )}
  </div>`
}

const row = 'display:flex;align-items:center;justify-content:space-between;gap:4px;font-weight:700'

function history(p: Patch, { index, draw }: Spill) {
  const { counts, odds, total } = histogram(p, index)
  const scale = 44 / Math.max(4, ...counts, ...odds.map(probability => probability * historySize))
  const current = Math.min(counts.length - 1, Math.floor(draw * counts.length))
  return html`<div style=${row + ';margin:11px 1px 5px'}>
    <span style=${'color:' + jade}>Recent <span style="font:12px monospace">${total}/${historySize}</span></span>
    <span style=${'color:' + gold}>━ Odds</span>
  </div>
  <svg viewBox="0 0 320 54" preserveAspectRatio="none" style="display:block;width:100%;height:clamp(46px,11cqw,68px);
    border-radius:5px;background:#061f1b;box-shadow:inset 0 2px 6px #0009,0 1px #d9ffdc40"
    role="img" aria-label=${'Recent draws from low to high in 16 bins. ' + counts.join(', ')}>
    ${counts.map((n, i) => {
      const height = scale * n
      const mark = 49 - odds[i]! * historySize * scale
      return svg`<g transform=${'translate(' + (20 * i) + ' 0)'}>
        <title>${i * 6.25}% – ${(i + 1) * 6.25}% · ${n} draws · ${(100 * odds[i]!).toFixed(1)}% odds</title>
        <rect x="2" y="4" width="16" height="45" rx="2" fill="#10372e"/>
        <rect x="2" y=${49 - height} width="16" height=${height} rx="1" fill=${current === i ? pink : jade}/>
        <path d=${'M2 ' + mark + 'h16'} stroke=${gold} stroke-width="2"/>
      </g>`
    })}
  </svg>
  <div style="display:flex;justify-content:space-between;margin-top:3px;color:#a8caba;font:11px monospace">
    <span>0</span><span>0.5</span><span>1</span>
  </div>`
}

export const face: Draw = state => {
  const { patch, tick, change } = state
  const spill = spillAt(patch, tick)
  return html`<section style="color:#fff1ce;padding:clamp(7px,2cqw,13px);border-radius:11px;border:1px solid #e6ab66;
    background:repeating-linear-gradient(124deg,#fff4b905 0 2px,transparent 2px 6px),
      radial-gradient(ellipse at 7% 1%,#b01746,transparent 60%),linear-gradient(115deg,#77133d,#401331 64%,#210e20);
    box-shadow:inset 0 0 0 3px #471026,inset 0 0 0 4px #f9c47788,inset 0 2px 9px #ffdb9a66">
    <div style="display:grid;grid-template-columns:32% minmax(0,1fr);align-items:center;gap:clamp(9px,3cqw,20px);
      margin:2px 5px 10px 1px">
      ${keyButton(
        html,
        {
          label: 'Reseed',
          hint: 'Roll a new seed',
          style: `padding:2px 0 4px;color:#ffe5a7;font:bold 12px system-ui;letter-spacing:.07em;
          border-radius:10px;border-color:#ffc272;
          background:radial-gradient(ellipse at center,#b62756,#510823);box-shadow:0 3px #320a17,inset 0 1px 2px #fff5`,
        },
        html`${dice(spill)}Reseed`,
        () => change({ seed: ((patch.seed! + 136) % 999) + 1 }),
      )}
      <div style="display:grid;gap:clamp(10px,2.3cqw,18px)">
        ${meter('Draw', spill.draw, pink)}${meter('Out', spill.output, jade)}
      </div>
    </div>
    <div style="padding:clamp(6px,1.65cqw,11px) clamp(4px,calc(3cqw - 4px),11px);background:linear-gradient(150deg,#165443,#0c3028 72%);
      border-radius:7px;border:1px solid #ffc77dcc;box-shadow:0 2px 3px #260916aa,inset 0 1px 2px #001c0faa">
      <div style=${row}>
        <span style="letter-spacing:.04em">Curve</span>
        ${keyButton(
          html,
          {
            label: 'Set uniform',
            style: `color:#472916;border-color:#fff5b7;font-size:12px;font-weight:700;
          border-radius:5px;background:linear-gradient(#fff0b8,#ecb659);box-shadow:0 2px #764027`,
          },
          'Set uniform',
          () => change(patch.drawing ? flat : uniform),
        )}
      </div>
      ${editor(state, spill)}
      ${history(patch, spill)}
    </div>
  </section>`
}
