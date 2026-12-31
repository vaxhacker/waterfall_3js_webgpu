import { keyButton } from '@waterfallmusic/sdk/choice'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { ricePlan, ricePoints } from '@waterfallmusic/sdk/constellation/wildrice'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const ink = '#392727',
  butter = '#fff1c8'
const spark = 'M0 -8Q1 -1 6 0Q1 1 0 8Q-1 1 -6 0Q-1 -1 0 -8'
const cap =
  'border:1px solid #3f251e;border-radius:7px;box-shadow:inset 0 2px #fff8,0 3px #482c24,0 4px 3px #291f1b99'

function flower(x: number, flip: number) {
  return svg`<g transform="translate(${x} 116) scale(${flip} 1)">
    <path d="M-13 16Q-1 22 0 4Q4 17 13 14Q7 24 0 18Q-10 26 -13 16" fill="#2b796b"/>
    <path d="M-10 12Q-19 8 -15 1Q-6 1 -10 12M6 10Q3 2 12 0Q15 7 6 10" fill="#60a789"/>
    ${Array.from(
      { length: 6 },
      (_, i) => svg`<ellipse rx="3.1" ry="5.7" cy="-6"
      transform="rotate(${i * 60 + 10})" fill=${i % 2 ? '#bd402b' : '#f57331'}/>`,
    )}
    <circle r="4.1" fill="#ffa836" stroke=${butter}/>
  </g>`
}

