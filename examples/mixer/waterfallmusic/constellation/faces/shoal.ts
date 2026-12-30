import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { Directive, directive, type ChildPart } from 'lit/directive.js'
import type { Patch } from '@waterfallmusic/sdk/constellation/types'
import {
  carry,
  centers,
  destinations,
  divisions,
  influence,
  levels,
  motion,
  period,
  resizeWindow,
  retime,
  shapes,
  shifted,
  stereo,
} from '@waterfallmusic/sdk/constellation/shoal'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const aqua = '#75ffdc'
const gold = '#ffaf66'
const ivory = '#fff3c8'
const grid = 'display:grid;gap:6px;min-width:0;align-items:center;'
const board = 'font:600 clamp(11px,2.7cqi,13px)/1.2 system-ui,sans-serif;'
const button = board + 'min-width:0;padding:4px 2px;box-shadow:inset 0 1px #fff3,0 2px 2px #0006;'
const rocker =
  button +
  'display:flex;align-items:center;justify-content:center;gap:4px;' +
  'border:1px solid #272f32;color:#112934;font-weight:750;box-shadow:inset 0 2px #fff8,inset 0 -3px #0003,0 2px 1px #0009;'
const scale = (hz: number, unit = false) =>
  hz < 1000 ? Math.round(hz) + (unit ? ' Hz' : '') : Number((hz / 1000).toFixed(1)) + (unit ? ' kHz' : 'k')
const mainY = (value: number) => 158 - 111 * value
const spacing = 13
const xAt = (i: number) => 22.5 + spacing * i

function curve(values: number[]) {
  // Monotone Hermite interpolation keeps the ribbons within the measured bounds.
  const y = values.map(mainY)
  const slopes = y.map((n, i) => {
    const a = n - (y[i - 1] ?? n)
    const b = (y[i + 1] ?? n) - n
    return a * b > 0 ? (2 * a * b) / (a + b) : 0
  })
  return y
    .map((height, i) => {
      const x = xAt(i)
      if (!i) return 'M' + x + ' ' + height
      const left = y[i - 1]! + slopes[i - 1]! / 3
      const right = height - slopes[i]! / 3
      return 'C' + [x - (2 * spacing) / 3, left, x - spacing / 3, right, x, height].join(' ')
    })
    .join(' ')
}

// Each panner favors alternate bands. Interpolate its quieter side from adjacent bins.
function ribbons(p: Patch, bands: number[], direction: number) {
  const samples = bands.map((v, i) => {
    const route = stereo(p, i)
    const weight = Math.max(0, direction * route.pan) * route.width
    const neighbors = ((bands[i - 1] ?? v) + (bands[i + 1] ?? v)) / 2
    return v + weight * (neighbors - v)
  })
  const path = curve(samples)
  const color = direction > 0 ? aqua : gold
  const fade = direction > 0 ? 'url(#shoal-left)' : 'url(#shoal-right)'
  return svg`<path d=${path + ' V158 H22.5 Z'} fill=${fade}/>
    <g stroke=${color} fill="none" stroke-linecap="round">
      <path d=${path} opacity=".09" stroke-width="13"/>
      <path d=${path} opacity=".25" stroke-width="6"/>
      <path d=${path} stroke-width=${direction > 0 ? 3.5 : 2.7} stroke-dasharray=${direction > 0 ? 'none' : '8 7'}/>
    </g>`
}

function columns(p: Patch, bands: number[]) {
  return bands.map((v, i) => {
    const { pan, width } = stereo(p, i)
    const color = !width ? ivory : pan > 0 ? gold : aqua
    const y = mainY(v)
    return svg`<g transform=${'translate(' + xAt(i) + ' 0)'} fill=${color}>
      <rect x="-5" y="47" width="10" height="111" opacity=".055" rx="2"/>
      <path d=${'M-5 158V' + y + 'h10V158Z'} opacity=".67"/>
      <path d=${'M-4 158V' + y + 'h8V158Z'} fill="url(#shoal-bars)"/>
      <rect x="-5" y=${y - 1.5} width="10" height="3" rx="1"/>
    </g>`
  })
}

