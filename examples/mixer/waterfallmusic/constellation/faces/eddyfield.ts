import { choiceMenu, keyButton } from '@waterfallmusic/sdk/choice'
import { html, svg } from 'lit'
import { rangeInput } from '@waterfallsim/sdk/controls'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  currentAt,
  divisions,
  fullRange,
  levelAt,
  modes,
  outlets,
  positionAt,
  retime,
  velocity,
  type Current,
} from '@waterfallmusic/sdk/constellation/eddyfield'

const inks = ['#ad311d', '#116451', '#895110', '#2b527b']
const strands = ['#ffbb4a', '#ff694c', '#9cdf83', '#ffe795', '#60cdbf', '#ffb63d']
const fixed = (v: number) => v.toFixed(1)

// Each strand follows a streamline through a fixed point. Trace both
// directions so changing velocity never changes the number of particles.
function noodle(field: Current, index: number, position: number) {
  const angle = index * 2.39996
  const radius = Math.sqrt((index + 0.5) / 30) * 80
  const x = radius * Math.cos(angle)
  const y = radius * Math.sin(angle)
  const points = [[x, y]]
  const vector = (u: number, v: number) => {
    const flow = velocity(field, u / 36, v / 36)
    const step = 3.7 / Math.hypot(flow.u, flow.v, 0.22)
    return { dx: step * flow.u, dy: step * flow.v }
  }
  for (const sign of [-1, 1]) {
    let a = x
    let b = y
    for (let i = 0; i < 16; i++) {
      const v = vector(a, b)
      const mid = vector(a + (sign * v.dx) / 2, b + (sign * v.dy) / 2)
      a += sign * mid.dx
      b += sign * mid.dy
      if (sign > 0) points.push([a, b])
      else points.unshift([a, b])
    }
  }
  const path = 'M' + points.map(([a, b]) => fixed(a!) + ',' + fixed(b!)).join(' ')
  const color = strands[index % strands.length]!
  const t = ((position / 6 + index * 0.38197) % 1) * 32
  const dot = points[Math.floor(t)]!
  const next = points[Math.floor(t) + 1]!
  const interpolate = (i: number) => fixed(dot[i]! + (next[i]! - dot[i]!) * (t % 1))
  return svg`<g>
    <path d=${path} stroke="#071b1e" stroke-width="5.2"/>
    <path d=${path} stroke=${color} stroke-width="3.4"/>
    <path d=${path} stroke="#fff9d1" stroke-opacity=".55" stroke-width=".9" transform="translate(0 -.7)"/>
    <circle cx=${interpolate(0)} cy=${interpolate(1)} r="2.6" fill="#fff9df" stroke=${color}
      stroke-width="1.7" opacity=${Math.min(1, t / 3, (32 - t) / 3)}/>
  </g>`
}

function tomato(x: number, y: number, rotate: number) {
  return svg`<g transform=${`translate(${x} ${y}) rotate(${rotate})`}>
    <ellipse cy="2" rx="12" ry="11" fill="#240f1155"/>
    <circle r="10" fill="#f34226" stroke="#a22312" stroke-width="2"/>
    <circle r="7" fill="#c82919" stroke="#ff9263" stroke-width="1.3"/>
    <path d="M-7 0H7M0 -7V7" stroke="#ff8663" stroke-width="1.5"/>
    <path d="M-4 -4l1 1M4 -4l-1 1M4 4l-1 -1M-4 4l1 -1" stroke="#ffda84" stroke-width="2"/>
    <path d="M-18 -4Q-22 -18 -5 -19Q-3 -8 -10 -5M-10 -6Q-12 -25 4 -25Q5 -10 -10 -6"
      fill="#66a943" stroke="#234f27" stroke-width="1.5"/>
    <path d="M-9 -7L1 -21M-12 -6L-17 -15" stroke="#d8e385" stroke-width="1.2"/>
  </g>`
}

