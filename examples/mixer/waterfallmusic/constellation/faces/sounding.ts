import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { html, svg } from 'lit'
import { rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  modes,
  noiseAt,
  outputs,
  position,
  scaled,
  signals,
} from '@waterfallmusic/sdk/constellation/sounding'

const colors = ['#f9bf60', '#8af0cd', '#ff9284', '#8cd4ff']
const pair = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px'
const spread = 'display:flex;justify-content:space-between;align-items:center;gap:4px'
const samples = Array.from({ length: 16 }, (_, i) => i)

function perch(x: number, y: number, size: number) {
  return svg`<g transform=${`translate(${x} ${y}) scale(${size})`} stroke-linejoin="round">
    <path d="M-7 0L-17 -6L-15 0L-17 6ZM-5 -3L-8 -8L2 -6L5 -3ZM-5 3L-3 8L3 4Z"
      fill="#ef6c3f" stroke="#ffa24c"/>
    <path d="M-11 0Q3 -12 13 0Q5 11 -11 0" fill="#f99c45"/>
    <path d="M-10 1Q3 4 12 1Q4 10 -10 1" fill="#ffe49e"/>
    <path d="M-4 -3L-3 0M0 -4L1 1M4 -4Q2 0 5 3" fill="none" stroke="#8d4c32" stroke-width="1.6"/>
    <circle cx="8" cy="-1" r="1.65" fill="#122728"/>
  </g>`
}