function vessel(position: number, held: boolean) {
  const x = 39 + position * 370
  return svg`<g transform=${'translate(' + x + ' 36)'}>
    <path d="M0 0 L-56 122 H56 Z" fill="url(#shoal-ping)"/>
    ${[23, 46, 69, 92, 115].map(
      r => svg`
      <path d=${'M' + -r * 0.41 + ' ' + r * 0.91 + ' Q 0 ' + r * 1.09 + ' ' + r * 0.41 + ' ' + r * 0.91}
        fill="none" stroke=${gold} opacity=".38"/>`,
    )}
    <path d="M-24 -8H22L13 0H-18Z" fill=${ivory}/>
    <path d="M-19 -4H17L13 0H-16Z" fill="#f57845"/>
    <path d="M-10 -8V-18H5L10 -8Z" fill="#e6d6a7"/>
    <path d="M-8 -15h4v4h-4z M-1 -15h5l2 4h-7Z" fill="#163844"/>
    <path d="M-12 -19H6M-4 -18V-30M-10 -25H2M-4 -25L-18 -8" stroke=${ivory} stroke-width="1.5" fill="none"/>
    <path d="M-4 -30H7L-4 -26Z" fill=${held ? '#ed745a' : aqua}/>
    <path d="M12 -9V-15H16V-9 M-28 2H25" stroke=${ivory} stroke-width="1.6" fill="none"/>
    <circle cx="14" cy="-17" r="2.2" fill=${gold}/>
    <circle cx="14" cy="-17" r="5" fill=${gold} opacity=".2"/>
  </g>`
}