function cooker({ patch: p, change, tick }: Face, windowMs: number) {
  const hold = !!p.freeze
  const hot = hold ? '#55ebfc' : '#ff9f36'
  const action = hold ? 'Resume' : 'Freeze'
  return keyButton(
    html,
    {
      label: hold ? 'Resume recording' : 'Freeze recording',
      pressed: hold,
      style: `flex:1 1 144px;padding:0 0 3px;display:flex;align-items:center;justify-content:center;
      flex-direction:column;background:transparent;border:none;box-shadow:none;gap:2px`,
    },
    html`<svg viewBox="0 0 208 168" width="100%" aria-hidden="true" style="display:block;max-width:240px">
      <defs>
        <linearGradient id="riceMetal">
          <stop stop-color="#5b5350"/><stop offset=".12" stop-color="#f8f7de"/>
          <stop offset=".29" stop-color="#afb4a9"/><stop offset=".45" stop-color="white"/>
          <stop offset=".73" stop-color="#f7f3e0"/><stop offset=".89" stop-color="#9d9382"/>
          <stop offset="1" stop-color="#494040"/>
        </linearGradient>
        <linearGradient id="ricePot">
          <stop stop-color="#c08d69"/><stop offset=".15" stop-color="#ffe8b3"/>
          <stop offset=".28" stop-color="#fff6d6"/><stop offset=".77" stop-color="#ffebbf"/>
          <stop offset="1" stop-color="#b97a4f"/>
        </linearGradient>
        <linearGradient id="riceLid" x2="0" y2="100%">
          <stop stop-color=${hold ? '#bff7ec' : '#ffc774'}/>
          <stop offset=".55" stop-color=${hold ? '#40bcb9' : '#ec632d'}/>
          <stop offset="1" stop-color=${hold ? '#166987' : '#a22f21'}/>
        </linearGradient>
      </defs>
      <ellipse cx="104" cy="155" rx="84" ry="9" fill="#09292c" opacity=".55"/>
      <g fill=${butter} opacity=".75">
        <path d=${spark} transform="translate(17 43)"/>
        <path d=${spark} transform="translate(188 28) scale(1.3)"/>
        <path d=${spark} transform="translate(39 16) scale(.7)"/>
        <circle cx="31" cy="36" r="2"/><circle cx="173" cy="43" r="1.8"/>
      </g>
      ${
        hold
          ? svg`<g fill="#adfcff">
        ${[54, 104, 148].map(
          (x, i) => svg`<path transform="translate(${x} ${i === 1 ? 16 : 28})"
          d="M-9 0H9M-4 -8L4 8M-4 8L4 -8" stroke="#adfcff" stroke-width="2" stroke-linecap="round"/>`,
        )}
      </g>`
          : svg`<g fill="#fff8d7" stroke-linecap="round">
        ${[58, 103, 146].map(
          (x, i) => svg`<path transform="translate(${x} ${i === 1 ? 29 : 49})"
          fill="none" opacity=".42" stroke="#fff5cc" stroke-width="4"
          d="M0 0c-10 -11 13 -14 3 -25"/>`,
        )}
        ${Array.from({ length: 18 }, (_, i) => {
          const t = (i * 0.382 + tick * 0.21) % 1
          const x = [58, 103, 146][i % 3]! + Math.sin(8 * t + i * 2) * 10
          const y = (i % 3 === 1 ? 36 : 55) - t * 45
          return svg`<ellipse rx="2.5" ry="5" transform="translate(${x} ${y}) rotate(${i * 103 + t * 140})"
            opacity=${1 - t}/>`
        })}
      </g>`
      }
      <g stroke=${ink} stroke-linejoin="round" stroke-width="3">
        <path d="M46 138l4 17h16l5 -17M137 138l5 17h16l4 -17" fill="#55403a"/>
        <path d="M38 77H14Q5 77 9 87L16 99Q19 102 35 102M170 77h24Q203 77 199 87L192 99Q189 102 173 102"
          fill="#604036"/>
        <path d="M13 82h17M178 82h17" stroke="#c38d63" stroke-linecap="round"/>
        <path d="M32 70L36 121Q37 143 60 146Q104 152 148 146Q171 143 172 121L176 70Z"
          fill="url(#ricePot)"/>
        <path d="M79 53V40Q79 29 91 29H117Q129 29 129 40V53H118V42Q118 39 115 39H93Q90 39 90 42V53Z"
          fill="#64483a"/>
        <path d="M85 36Q87 33 94 33H119" stroke="#b48663" stroke-linecap="round"/>
        <path d="M31 71Q31 47 104 47T177 71Z" fill="url(#riceLid)"/>
        <path d="M48 62Q63 53 95 53" stroke="#fff5c3" stroke-linecap="round"/>
        <rect x="28" y="69" width="152" height="10" rx="4" fill="url(#riceMetal)"/>
      </g>
      <path d="M41 128Q53 142 104 141T167 128Q165 146 104 146T41 128" fill="#9a4f2f" opacity=".34"/>
      ${flower(59, 1)}${flower(149, -1)}
      <rect x="78" y="89" width="52" height="48" rx="10" fill="url(#riceMetal)" stroke="#ae7b58" stroke-width="2"/>
      <rect x="82" y="93" width="44" height="40" rx="7" fill=${ink}/>
      <circle cx="104" cy="110" r="11" fill=${hot} opacity=".22"/>
      <text x="104" y="107" text-anchor="middle" fill=${hot} font-family="monospace"
        font-size="13" font-weight="bold">${hold ? 'HELD' : 'ROLL'}</text>
      <rect x="85" y="112" width="38" height="16" rx="4" fill="#180f12"/>
      <rect x="87" y=${hold ? 117 : 112} width="34" height="10" rx="3" fill="url(#riceLid)"/>
    </svg>
    <span style="${cap};display:block;background:linear-gradient(${hold ? '#b7fbff,#65cbd9' : '#fff3c3,#ffc46e'});
      font:bold 13px/1.25 system-ui;color:#422920;padding:7px 9px;min-width:90%">${action} · ${windowMs} ms</span>`,
    () => change({ freeze: hold ? 0 : 2 }),
  )
}

const pointX = (index: number) => 18 + 36 * index
const pointY = (value: number) => 112 - (98 * value) / 127
const bounded = (value: number) => Math.max(0, Math.min(127, Math.round(value)))