// A scan is one bank of 16 holds. Only noise can be reconstructed on the
// face. Strip mode charts timing, with no invented input level or meter.
function sonar({ patch: p, tick }: Face) {
  const { index, phase } = position(p.interval!, tick)
  const head = index % 16
  const noise = p.source === 1
  const x = (i: number) => 16 + 18 * i
  const values = samples.map(i => noiseAt(p.cast!, index - head + i))
  const y = (i: number) => (noise ? 134 - 68 * values[i]! : 100)
  const line = samples.map(i => `${i ? 'V' : 'M16 '}${y(i)}h18`).join('')
  const value = noise ? values[head]!.toFixed(3) : String(head + 1).padStart(2, '0') + '/16'
  const sweep = x(head + phase)
  const bob = 1.5 * Math.sin((tick * Math.PI) / 2)
  return html`<svg viewBox="0 0 320 180" role="img"
    aria-label=${noise ? 'Noise sample ' + value : 'Strip sampling pulse ' + value}
    style="display:block;width:100%;border-radius:10px;background:#061d23">
    <defs>
      <linearGradient id="sl-water" x2="0" y2="1">
        <stop stop-color="#0e5559"/><stop offset=".5" stop-color="#073a41"/><stop offset="1" stop-color="#06212c"/>
      </linearGradient>
      <linearGradient id="sl-sweep">
        <stop stop-color="#7ffff0" stop-opacity="0"/><stop offset="1" stop-color="#79ffee" stop-opacity=".34"/>
      </linearGradient>
      <linearGradient id="sl-sun" x2="0" y2="1">
        <stop stop-color="#ffe893"/><stop offset="1" stop-color="#ff7846"/>
      </linearGradient>
      <pattern id="sl-lines" width="2" height="3" patternUnits="userSpaceOnUse">
        <path d="M0 1H2" stroke="#bcefe7" opacity=".055"/>
      </pattern>
      <clipPath id="sl-glass"><rect width="320" height="180" rx="11"/></clipPath>
      <clipPath id="sl-grid"><rect x="16" y="54" width="288" height="90"/></clipPath>
    </defs>
    <g clip-path="url(#sl-glass)">
      <path fill="#112e33" d="M0 0H320V180H0Z"/>
      <circle cx="266" cy="40" r="29" fill="url(#sl-sun)"/>
      <path d="M227 29h32m8 0h25m-59 5h68m-73 5h74m-77 5h80" stroke="#843a33" opacity=".48"/>
      <path d="M110 52l53 -16l11 3l24 -11l29 8l18 9l35 -8l15 -10l40 -7v41Z" fill="#336060"/>
      <path d="M131 54l56 -14l34 9l14 -3l32 5l56 -19v24Z" fill="#204042"/>
      <path d="M142 18q5 -1 8 4q1 -6 7 -7M164 26q4 -1 6 3q2 -5 6 -5M179 13q3 0 6 3q2 -4 5 -4"
        stroke="#f9e9bc" fill="none" stroke-width="1.5"/>
      <g transform=${`translate(0 ${bob})`} stroke-linejoin="round">
        <path d="M188 41h56l-12 12h-38Z" fill="#f67245" stroke="#ffbd74"/>
        <path d="M193 45h47l-3 3h-43ZM202 41V28h22l7 13Z" fill="#fff0c5"/>
        <path d="M205 39v-8h8v8ZM215 39v-8h7l4 8Z" fill="#174450"/>
        <path d="M200 28h26M212 28V10M192 39l-15 -14" stroke="#f6d698" stroke-width="1.7"/>
        <path d="M212 11h-16l5 4l-5 4h16Z" fill="#fa7741"/>
        <circle cx="198" cy="42" r="3.3" fill="#f75939" stroke="#ffe1ae" stroke-width="1.4"/>
      </g>
      <text x="14" y="34" fill="#b6e4ce" font-size="14" font-weight="bold">${noise ? 'HOLD' : 'PING'}</text>
      <text x="60" y="36" fill="#fff1a4" font-size="24" font-weight="bold">${value}</text>
      <path d="M0 52H320V180H0Z" fill="url(#sl-water)"/>
      <path d="M0 52H320M195 55h45m12 1h29m-20 4h12m-95 -4h13" stroke="#8df8d3" opacity=".8"/>
      <g clip-path="url(#sl-grid)">
        ${samples.map(i => svg`<path d=${`M${x(i)} 54v90`} stroke="#a4efcf" opacity=${i % 4 ? 0.12 : 0.29}/>`)}
        <path d="M16 66H304M16 83H304M16 100H304M16 117H304M16 134H304"
          stroke="#93dec3" opacity=".28" stroke-dasharray="2 3"/>
        <path d="M213 54L126 152H300Z" fill="#8dfad0" opacity=".07"/>
        <path d="M191 80q22 20 44 0M175 98q38 33 76 0M162 118q51 45 102 0"
          fill="none" stroke="#80f3bc" stroke-width="1.4" opacity=".27"/>
        <rect x=${sweep - 46} y="54" width="46" height="90" fill="url(#sl-sweep)"/>
        <path d=${`M${sweep} 54v90`} stroke="#91ffde" stroke-width="1.4"/>
      </g>
      <path d="M0 156Q40 138 93 156T195 164T320 147V180H0Z" fill="#164c4b" stroke="#418477"/>
      <path d="M0 164Q42 150 101 166T220 170T320 155V180H0Z" fill="#09272d" stroke="#35756d"/>
      ${[8, 23, 272, 303, 314].map(
        (a, i) => svg`<path transform=${`translate(${a} ${162 + (i % 3) * 4})`}
        d="M0 0q-12 -9 -7 -22q0 8 8 13q-1 -14 5 -20q-4 11 -2 19l8 -6l-8 17Z" fill="#409581"/>`,
      )}
      ${perch(58 + bob, 156 - bob, 1.2)}
      ${perch(92 + bob, 149, 0.7)}
      ${perch(109 + bob, 160, 0.53)}
      <g fill="none" stroke="#86dec8"><circle cx="81" cy="153" r="2"/><circle cx="87" cy="142" r="1.3"/></g>
      <path d=${line} stroke="#062b34" stroke-width="5.5" fill="none"/>
      <path d=${line} stroke="#9ff7c1" stroke-width="2" fill="none"/>
      ${samples.map(
        i => svg`<circle cx=${x(i)} cy=${y(i)} r=${i % 4 ? 2.6 : 3.6}
        stroke="#0a3439" stroke-width="1.2" fill="#faff9a"/>`,
      )}
      <g transform=${`translate(${x(head)} ${y(head)})`}>
        <circle r=${10 + 10 * phase} fill="none" stroke="#fff3ad" stroke-width="2" opacity=${1 - phase}/>
        <path d="M0 -13V12q1 6 5 0" stroke="#fcd575" stroke-width="2" fill="none"/>
        <circle r="7" fill="#fff7c7" stroke="#0b252a"/>
        <path d="M-7 0a7 7 0 0 1 14 0Z" fill="#f26036"/>
      </g>
      <rect width="320" height="180" fill="url(#sl-lines)"/>
      <rect x="1.5" y="1.5" width="317" height="177" rx="10" fill="none" stroke="#020f15" stroke-width="3"/>
    </g>
  </svg>`
}