function scope({ patch: p, change, tick }: Face, seconds: number) {
  const bands = levels(p, tick, seconds)
  const { position } = motion(p, tick, seconds)
  const scan = (n: number) => change({ offset: Math.max(0, Math.min(100, Math.round(n))) })
  const drag = (e: PointerEvent) => {
    const glass = e.currentTarget as SVGSVGElement
    if (e.type === 'pointerdown') {
      if (e.button !== 0 || !e.isPrimary) return
      glass.setPointerCapture(e.pointerId)
      glass.focus()
    }
    if (!glass.hasPointerCapture(e.pointerId)) return
    const rect = glass.getBoundingClientRect()
    if (rect.width) scan(((((e.clientX - rect.left) / rect.width) * 448 - 16) * 100) / 416)
  }
  const move = (e: KeyboardEvent) => {
    const value = p.offset!
    const keys: Record<string, number> = {
      ArrowLeft: value - 1,
      ArrowDown: value - 1,
      ArrowRight: value + 1,
      ArrowUp: value + 1,
      PageUp: value + 10,
      PageDown: value - 10,
      Home: 0,
      End: 100,
    }
    if (!Object.hasOwn(keys, e.key)) return
    e.preventDefault()
    e.stopPropagation()
    scan(keys[e.key]!)
  }
  return html`<div style="background:#091f2b;padding:6px 6px 0;border:1px solid #243e42;border-radius:12px;box-shadow:0 1px #fffdcf88,inset 0 2px 3px #0008">
    <div style=${board + 'display:flex;justify-content:space-between;align-items:center;padding:2px 4px 3px;gap:4px'}>
      <span style="letter-spacing:.6px;color:#e7e4bc">${centers.length} BANDS</span>
      <span style="font-family:monospace;color:#d9e7cc">OFFSET ${p.offset}%</span>
      <span style="display:flex;align-items:center;gap:4px;font:bold 12px monospace">
        ${[aqua, gold].map(
          (color, i) => html`<span style="display:flex;align-items:center;gap:3px;color:${color}">
          <span style="width:14px;border-top:2px ${i && !p.display ? 'dashed' : 'solid'}"></span>${i ? 'R' : 'L'}
        </span>`,
        )}
      </span>
    </div>
    <svg viewBox="0 0 448 192" width="100%" role="slider" tabindex="0" aria-label="Offset"
      aria-valuemin="0" aria-valuemax="100" aria-valuenow=${p.offset} aria-valuetext=${p.offset + '% of a cycle'}
      style="display:block;touch-action:none;cursor:ew-resize;border-radius:8px;user-select:none"
      @pointerdown=${drag} @pointermove=${drag} @keydown=${focusedKey(move)}>
      <title>Wave offset · ${p.offset}%</title>
      <defs>
        <radialGradient id="shoal-tube"><stop stop-color="#12474c"/><stop offset=".8" stop-color="#0b303b"/><stop offset="1" stop-color="#091f2b"/></radialGradient>
        <linearGradient id="shoal-left" x2="0" y2="1"><stop stop-color=${aqua} stop-opacity=".36"/><stop offset="1" stop-color=${aqua} stop-opacity=".04"/></linearGradient>
        <linearGradient id="shoal-right" x2="0" y2="1"><stop stop-color=${gold} stop-opacity=".42"/><stop offset="1" stop-color=${gold} stop-opacity=".05"/></linearGradient>
        <linearGradient id="shoal-ping" x2="0" y2="1"><stop stop-color=${ivory} stop-opacity=".35"/><stop offset="1" stop-color=${gold} stop-opacity=".03"/></linearGradient>
        <pattern id="shoal-bars" width="8" height="6" patternUnits="userSpaceOnUse"><path d="M0 1h8" stroke="#0c303b" stroke-width="2"/></pattern>
      </defs>
      <rect width="448" height="192" fill="url(#shoal-tube)"/>
      ${[27, 49, 71, 93, 115, 137, 159].map(y => svg`<path d=${'M16 ' + y + 'h416'} stroke="#539294" opacity=".3" stroke-dasharray="3 3"/>`)}
      ${centers.map(
        (_, i) => svg`
        <path d=${'M' + xAt(i) + ' 31V162'} stroke="#63aea9" opacity=${i % 4 ? 0.13 : 0.4}/>
        <rect x=${xAt(i) - 6.5} y="30" width="13" height="128" fill="#020d14" opacity=${0.7 * (1 - influence(p, i))}/>`,
      )}
      ${vessel(position, !!p.freeze)}
      ${p.display ? columns(p, bands) : svg`${ribbons(p, bands, 1)}${ribbons(p, bands, -1)}`}
      <path d="M16 159H432" stroke="#a1cbbe" stroke-width="1.5"/>
      ${[xAt(Math.min(p.low!, p.high!)) - 6.5, xAt(Math.max(p.low!, p.high!)) + 6.5].map(
        (x, i) => svg`
        <g transform=${'translate(' + x + ' 0)'}>
          <path d="M0 45V158" stroke=${ivory} stroke-width="1.5" stroke-dasharray="4 4" opacity=".72"/>
          <path d=${'M0 42v9l' + (i ? -9 : 9) + ' -9Z'} fill=${ivory}/>
        </g>`,
      )}
      <g fill="#c4e6dc" style="font:500 clamp(12px,30px - 3cqi,22px) monospace" text-anchor="middle">
        <text x="6" y="184" text-anchor="start">${scale(centers[0]!, true)}</text>
        ${[7, 14, 21, 27, 31].map(i => svg`<text x=${xAt(i)} y="184">${scale(centers[i]!)}</text>`)}
      </g>
      <path transform=${'translate(' + (16 + 4.16 * p.offset!) + ' 159)'} d="M-7 -8H7L0 4Z" fill="white" stroke="#174850"/>
    </svg>
  </div>`
}

function key(label: string, active: boolean, action: () => void, title: string) {
  return html`<button type="button" style=${button + (active ? 'background:#ffb065;color:#17232b' : 'background:#17313a;color:#d9ebe3')}
    aria-pressed=${active} title=${title} @click=${action}>${label}</button>`
}

function selector(label: string, values: string[], index: number, change: (value: number) => void) {
  return html`<select aria-label=${label} title=${label}
    style=${board + 'width:100%;padding:3px 5px;background:#0d252f;color:#ccfff2;border-color:#547377;'}
    @change=${(e: Event) => change((e.currentTarget as HTMLSelectElement).selectedIndex)}>
    ${values.map((name, i) => html`<option .selected=${i === index}>${name}</option>`)}
  </select>`
}

function slider(
  label: string,
  value: number,
  min: number,
  max: number,
  step: number,
  read: string,
  change: (next: number) => void,
) {
  return html`<label style=${grid + 'gap:1px'}>
    <span style="display:flex;align-items:center;justify-content:space-between;gap:2px;color:#f3eacb;flex-wrap:wrap">
      ${label}<output style="font:bold 12px monospace;color:#87ffe4">${read}</output>
    </span>
    <input type="range" style="width:100%;height:25px;margin:0" aria-label=${label} min=${min} max=${max} step=${step}
      .value=${String(value)} aria-valuetext=${read} @input=${(e: Event) => change((e.currentTarget as HTMLInputElement).valueAsNumber)}>
  </label>`
}