function dish(field: Current, position: number) {
  return html`<svg viewBox="0 0 300 224" style="width:100%;display:block" aria-hidden="true">
    <defs>
      <linearGradient id="eddy-steel">
        <stop stop-color="#6e5446"/><stop offset=".24" stop-color="#fffdea"/>
        <stop offset=".64" stop-color="#b5b4a5"/><stop offset="1" stop-color="#706457"/>
      </linearGradient>
      <linearGradient id="eddy-glaze" x2=".5" y2="1">
        <stop stop-color="#fffef1"/><stop offset=".55" stop-color="#ffedc0"/>
        <stop offset="1" stop-color="#dcb679"/>
      </linearGradient>
      <radialGradient id="eddy-sauce">
        <stop stop-color="#206159"/><stop offset="1" stop-color="#0a2930"/>
      </radialGradient>
      <clipPath id="eddy-rim"><circle r="83"/></clipPath>
    </defs>
    <g fill="url(#eddy-steel)" stroke="#583329" stroke-width="1.5" stroke-linejoin="round">
      <path d="M14 27L15 72Q15 80 23 85L17 183Q16 195 25 195Q35 195 33 183L27 85
       Q35 80 35 72L36 27H33L31 65H29L29 27H26L26 65H24L23 27H20L20 65H18L17 27Z"/>
      <path d="M273 86C250 77 261 26 275 26C290 26 300 77 277 86L283 183
       Q284 195 275 195Q265 195 267 183Z"/>
      <path d="M268 66Q265 39 276 33M20 183L23 123M270 183L273 123"
        fill="none" stroke="#fffdee" stroke-width="2.1"/>
    </g>
    <g transform="translate(150 107)" stroke-linecap="round">
      <circle cy="6" r="104" fill="#51190d66"/>
      <circle r="103" fill="url(#eddy-glaze)" stroke="#884a2d" stroke-width="2"/>
      <circle r="98" fill="none" stroke="#a83925" stroke-width="2"/>
      <circle r="92.5" fill="none" stroke="#1e675a" stroke-width="4.5" stroke-dasharray="1 8.7"/>
      <circle r="87" fill="#8a5a37" stroke="#cf8430" stroke-width="1.7"/>
      <circle r="83" fill="url(#eddy-sauce)"/>
      <g clip-path="url(#eddy-rim)" fill="none" stroke-linejoin="round">
        ${Array.from({ length: 30 }, (_, i) => noodle(field, i, position))}
      </g>
      ${tomato(-61, -40, -32)}${tomato(58, 48, 112)}${tomato(37, -48, 21)}
      <path d="M-76 -55Q-61 -78 -31 -87" fill="none" stroke="#fff" stroke-width="2.2" opacity=".75"/>
    </g>
  </svg>`
}

const key =
  'padding:4px 6px;font:bold 13px system-ui;min-height:36px;border:1px solid #54291a;' +
  'box-shadow:inset 0 2px 0 #ffffff40,0 2px 0 #49231b;border-radius:7px;background:#fff0c9;color:#56291b;'
const litKey = (on: number) => key + (on ? 'background:#155b4b;color:#fffbd7;' : '')

function plate(state: Face, field: Current, position: number) {
  const { patch: p, change, tick } = state
  const toggle = (name: string) => change(retime(p, tick, { [name]: p[name] ? 0 : 1 }))
  return html`<div style="flex:1 1 207px;min-width:0;display:grid;grid-template-columns:minmax(0,1fr);
    align-content:center;justify-items:center;gap:6px">
    ${keyButton(
      html,
      {
        label: 'Hold',
        pressed: !!p.hold,
        hint: 'Hold all five currents',
        style:
          'display:block;position:relative;width:100%;max-width:340px;padding:0;background:transparent;border:0;box-shadow:none',
      },
      html`${dish(field, position)}
      <span style=${
        litKey(p.hold!) +
        'position:absolute;bottom:1%;left:50%;transform:translateX(-50%);' +
        'display:flex;gap:7px;align-items:center;padding-inline:14px;border-radius:22px'
      }>
        <span style="display:block;width:8px;height:11px;border-inline:3px solid currentColor"></span>Hold
      </span>`,
      () => toggle('hold'),
    )}
    <div style="width:100%;max-width:320px;padding:6px 5px 8px;display:grid;align-items:center;
      grid-template-columns:1.1fr 1fr 1fr;gap:5px;border-radius:9px;background:#662719;box-shadow:0 2px 3px #591d18a8">
      ${keyButton(html, { label: 'Restart', style: key }, 'Restart', () => change(retime(p, tick, {}, true)))}
      ${keyButton(
        html,
        {
          label: 'Sync',
          disabled: !!p.hold,
          pressed: !!p.sync,
          hint: 'Sample at each division',
          style: litKey(p.sync!),
        },
        'Sync',
        () => toggle('sync'),
      )}
      ${choiceMenu(
        html,
        {
          label: 'Division',
          style: key + 'color-scheme:light;padding:2px',
          choices: divisions,
          disabled: !!p.hold,
        },
        p.division!,
        division => change(retime(p, tick, { division })),
      )}
    </div>
  </div>`
}