function signal(state: Face) {
  const { patch: p, change } = state
  const noise = p.source === 1
  const field = noise ? 'cast' : 'trim'
  const label = noise ? 'Seed' : 'Gain'
  return html`<div style="display:grid;align-content:center;gap:8px;flex:1 1 156px;min-width:0">
    <div role="group" aria-label="Sample source" style="display:flex;gap:4px;flex-wrap:wrap">
      ${signals.map((text, source) =>
        toggleButton({ text, pressed: p.source === source }, () => change({ source })),
      )}
    </div>
    <div class="parameters" style="grid-template-columns:1fr;gap:5px;margin:0;font-weight:bold">
      <label><span>${label}<output>${p[field]}${noise ? '' : ' dB'}</output></span>
        ${rangeInput({
          label: noise ? 'Noise seed' : 'Strip gain',
          unit: noise ? '' : 'dB',
          tip: noise ? 'Noise sequence' : 'Gain before sampling',
          min: noise ? 1 : 0,
          max: noise ? 99 : 36,
          value: p[field]!,
          step: 1,
          change: v => change({ [field]: v }),
        })}
      </label>
      ${state.sockets?.(field)}
      <label><span>Interval<output>${p.interval}% of beat</output></span>
        ${rangeInput({
          label: 'Sampling interval',
          unit: '% of beat',
          tip: 'Time between readings',
          min: 1,
          max: 100,
          step: 1,
          value: p.interval!,
          change: interval => change({ interval }),
        })}
      </label>
      ${state.sockets?.('interval')}
    </div>
    <div aria-hidden="true" style="position:relative;margin:-4px 8px 0;height:22px;
        border-top:2px dashed #bc9469;color:#ffe7b7;font-size:12px">
      ${[1, 25, 50, 75, 100].map(
        n => html`<span style="position:absolute;top:-5px;left:${((n - 1) / 99) * 100}%;
          transform:translateX(-50%);display:grid;justify-items:center;gap:2px">
        <i style="width:8px;height:8px;border:1px solid #ffe7a9;background:#ae643c;border-radius:50%"></i>${n}
      </span>`,
      )}
    </div>
  </div>`
}