function timing({ patch: p, tick, change }: Face, seconds: number, lane: number) {
  const name = lane ? 'LFO ' + lane : 'Wave'
  const mode = p['mode' + lane]!
  const hz = p['hz' + lane]!
  const triplet = p['triplet' + lane]!
  const dotted = p['dotted' + lane]!
  const edit = (values: Patch) => change(retime(p, values, tick, seconds))
  const toggle = (key: string) => edit({ [key + lane]: 1 - p[key + lane]! })
  return html`<div style=${grid + 'grid-template-columns:minmax(0,1fr) minmax(0,1.35fr)'}>
    ${selector(name + ' rate scale', ['Bars', 'Hz', '± Hz'], mode, value =>
      edit({ ['mode' + lane]: value, ['hz' + lane]: value === 1 ? Math.abs(hz) : hz }),
    )}
    ${
      mode
        ? slider(name, hz, mode === 1 ? 0 : -4, 4, 0.01, hz.toFixed(2) + ' Hz', value =>
            edit({ ['hz' + lane]: value }),
          )
        : selector(
            name + ' length',
            divisions.map(s => s + (Number(s) > 1 ? ' bars' : ' bar')),
            p['rate' + lane]!,
            value => edit({ ['rate' + lane]: value }),
          )
    }
    ${
      mode
        ? null
        : html`<div style=${grid + 'grid-column:1/-1;grid-template-columns:1fr 1fr 1.1fr'}>
      ${key('Triplet', !!triplet, () => toggle('triplet'), 'Shorten the period to two thirds')}
      ${key('Dotted', !!dotted, () => toggle('dotted'), 'Lengthen the period by half. Both modifiers give ×1.618.')}
      <output style="text-align:center;font:bold 12px monospace;color:#ffbc80">
        ${triplet && dotted ? html`<span style="display:block">×1.618</span>` : null}
        ${Number(period(p, lane).toFixed(2))} steps
      </output>
    </div>`
    }
  </div>`
}

function frequencyWindow({ patch: p, change }: Face) {
  const low = Math.min(p.low!, p.high!)
  const high = Math.max(p.low!, p.high!)
  const span = high - low
  return html`<div style=${grid + 'grid-template-columns:1fr 1fr'}>
    ${slider('Low', low, 0, p.link ? 31 - span : high, 1, scale(centers[low]!, true), n =>
      change(resizeWindow(p, 'low', n)),
    )}
    ${slider('High', high, p.link ? span : low, 31, 1, scale(centers[high]!, true), n =>
      change(resizeWindow(p, 'high', n)),
    )}
    ${key('Link range', !!p.link, () => change({ link: 1 - p.link! }), 'Move both limits together')}
    ${key('Link gains', !!p.equal, () => change({ equal: 1 - p.equal!, ceiling: p.floor! }), 'Match the two outer levels')}
    ${slider('Below', p.floor!, 0, 100, 1, p.floor + '%', n =>
      change(p.equal ? { floor: n, ceiling: n } : { floor: n }),
    )}
    ${slider('Above', p.ceiling!, 0, 100, 1, p.ceiling + '%', n =>
      change(p.equal ? { floor: n, ceiling: n } : { ceiling: n }),
    )}
  </div>`
}

function modulation(state: Face, seconds: number, lane: number) {
  const { patch: p, change, tick } = state
  const mask = p['route' + lane]!
  const depth = p['depth' + lane]!
  const reverse = 'reverse' + lane
  return html`<div style=${grid}>
    <div style=${grid + 'grid-template-columns:repeat(3,minmax(0,1fr))'}>
      ${destinations.map((name, i) =>
        key(
          name,
          !!(mask & (1 << i)),
          () => change({ ['route' + lane]: mask ^ (1 << i) }),
          'Route LFO ' + lane + ' to ' + name,
        ),
      )}
    </div>
    <div style=${grid + 'grid-template-columns:minmax(0,1fr) minmax(0,1.35fr)'}>
      ${selector('LFO ' + lane + ' shape', shapes, p['shape' + lane]!, n => change({ ['shape' + lane]: n }))}
      ${slider('Depth', depth, 0, 100, 1, depth + '%', n => change({ ['depth' + lane]: n }))}
    </div>
    ${timing(state, seconds, lane)}
    ${key(
      'Reverse LFO ' + lane,
      !!p[reverse],
      () => change(retime(p, { [reverse]: 1 - p[reverse]! }, tick, seconds)),
      'Reverse this oscillator independently',
    )}
  </div>`
}