function graph({ patch: p, change }: Face) {
  const target = p.engine ? 'Delay' : 'Pitch'
  const points = ricePoints.map(k => p[k]!)
  const trace = points.map((v, i) => pointX(i) + ' ' + pointY(v)).join('L')
  function draw(event: PointerEvent) {
    const panel = event.currentTarget as SVGSVGElement
    const rect = panel.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const start = event.type === 'pointerdown'
    if (start) {
      if (event.button !== 0 || !event.isPrimary) return
      panel.setPointerCapture(event.pointerId)
    } else if (!panel.hasPointerCapture(event.pointerId)) return
    const x = ((event.clientX - rect.left) * 324) / rect.width
    const y = ((event.clientY - rect.top) * 146) / rect.height
    const i = Math.max(0, Math.min(points.length - 1, Math.round((x - 18) / 36)))
    const v = bounded(((112 - y) * 127) / 98)
    const values: Face['patch'] = { [ricePoints[i]!]: v }
    // Pointer events can be further apart than two handles during a quick swipe.
    const last = Number(panel.dataset.index),
      from = Number(panel.dataset.value)
    if (!start && Number.isFinite(last) && last !== i) {
      for (let k = 1; k < Math.abs(i - last); k++) {
        const key = ricePoints[last + k * Math.sign(i - last)]!
        values[key] = bounded(from + ((v - from) * k) / Math.abs(i - last))
      }
    }
    panel.dataset.index = String(i)
    panel.dataset.value = String(v)
    change(values)
  }

  function keydown(event: KeyboardEvent, i: number) {
    const v = points[i]!,
      step = event.shiftKey ? 8 : 1
    const keys: Record<string, number> = {
      ArrowUp: v + step,
      ArrowDown: v - step,
      ArrowLeft: v - step,
      ArrowRight: v + step,
      PageUp: v + 16,
      PageDown: v - 16,
      Home: 0,
      End: 127,
    }
    if (!Object.hasOwn(keys, event.key)) return
    event.preventDefault()
    event.stopPropagation()
    change({ [ricePoints[i]!]: bounded(keys[event.key]!) })
  }

  return html`<svg viewBox="0 0 324 146" width="100%" role="group" aria-label=${p.engine ? 'Draw the shared delay wave' : 'Draw the grain pitch envelope'}
    @pointerdown=${draw} @pointermove=${draw}
    style="cursor:crosshair;touch-action:none;display:block;background:linear-gradient(#062b2b,#153b35);
      border-radius:7px;box-shadow:inset 0 3px 9px #0009,0 1px #fff9">
    <title>${target} curve</title>
    <defs>
      <linearGradient id="riceGlow" x2="0" y2="100%">
        <stop stop-color="#ffbd54" stop-opacity=".52"/>
        <stop offset="1" stop-color="#ffe990" stop-opacity=".04"/>
      </linearGradient>
    </defs>
    ${Array.from(
      { length: 17 },
      (_, i) => svg`<path d="M${18 + i * 18} 8v108"
      stroke="#c4eecc" opacity=${i % 2 ? 0.08 : 0.24}/>`,
    )}
    ${Array.from(
      { length: 5 },
      (_, i) => svg`<path d="M9 ${14 + i * 24.5}h306"
      stroke="#c4eecc" opacity=${i === 2 ? 0.46 : 0.18} stroke-dasharray=${i === 2 ? '5 4' : 'none'}/>`,
    )}
    <g opacity=${p.mess ? 1 : 0.38}>
      <path d="M${trace}L306 116H18Z" fill="url(#riceGlow)"/>
      <path d="M${trace}" stroke="#ff9c38" stroke-width="8" stroke-linejoin="round" opacity=".22" fill="none"/>
      <path d="M${trace}" stroke="#ffbd55" stroke-width="3" stroke-linejoin="round" fill="none"/>
    </g>
    ${points.map(
      (v, i) => svg`<g role="slider" tabindex="0" aria-label=${`${target} point ${i + 1}`}
      aria-orientation="vertical" aria-valuemin="0" aria-valuemax="127" aria-valuenow=${v}
      @keydown=${focusedKey((event: KeyboardEvent) => keydown(event, i))} style="outline-offset:-2px">
      <title>${target} point ${i + 1} · ${v}</title>
      <rect x=${pointX(i) - 17} y="4" width="34" height="138" fill="transparent"/>
      <ellipse rx="9" ry="5" transform="translate(${pointX(i)} ${pointY(v)}) rotate(-38)"
        fill=${p.mess ? butter : '#b1c8b6'} stroke="#342818" stroke-width="1.6"/>
      <text x=${pointX(i)} y="137" fill="#c5f2d7" text-anchor="middle"
        style="font:700 clamp(14px,22px - 1.2cqi,18px) monospace">${v}</text>
    </g>`,
    )}
  </svg>`
}

