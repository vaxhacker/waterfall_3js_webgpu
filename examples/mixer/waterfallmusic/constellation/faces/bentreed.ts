import { keyButton } from '@waterfallmusic/sdk/choice'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import {
  center,
  inputAt,
  last,
  mirror,
  nullCurve,
  outputAt,
  randomize,
  smooth,
  stroke,
  transfer,
} from '@waterfallmusic/sdk/constellation/bentreed'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const jade = '#69f9d8'
const honey = '#ffbc69'
const signed = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(3)

// Two chased sunbursts, mesa silhouettes and a clock glint in a ten-hole comb.
function mouthpiece(tick: number) {
  const glint = Math.floor(((tick % 16) * 10) / 16)
  return html`<svg aria-hidden="true" viewBox="0 0 600 104" width="100%" style="display:block">
    <defs>
      <linearGradient id="reed-brass" x2="0" y2="1">
        <stop stop-color="#7b421e"/><stop offset=".045" stop-color="#ffedba"/>
        <stop offset=".13" stop-color="#d79a4e"/><stop offset=".29" stop-color="#f2c47b"/>
        <stop offset=".54" stop-color="#ffe4a4"/><stop offset=".83" stop-color="#d28c42"/>
        <stop offset=".95" stop-color="#8b4b24"/><stop offset="1" stop-color="#572811"/>
      </linearGradient>
      <linearGradient id="reed-reed" x2=".1" y2="1">
        <stop stop-color="#251725"/><stop offset=".4" stop-color="#73442a"/>
        <stop offset=".75" stop-color="#d28336"/><stop offset="1" stop-color="#2a130e"/>
      </linearGradient>
      <linearGradient id="reed-facet">
        <stop stop-color="#66391c"/><stop offset=".17" stop-color="#e9b871"/>
        <stop offset=".26" stop-color="#fff2c0"/><stop offset=".48" stop-color="#fdde9d"/>
        <stop offset=".86" stop-color="#b17537"/><stop offset="1" stop-color="#6f371c"/>
      </linearGradient>
      <radialGradient id="reed-screw" cx=".3" cy=".3" r=".7">
        <stop stop-color="#fff4ce"/><stop offset="1" stop-color="#aa6d3c"/>
      </radialGradient>
    </defs>
    <rect x="2" y="46" width="596" height="58" rx="8" fill="url(#reed-facet)"/>
    <rect x="7" y="62" width="586" height="37" rx="5" fill="#522b1b" stroke="#ffe2a5"/>
    ${Array.from(
      { length: 10 },
      (_, i) => svg`<g transform=${'translate(' + (20 + i * 56) + ' 65)'}>
      <rect width="55" height="33" rx="2" fill="url(#reed-facet)"/>
      <rect x="5" width="45" height="29" rx="3" stroke="#eec075" stroke-width="2" fill="#170f13"/>
      <path d="M11 3h33l2 19H9z" fill=${glint === i ? '#568c7e' : 'url(#reed-reed)'}/>
      <path d="M12 21h31" stroke-width="3" stroke=${glint === i ? jade : '#efb676'}/>
      <path d="M6 3h43v5H6z" fill="#1f110e99"/>
    </g>`,
    )}
    <path d="M3 66Q1 31 17 12Q25 2 48 2h504q23 0 31 10q16 19 14 54Z"
      fill="url(#reed-brass)" stroke="#321717" stroke-width="2"/>
    <path d="M33 13Q42 9 76 9H524Q558 9 567 13M10 60H590"
      stroke="#fff3bb" stroke-width="2" fill="none"/>
    ${[false, true].map(
      right => svg`<g transform=${right ? 'translate(600 0) scale(-1 1)' : ''}>
      <path d="M63 52Q73 47 76 36L83 36L85 28L100 28L105 39L116 42L123 38L128 24L138 24L140 19L153 19L159 37L175 45L178 52Z"
        fill="#b46c36"/>
      <path d="M49 53Q77 40 98 49Q121 34 141 44L175 50V53Z" fill="#754024"/>
      <path d="M117 45V23m0 10q-8 0-8-5v-1m9 11q7 0 7-6v-1" stroke="#58301f" stroke-width="4" stroke-linecap="round" fill="none"/>
      <circle cx="64" cy="28" r="10" fill="#bc562d"/>
      ${Array.from(
        { length: 12 },
        (_, i) => svg`<path transform=${'rotate(' + i * 30 + ' 64 28)'}
        d="M64 15v-3" stroke="#9e4a22" stroke-width="2"/>`,
      )}
      <path d="M193 14L199 28L215 29L203 38L206 52L193 44L180 52L183 38L171 29L187 28Z"
        fill="#20695a" stroke="#5a301b" stroke-width="2"/>
      <path d="M193 18V35L179 30L192 34L182 48L194 35L203 48L195 34L208 30L194 32Z" fill="#80d7ab"/>
      <circle cx="30" cy="38" r="10" fill="#592816" stroke="#fde2ac"/>
      <circle cx="30" cy="38" r="8" fill="url(#reed-screw)"/>
      <path d="M24 42l12-8" stroke="#593320" stroke-width="3"/>
    </g>`,
    )}
    <g font-family="Georgia,serif" font-weight="900" text-anchor="middle" font-size="29" letter-spacing="2">
      <text x="300" y="44" fill="#fff0a9" textLength="152" lengthAdjust="spacingAndGlyphs">SALOON</text>
      <text x="300" y="42" fill="#552212" textLength="152" lengthAdjust="spacingAndGlyphs">SALOON</text>
    </g>
    <path d="M224 17Q300 7 376 17Q300 12 224 17M224 48Q300 56 376 48Q300 60 224 48" fill="#a45729"/>
  </svg>`
}