function controls(state: Face, seconds: number, shown: Patch) {
  const { patch: p, change, tick } = state
  const page = p.page!
  const { signals } = motion(shown, tick, seconds)
  return html`<div style=${grid + 'grid-template-columns:repeat(3,minmax(0,1fr));margin:9px 0 10px'}>
    ${[
      ['Freeze', 'freeze', 'M5 3v12M12 3v12'],
      ['Reverse', 'reverse0', 'M16 9H3L9 3M3 9L9 15'],
      ['Bands', 'display', 'M3 8v7M9 3v12M15 6v9'],
    ].map(
      ([label, id, icon]) => html`<button type="button" style=${
        rocker +
        (p[id!]
          ? 'background:linear-gradient(#ed964d,#ffc387);box-shadow:inset 0 3px 4px #71381080,0 1px #fff4'
          : 'background:linear-gradient(#fff8d6,#cdc6a7)')
      }
      aria-pressed=${!!p[id!]}
      title=${id === 'display' ? 'Individual bands' : label + ' motion'}
      @click=${() => change(retime(p, { [id!]: 1 - p[id!]! }, tick, seconds))}>
      <svg viewBox="0 0 18 18" width="14" height="14" aria-hidden="true">
        <path d=${icon} stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      </svg>${label}
    </button>`,
    )}
  </div>
  <section style=${grid + board + 'background:#15282f;border-radius:6px;padding:7px;gap:8px;box-shadow:inset 0 1px 3px #000a,0 1px #c8fafa44'}>
    <div style=${grid + 'gap:3px;grid-template-columns:1.15fr 1.15fr 1fr 1fr 1fr'}>
      ${['Wave', 'Range', 'LFO 1', 'LFO 2', 'LFO 3'].map(
        (name, i) => html`
        <button type="button" aria-pressed=${i === page}
          style=${
            button +
            'position:relative;white-space:nowrap;padding:4px 0;font-size:clamp(10px,2.6cqi,13px);' +
            (i === page ? 'background:#79dec9;color:#06292c' : 'color:#c5e7df;background:#263e43')
          }
          @click=${() => change({ page: i })}>${name}
          ${
            i > 1
              ? html`<span aria-hidden="true"
            style=${
              'position:absolute;left:23%;right:23%;bottom:2px;height:2px;border-radius:1px;background:' +
              (i === page ? '#17463b' : gold) +
              ';opacity:' +
              (p['route' + (i - 1)] && p['depth' + (i - 1)] ? 0.6 + 0.4 * signals[i - 2]! : 0)
            }>
          </span>`
              : null
          }
        </button>`,
      )}
    </div>
    ${!page ? timing(state, seconds, 0) : page === 1 ? frequencyWindow(state) : modulation(state, seconds, page - 1)}
  </section>`
}

export function panel(state: Face, seconds: number, shown = state.patch) {
  return html`<div style="padding:7px;background:linear-gradient(145deg,#789a93,#345a60 28%,#2c5255 72%,#173940);border-radius:13px;box-shadow:inset 0 2px #d1ebd7a8,inset 0 -3px #0c2a30">
    ${scope({ ...state, patch: shown }, seconds)}${controls(state, seconds, shown)}
  </div>`
}

// Face carries straight ticks. Read the host's public tempo for a free-Hz preview without storing it.
const sonar = directive(
  class extends Directive {
    private readonly follow = carry()
    override render(state: Face) {
      return panel(state, 0.125)
    }
    override update(part: ChildPart, [state]: [Face]) {
      const host = part.options?.host as { settings?: { audioTempo?: number } } | undefined
      const seconds = 15 / (host?.settings?.audioTempo ?? 120)
      return panel(state, seconds, shifted(state.patch, this.follow(state.patch, state.tick, seconds)))
    }
  },
)

export const face: Draw = state => html`${sonar(state)}`