function limit({ patch: p, change }: Face, index: number, high: boolean) {
  const name = high ? 'High' : 'Low'
  const field = (high ? 'high' : 'low') + index
  const value = p[field]!
  const label = 'Output ' + (index + 1) + ' ' + name.toLowerCase()
  return html`<label style="display:grid;min-width:0;text-align:center;padding-top:2px;font:bold 11px system-ui;color:#603720">
    <span>${name} <span style="font:600 12px monospace">${value.toFixed(2)}</span></span>
    <span style="display:flex;justify-content:center;min-width:0;height:28px">
      ${rangeInput({
        label,
        value,
        min: high ? p['low' + index]! : 0,
        max: high ? 1 : p['high' + index]!,
        step: 0.01,
        unit: '',
        tip: label,
        change: v => change({ [field]: v }),
      })}
    </span>
  </label>`
}

function output(state: Face, field: Current, i: number) {
  const { patch: p, targets, change } = state
  const name = 'Output ' + (i + 1)
  const mode = 'mode' + i
  const value = levelAt(p, field, i)
  const lo = p['low' + i]!
  const hi = p['high' + i]!
  const ink = inks[i]!
  const target = targets[i]?.name
  return html`<div role="group" aria-label=${name} style=${`border-top:1px dashed #ae9376;padding-top:4px;
    accent-color:${ink};color:${ink};font:bold 14px monospace;min-width:0`}>
    <div style="display:grid;grid-template-columns:22px 46px minmax(0,1fr);align-items:center;gap:5px">
      <span style=${`background:${ink};color:#fffbe1;border-radius:50%;text-align:center;line-height:22px`}>${i + 1}</span>
      ${choiceMenu(
        html,
        {
          label: name + ' current',
          style: `background:#fffcf0;border:1px solid ${ink};padding:0 4px;
        text-align:center;color:${ink};font:bold 16px Georgia,serif`,
          choices: modes,
        },
        p[mode]!,
        n => change({ [mode]: n }),
      )}
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 37px;align-items:center;gap:2px 5px">
        ${
          target && target !== 'Unassigned'
            ? html`<span style="grid-column:1 / -1;margin-left:6px;
          overflow-wrap:anywhere;font:600 12px/1.25 system-ui">${target}</span>`
            : null
        }
        <div style="position:relative;margin-inline:6px;height:9px;
          background:#decdb2;box-shadow:inset 0 1px 2px #62442d88;border-radius:5px">
          <span style=${`position:absolute;left:${100 * lo}%;width:${100 * (hi - lo)}%;
            background:${ink};border-radius:5px;inset-block:1px`}></span>
          <span style=${`position:absolute;left:${value * 100}%;top:50%;transform:translate(-50%,-50%);
            height:17px;width:10px;background:#fff7d3;border:2px solid ${ink};border-radius:4px;box-shadow:0 1px 2px #0006`}></span>
        </div>
        <span style="text-align:right;font-size:13px">${value.toFixed(2)}</span>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px">
      ${limit(state, i, false)}${limit(state, i, true)}
    </div>
  </div>`
}

export const face: Draw = state => {
  const p = state.patch
  const position = positionAt(p, state.tick)
  const field = currentAt(p, position)
  return html`<div style="display:flex;flex-wrap:wrap;gap:10px;padding:9px;border-radius:7px;
    background:repeating-linear-gradient(45deg,#fff2 0 1px,transparent 1px 3px),
      linear-gradient(90deg,#b52627a0 50%,transparent 50%) 0 0/28px 28px,
      linear-gradient(#b52627a0 50%,transparent 50%) 0 0/28px 28px,#ffecd0;
    box-shadow:inset 0 0 8px #47180f77">
    ${plate(state, field, position)}
    <section aria-label="Output ranges" style="flex:1.12 1 250px;min-width:0;color-scheme:light;
      background:linear-gradient(105deg,#fff9e4,#fff1cc);border:1px solid #9e5d36;color:#7e2415;
      padding:7px 8px 3px;border-radius:4px;box-shadow:0 3px 5px #43150988,inset 0 0 0 3px #fff8de;
      outline:1px solid #d1a670;outline-offset:-4px;--accent:#14649f">
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:5px;padding-bottom:6px">
        <strong style="font:bold italic 21px Georgia,serif">Outputs</strong>
        ${keyButton(
          html,
          {
            label: 'Reset all ranges',
            style: key + 'background:#a02b18;color:#fff6de;font-size:12px;padding-inline:10px',
          },
          'Reset all ranges',
          () => state.change(fullRange()),
        )}
      </div>
      ${outlets.map(i => output(state, field, i))}
    </section>
  </div>`
}