const edge = 24
const size = 256
const span = 2 * edge + size
const x = (i: number) => edge + (i * size) / last
const y = (v: number) => edge + ((1 - v) * size) / 2
const limit = (v: number) => Math.max(0, Math.min(last, v))

function pane({ patch: p, change }: Face) {
  const cursor = p.cursor!
  const value = outputAt(p, cursor)
  const input = inputAt(cursor)
  const draw = (e: PointerEvent) => {
    const node = e.currentTarget as SVGSVGElement
    if (!e.isPrimary) return
    if (e.type === 'pointerdown') {
      if (e.button !== 0) return
      node.focus({ preventScroll: true })
      node.setPointerCapture(e.pointerId)
      node.dataset.pointer = String(e.pointerId)
    } else if (node.dataset.pointer !== String(e.pointerId) || !node.hasPointerCapture(e.pointerId)) return
    const box = node.getBoundingClientRect()
    if (!box.width || !box.height) return
    const index = limit(Math.round(((((e.clientX - box.left) * span) / box.width - edge) * last) / size))
    const level = Math.min(
      1,
      Math.max(-1, 1 - ((((e.clientY - box.top) * span) / box.height - edge) * 2) / size),
    )
    const edit =
      e.type === 'pointerdown' || !node.dataset.point
        ? stroke(index, level, index, level)
        : stroke(Number(node.dataset.point), Number(node.dataset.level), index, level)
    node.dataset.point = String(index)
    node.dataset.level = String(level)
    change(edit)
  }
  const adjust = (e: KeyboardEvent) => {
    const stride = e.shiftKey ? 4 : 1
    const next = e.key === 'ArrowLeft' ? cursor - stride : e.key === 'ArrowRight' ? cursor + stride : cursor
    const values: Record<string, number> = {
      ArrowUp: value + stride / 64,
      ArrowDown: value - stride / 64,
      PageUp: value + 0.25,
      PageDown: value - 0.25,
      Home: -1,
      End: 1,
      Delete: input,
    }
    if (next === cursor && !Object.hasOwn(values, e.key)) return
    e.preventDefault()
    e.stopPropagation()
    if (next !== cursor) change({ cursor: limit(next) })
    else change(stroke(cursor, value, cursor, values[e.key]!))
  }

  const path = (offset: number) =>
    Array.from({ length: center + 1 }, (_, i) => {
      const index = offset + i
      return x(index) + ',' + y(outputAt(p, index)).toFixed(2)
    }).join(' ')
  const line = (offset: number, color: string) => {
    const trace = 'M' + path(offset)
    return svg`<path d=${trace + 'V152H' + x(offset) + 'Z'} fill=${color} opacity=".1"/>
      <path d=${trace} stroke=${color} stroke-width="9" opacity=".19"/>
      <path d=${trace} stroke=${color} stroke-width="3.6"/>`
  }

  return html`<div style="flex:1 1 211px;min-width:0;max-width:340px;border-radius:14px;
    border:3px solid #d79b59;background:radial-gradient(ellipse at 48% 43%,#16413c,#091d21 75%);
    box-shadow:0 0 0 2px #2c110e,0 4px 5px #1a060ab0,inset 0 3px 12px #020507">
    <svg viewBox="0 0 304 304" width="100%" role="slider" tabindex="0" aria-orientation="vertical"
      aria-label="Transfer curve output" aria-valuemin="-1" aria-valuemax="1" aria-valuenow=${value}
      aria-valuetext=${cursor === center ? 'Zero input, fixed at zero' : 'Input ' + signed(input) + ', output ' + signed(value)}
      aria-description="Left and right select input. Up and down edit output. Delete restores the selected point."
      @keydown=${focusedKey(adjust)} @pointerdown=${draw} @pointermove=${draw} @pointerup=${draw}
      style="display:block;touch-action:none;cursor:crosshair;user-select:none;border-radius:11px;outline-offset:-2px">
      <title>Transfer curve · Input across, output up</title>
      <g stroke="#94e7c5" opacity=".23" stroke-width="1">
        ${Array.from(
          { length: 17 },
          (_, i) => svg`<path opacity=${i % 2 ? 0.42 : 1}
          d=${'M24 ' + x(i * 4) + 'h256M' + x(i * 4) + ' 24v256'}/>`,
        )}
      </g>
      <path d="M24 152h256M152 24v256" stroke="#95d9be" stroke-width="1.4" opacity=".7"/>
      <path d="M24 280L280 24" stroke="#e8ddbb" stroke-width="1.2" stroke-dasharray="4 6" opacity=".48"/>
      <g font-family="monospace" font-size="15" font-weight="600" text-anchor="middle" fill="#bbe5c9">
        <text x="152" y="18">+1</text><text x="152" y="297">−1</text>
        <text x="11" y="157">−1</text><text x="292" y="157">+1</text>
        <text x="249" y="297" letter-spacing="2">INPUT</text>
        <text transform="translate(17 65) rotate(-90)" letter-spacing="2">OUTPUT</text>
      </g>
      <g stroke-linejoin="round" stroke-linecap="round" fill="none">
        ${line(0, jade)}${line(center, honey)}
      </g>
      <circle cx="152" cy="152" r="4" stroke="#fff7c7" stroke-width="2" fill="#0a2325"/>
      <path d=${'M24 ' + y(value) + 'H280M' + x(cursor) + ' 24V280'}
        stroke="#ffeab2" stroke-dasharray="3 4" stroke-width="1.4" opacity=".7"/>
      <circle cx=${x(cursor)} cy=${y(value)} r="8" stroke="#fff5c4" stroke-width="2.5" fill="#14282a"/>
      <circle cx=${x(cursor)} cy=${y(value)} r="3.5" fill=${input < 0 ? jade : honey}/>
    </svg>
  </div>`
}