function rocker({ patch, change }: Face, key: 'mess' | 'offset', name: string) {
  const on = !!patch[key]
  return keyButton(
    html,
    {
      label: name,
      pressed: on,
      style: `${cap};flex:1;display:flex;align-items:center;justify-content:center;gap:4px;
      padding:5px 2px;font:bold 12px/1.15 system-ui;color:${ink};white-space:normal;
      background:linear-gradient(${on ? '#ffd291,#f88d49' : '#fff5d2,#d4bba0'})`,
    },
    html`<svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" style="flex:none">
      <circle cx="7" cy="7" r="6" fill=${on ? '#fff498' : '#614339'} stroke="#4a352c" stroke-width="1.5"/>
      ${on ? svg`<path d="M3.5 7l2.5 2.5 4.5-5" fill="none" stroke=${ink} stroke-width="2"/>` : null}
    </svg>
    ${name}`,
    () => change({ [key]: on ? 0 : 1 }),
  )
}

export const face: Draw = state => {
  const p = ricePlan(state.patch)
  const mess = !!state.patch.mess
  const hz = (value: number) => Number((value * p.cycles).toFixed(2))
  return html`<div ?data-rice-static=${!mess} ?data-rice-full=${!p.delay && !state.patch.offset}
    style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:12px;
    background:repeating-linear-gradient(132deg,#ffffff06 0 3px,transparent 3px 9px),
    linear-gradient(145deg,#4e9f94,#135860 77%);border-radius:16px;border:2px solid #86c5aa;
    box-shadow:inset 0 2px #fff6,inset 0 -4px #0d4446;user-select:none">
    ${cooker(state, p.delay ? 2000 : p.windowMs)}
    <div style="flex:1.9 1 228px;min-width:0;background:linear-gradient(165deg,#fff1be,#d69863);
      padding:9px 10px 13px;border-radius:13px;box-shadow:inset 0 2px #fff9,0 4px #593a2e,0 6px 6px #0005;
      color:${ink};font:bold 12px/1.3 system-ui">
      ${
        p.frozen
          ? keyButton(
              html,
              {
                label: 'Capture from first sound on reload',
                pressed: p.firstSound,
                hint: p.firstSound
                  ? 'On reload, capture 18 ms from the first sound. Click to start at the song opening.'
                  : 'On reload, capture 18 ms from the song opening. Click to wait for the first sound.',
                style: `${cap};background:#fff4d6;color:${ink};font:inherit;padding:6px;margin-bottom:8px`,
              },
              p.firstSound ? 'First sound' : 'Song start',
              () => state.change({ freeze: p.firstSound ? 1 : 2 }),
            )
          : null
      }
      ${
        mess
          ? html`<div style="display:flex;flex-wrap:wrap;gap:3px;justify-content:space-between;margin:0 0 6px">
        <span>${p.delay ? 'Delay wave' : 'Pitch curve'}</span>
        <span>${p.delay ? `${hz(p.low)}–${hz(p.high)} Hz` : `${Number(p.cycles.toFixed(2))}× / grain`}</span>
      </div>
      ${graph(state)}`
          : null
      }
      <div style="display:flex;flex-wrap:wrap;gap:3px;justify-content:space-between;margin:6px 0 8px">
        <span>Speed ${Number(p.grainsPerSecond.toFixed(3))} grains/s</span>
        <span>${p.delay ? `Grain ${p.sizeMs} ms · Fade ${p.fadeMs} ms` : `Scan ${Number(p.scan.toFixed(3))}×`}</span>
      </div>
      <div style="display:flex;gap:8px">
        ${p.delay ? rocker(state, 'mess', 'Mess') : rocker(state, 'mess', 'Pitch envelope')}
        ${mess ? (p.delay ? rocker(state, 'offset', 'Offset') : rocker(state, 'offset', 'Scale depth')) : null}
      </div>
    </div>
  </div>`
}