function lane(state: Face, i: number) {
  const { patch: p, tick, change, targets } = state
  const title = 'Output ' + (i + 1)
  const color = colors[i]!
  const lo = p['low' + i]!
  const hi = p['high' + i]!
  const mode = p['mode' + i]!
  const invert = !!p['invert' + i]
  const { index } = position(p.interval!, tick)
  const reading = p.source === 1 && mode !== 3 ? scaled(p, i, noiseAt(p.cast!, index)) : undefined
  const left = 3 + 194 * lo
  const right = 3 + 194 * hi
  const ink = invert ? '#122c2e' : color
  const bound = (low: boolean) => {
    const key = low ? 'low' : 'high'
    const value = low ? lo : hi
    return html`<label>
      <span>${low ? 'Low' : 'High'}<output>${value.toFixed(2)}</output></span>
      ${rangeInput({
        label: title + ' ' + key,
        value,
        min: 0,
        max: 1,
        step: 0.01,
        unit: '',
        tip: 'Sample range ' + key,
        change: v =>
          change(
            low
              ? { ['low' + i]: v, ['high' + i]: Math.max(v, hi) }
              : { ['low' + i]: Math.min(lo, v), ['high' + i]: v },
          ),
      })}
    </label>`
  }
  return html`<section aria-label=${title}
    style=${`--accent:${color};min-width:0;padding:8px 7px 5px;border:1px solid #50605b;border-radius:6px;
      background:linear-gradient(#253936,#152421);box-shadow:inset 0 1px #ffffff17,0 2px 2px #0005`}>
    <div style=${spread + ';font:600 12px system-ui;flex-wrap:wrap'}>
      <b title=${targets[i]?.name ?? title}
        style=${`text-align:center;line-height:22px;color:#142020;background:${color};width:22px;border-radius:50%;box-shadow:0 1px 1px black`}>
        ${i + 1}
      </b>
      ${choiceMenu(html, { label: title + ' mode', choices: modes }, mode, v => change({ ['mode' + i]: v }))}
      <output aria-label=${title + ' scaled sample'}
        style=${`min-width:60px;text-align:center;font:14px monospace;background:#0a1716;color:${color};border-radius:3px;padding:4px 0`}>
        ${mode === 3 ? 'Off' : reading === undefined ? '—' : (['', '+', '×'][mode]! + reading.toFixed(3))}
      </output>
    </div>
    <button type="button" aria-label=${title + ' invert'} aria-pressed=${invert}
      @click=${() => change({ ['invert' + i]: Number(!invert) })}
      style="display:flex;width:100%;align-items:center;gap:9px;padding:3px 7px;margin:6px 0;font-weight:bold">
      Invert
      <svg viewBox="0 0 200 24" aria-hidden="true" preserveAspectRatio="none" height="24" width="100%"
        style=${`display:block;min-width:0;opacity:${mode === 3 ? 0.5 : 1}`}>
        <path d="M3 12H197" stroke=${ink} stroke-width="7" stroke-dasharray="1.4 8.3" opacity=".5"/>
        <path d=${`M${left} ${invert ? 5 : 19}L${right} ${invert ? 19 : 5}`}
          stroke=${ink} stroke-width="3" stroke-linecap="round"/>
        <circle cx=${invert ? right : left} cy="19" r="3" fill=${ink}/>
        <circle cx=${invert ? left : right} cy="5" r="4" fill=${ink}/>
        ${
          reading === undefined
            ? null
            : svg`<rect x=${1.5 + 194 * reading} y="1" width="3" height="22" rx="1"
          fill="#fffad8" stroke="#0b2324"/>`
        }
      </svg>
    </button>
    <div class="parameters" style=${pair + ';margin:0'}>${bound(true)}${bound(false)}</div>
  </section>`
}

export const face: Draw = state => html`
  <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:9px;font:12px/1.25 ui-monospace,monospace;color:#f9eccd;
    padding:clamp(6px,1.7cqi,11px);background:linear-gradient(135deg,#466460,#243b3a 44%,#192c2c);
    border-radius:9px;border:1px solid #607871;box-shadow:inset 0 1px #fff4,inset 0 -3px #0a191b">
    <div style="display:flex;align-items:center;gap:11px;flex-wrap:wrap">
      <div style="flex:2 1 238px;min-width:0;background:linear-gradient(#152327,#547066);padding:5px;
        border-radius:14px;box-shadow:inset 0 2px 3px #000a,0 1px #ffffff51">
        ${sonar(state)}
      </div>
      ${signal(state)}
    </div>
    <div style="display:grid;gap:7px;grid-template-columns:repeat(auto-fit,minmax(min(222px,100%),1fr))">
      ${outputs.map(i => lane(state, i))}
    </div>
  </div>`