function readout({ patch: p, tick }: Face) {
  const index = p.cursor!
  const input = inputAt(index)
  const color = input < 0 ? jade : honey
  // A reference sine, not a bus meter. The dot follows one cycle per host bar.
  const sine = (t: number) => 0.4 * Math.sin(t * Math.PI * 2)
  const height = (sample: number) => 30 - 24 * sample
  const wave = (shape: boolean) =>
    Array.from({ length: 193 }, (_, i) => {
      const u = sine(i / 192)
      return 4 + i + ',' + height(shape ? transfer(p, u) : u).toFixed(2)
    }).join(' ')
  const phase = (tick / 16) % 1
  const meter = (label: string, v: number) => html`<span>
    <span style="display:block;letter-spacing:1px;color:#d6c99e;font:700 11px system-ui">${label}</span>
    <output style="font:700 clamp(14px,3.5cqi,20px) monospace;color:${color}">${signed(v)}</output>
  </span>`
  return html`<div style="box-shadow:inset 0 2px 6px #000b,0 1px 0 #f4c57e;background:#112526;
    border:2px solid #260e09;border-radius:8px;padding:5px 3px 0">
    <div style="text-align:center;display:grid;grid-template-columns:1fr 1fr">
      ${meter('Input', input)}${meter('Output', outputAt(p, index))}
    </div>
    <svg viewBox="0 0 200 60" width="100%" role="img" aria-label="Sine wave transfer preview"
      style="display:block;max-height:68px">
      <title>Preview · 40% sine before and after shaping</title>
      <path d="M4 30h192M100 4v52" stroke="#48716b"/>
      <polyline points=${wave(false)} fill="none" stroke="#e7d9ac" stroke-width="1.6" stroke-dasharray="4 3"/>
      <polyline points=${wave(true)} fill="none" stroke=${color} stroke-width="2.6" stroke-linejoin="round"/>
      <circle cx=${4 + 192 * phase} cy=${height(transfer(p, sine(phase)))} r="3.5" fill="#fff1cd"/>
    </svg>
  </div>`
}

function keys({ patch: p, change }: Face) {
  const key = (
    label: string,
    description: string,
    action: () => void,
    tone: string,
    icon: string,
    detail = '',
  ) =>
    keyButton(
      html,
      {
        label: detail ? label + ' ' + detail : label,
        hint: description,
        style: `display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:1px 5px;
      padding:5px 2px;min-height:39px;color:#321810;font:bold clamp(12px,2.6cqi,15px)/1.15 Georgia,serif;
      background:linear-gradient(#fff7,transparent 45%,#63310624 80%),${tone};
      border:1px solid #3e160d;box-shadow:inset 0 -4px 1px #63311366,inset 0 2px #fff8,0 2px 3px #17090a;
      border-radius:6px;outline-offset:0`,
      },
      html`<svg viewBox="0 0 22 20" width="18" height="18" aria-hidden="true">
        <path d=${icon} fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg><span>${label}${detail ? html`<span style="display:block;font:700 11px/1.2 system-ui">${detail}</span>` : null}</span>`,
      action,
    )
  return html`<div style="display:grid;gap:7px;grid-template-columns:repeat(2,minmax(0,1fr))">
    ${key(
      'Mirror',
      'Mirror positive inputs onto negative inputs',
      () => change(mirror(p, 1)),
      honey,
      'M2 18Q8 18 11 10Q14 2 20 2M15 13h6m-3-3v6',
      'from +',
    )}
    ${key(
      'Mirror',
      'Mirror negative inputs onto positive inputs',
      () => change(mirror(p, -1)),
      jade,
      'M2 18Q8 18 11 10Q14 2 20 2M1 7h6',
      'from −',
    )}
    ${key('Smooth', 'Average neighboring points', () => change(smooth(p)), '#f6ce90', 'M2 13Q6 2 11 10T20 7')}
    ${key(
      'Linear',
      'Restore the diagonal, zero dB drive and unity output',
      () => change(nullCurve()),
      '#f6ce90',
      'M3 18L19 2',
      'Drive 0 dB',
    )}
    <div style="grid-column:1/-1;display:grid">
      ${key(
        'Random',
        'Randomize the curve within ±0.25',
        () => change(randomize(p)),
        '#f19b77',
        'M3 3H19V17H3ZM7 7h.6m3.2 3h.6m3.2 3h.6',
      )}
    </div>
  </div>`
}

export const face: Draw = state => html`<section aria-label="Transfer curve editor"
  style="background:repeating-linear-gradient(178deg,transparent 0 3px,#421d1244 4px 5px,transparent 6px 10px,#f8592012 12px 14px),
    linear-gradient(105deg,#452019,#8c4327 42%,#5a281e 75%,#301716);
    border-radius:11px;box-shadow:inset 0 0 0 2px #c28346,inset 0 -5px #5c2812">
  ${mouthpiece(state.tick)}
  <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px;
    padding:clamp(9px,2.7cqi,15px)">
    ${pane(state)}
    <div style="display:grid;gap:10px;flex:1 1 162px;min-width:0;max-width:340px">
      ${readout(state)}${keys(state)}
    </div>
  </div>
  <div style="height:8px;background:linear-gradient(#ffc779,#97602a 55%,#62371f);border-radius:0 0 12px 12px"></div>
</section>`
