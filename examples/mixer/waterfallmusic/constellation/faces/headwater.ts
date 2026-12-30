import { illustratedMenu } from '@waterfallmusic/sdk/illustrated'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, nothing, svg } from 'lit'
import {
  bar,
  capture,
  oscillator,
  period,
  points,
  position,
  readTape,
  sampled,
  scale,
  tapePosition,
  transport,
  waveform,
  waves,
} from '@waterfallmusic/sdk/constellation/headwater'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

// Use a fixed phase window of the modulation function for each trace.
const waveOptions = waves.map((label, i) => {
  const points = Array.from(
    { length: 161 },
    (_, n) => (n * 0.6).toFixed(1) + ',' + (18 - waveform(i, (n / 160) * (i >= 4 ? 8 : 2)) * 14).toFixed(2),
  ).join(' ')
  const diagram = svg`<svg aria-hidden="true" viewBox="-2 0 100 36"><polyline points=${points}
    fill="none" stroke="currentColor" stroke-width="1.2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`
  return { id: String(i), label, diagram, thumbnail: diagram }
})

const aqua = '#93f6fa'
const amber = '#ffbc6d'
const red = '#ff6243'
const mono = 'font:600 11px/1.3 ui-monospace,monospace;font-variant-numeric:tabular-nums'
const well =
  'border:2px solid #373638;border-radius:4px;box-shadow:inset 0 2px 6px #000a,0 1px #fff9,0 -1px #60584c'
const wood =
  'repeating-linear-gradient(93deg,#39160943 0 1px,transparent 1px 4px),linear-gradient(100deg,#542912,#bd7943 6%,#67381c 44%,#ad6e42 97%,#452414)'
const silver =
  'repeating-linear-gradient(#fff2 0 1px,#00000008 1px 2px),linear-gradient(115deg,#afaba0,#f0eadb 25%,#c2beb3 68%,#e2d9c8)'
const glass =
  'linear-gradient(115deg,#a8f7ff0f 13%,transparent 13.3% 21%,#c0f7ff0a 21.3% 39%,transparent 39.3%),radial-gradient(ellipse at bottom,#0d4155,#051620 90%)'
const increments = (n: number) => Array.from({ length: n }, (_, i) => i)

function tuner({ patch: p, tick, change }: Face) {
  const beats = Number((period(p) / 4).toPrecision(4))
  const value = beats + (beats === 1 ? ' beat' : ' beats')
  const tune = (n: number) => {
    const next = Math.min(scale, Math.max(0, Math.round(n)))
    if (next !== p.tune) change(transport(p, tick, { tune: next }))
  }
  const drag = (e: PointerEvent) => {
    const el = e.currentTarget as HTMLElement
    if (!e.isPrimary) return
    if (e.type === 'pointerdown' && e.button === 0) el.setPointerCapture(e.pointerId)
    if (!el.hasPointerCapture(e.pointerId)) return
    const b = el.getBoundingClientRect()
    tune(((e.clientX - b.left) / b.width) * scale)
  }
  const key = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 16 : 1
    const steps: Record<string, number> = {
      ArrowLeft: -step,
      ArrowDown: -step,
      ArrowRight: step,
      ArrowUp: step,
      Home: -scale,
      End: scale,
      PageUp: 16,
      PageDown: -16,
    }
    if (!Object.hasOwn(steps, e.key)) return
    e.preventDefault()
    e.stopPropagation()
    tune(p.tune! + steps[e.key]!)
  }
  return html`
    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
      <div style="width:min(54%,170px)">
        ${illustratedMenu({ label: 'Waveform', setting: 'wave', compact: true, value: p.wave, options: waveOptions }, v => change({ wave: Number(v) }))}
      </div>
      <div style="${mono};color:#abccd3;text-align:right">PERIOD<br>
        <output style="color:${aqua};font-size:12px;white-space:nowrap;text-shadow:0 0 6px #1de8ff99">${value}</output>
      </div>
    </div>
    <div role="slider" tabindex="0" aria-label="Period in beats" aria-valuemin="0" aria-valuemax=${scale}
      aria-valuenow=${p.tune} aria-valuetext=${value} @pointerdown=${drag} @pointermove=${drag} @keydown=${focusedKey(key)}
      style="cursor:ew-resize;touch-action:none;position:relative;user-select:none;margin:4px 10px 1px;height:43px">
      <svg width="100%" height="20" viewBox="0 0 400 20" preserveAspectRatio="none" style="display:block" aria-hidden="true">
        ${increments(81).map(
          i => svg`<path d=${'M' + i * 5 + ' 2v' + (i % 16 === 0 ? 18 : i % 4 === 0 ? 12 : 6)}
          stroke=${i % 4 ? '#609da8' : '#ccffff'} vector-effect="non-scaling-stroke"/>`,
        )}
      </svg>
      ${['¼', '1', '4', '16', '64', '256'].map(
        (n, i) => html`
        <span style="${mono};position:absolute;top:22px;left:${20 * i}%;transform:translateX(-50%);color:#c4f6ff">${n}</span>`,
      )}
      <i aria-hidden="true" style="position:absolute;left:${(p.tune! * 100) / scale}%;top:0;width:2px;height:20px;transform:translateX(-50%);background:#ffeaca;box-shadow:0 0 2px 1px ${red},0 0 8px 2px ${red}">
        <span style="position:absolute;top:-2px;left:-4px;height:4px;width:10px;background:${red}"></span>
      </i>
    </div>`
}

function display({ patch: p, tick }: Face) {
  // Keep a full trace in view when held, including the stationary playhead.
  const at = p.hold ? p.stamp! : tick
  const live = p.hold ? { ...p, hold: 0 } : p
  const start = Math.floor((at + 4) / bar) * bar - 4
  const x = ((at - start) * 400) / bar
  const y = (v: number) => 54 - v * 46
  const raw: string[] = []
  const shaped: string[] = []
  for (let i = 0; i <= 256; i++) {
    const t = position(live, start + (bar * i) / 256)
    const left = ((400 * i) / 256).toFixed(1)
    raw.push(left + ',' + y(sampled(live, t)).toFixed(1))
    shaped.push(left + ',' + y(oscillator(live, t)).toFixed(1))
  }
  const now = oscillator(p, position(p, tick))
  const line = shaped.join(' ')
  return html`
    <svg viewBox="0 0 400 108" preserveAspectRatio="none" width="100%" style="display:block;height:clamp(77px,21cqw,119px);background:#00101a66"
      role="img" aria-label=${'Four beats of sampled and shaped oscillator. Current level ' + Math.round(now * 100) + '%'}>
      ${increments(17).map(i => svg`<path d=${'M' + 25 * i + ' 0v108'} stroke=${i % 4 ? '#21404c' : '#39616a'} stroke-dasharray=${i % 4 ? '1 4' : 'none'}/>`)}
      <path d="M0 8h400M0 31h400M0 77h400M0 100h400" stroke="#26515e" stroke-dasharray="2 4"/>
      <path d="M0 54h400" stroke="#507782"/>
      <polyline points=${raw.join(' ')} stroke=${amber} fill="none" stroke-width="1.4" vector-effect="non-scaling-stroke"/>
      <polyline points=${line} stroke="#2cecfd" stroke-opacity=".14" fill="none" stroke-width="7" vector-effect="non-scaling-stroke"/>
      <polyline points=${line} stroke=${aqua} stroke-width="2" fill="none" vector-effect="non-scaling-stroke"/>
      <path d=${'M' + x + ' 0v108'} stroke="#fffdd3" stroke-width="1.5" stroke-opacity=".85"/>
      <circle cx=${x} cy=${y(now)} r="5" fill="#fffed5" stroke="#16878d" stroke-width="2"/>
    </svg>
    <div style="${mono};display:flex;justify-content:space-between;flex-wrap:wrap;gap:3px;padding:5px 0 1px">
      <span style="color:${amber}">Sampled</span><span style="color:${aqua}">LFO ${Math.round(now * 100)}%</span>
      <span style="color:#bfd9de">View 4 beats</span>
    </div>`
}

function reel(angle: number, radius: number) {
  return html`<svg viewBox="0 0 76 76" aria-hidden="true" style="display:block;width:100%">
    <circle cx="38" cy="38" r="37" fill="#0c0c0e" stroke="#756958"/>
    <circle cx="38" cy="38" r=${radius} fill="#522719" stroke="#9f5a31" stroke-width="2"/>
    <g transform=${'rotate(' + angle + ' 38 38)'}>
      <circle cx="38" cy="38" r="33" fill="#e6dbb3" fill-opacity=".1" stroke="#ccc8b6" stroke-width="2"/>
      ${increments(3).map(
        i => svg`<g transform=${'rotate(' + i * 120 + ' 38 38)'}>
        <path d="M33 33L31 7Q38 4 45 7L43 33Z" fill="#c9c5b6" stroke="#e5e4d5"/>
        <circle cx="38" cy="14" r="3.2" fill="#3c3934"/>
      </g>`,
      )}
      <circle cx="38" cy="38" r="13" fill="#343437" stroke="#e1dbca" stroke-width="3"/>
      <path d="M30 38h16M34 31l8 14M34 45l8-14" stroke="#d8d4cc" stroke-width="3"/>
      <circle cx="38" cy="38" r="4.5" fill="#181713"/>
    </g>
  </svg>`
}

function deck({ patch: p, tick, change }: Face) {
  const index = p.head!
  const value = p['cell' + index]!
  const playhead = tapePosition(p, tick) / bar
  const edit = (i: number, y: number, stroke = false) => {
    const target = Math.max(-1000, Math.min(1000, Math.round(y)))
    const values: Record<string, number> = { head: i, tape: 1, ['cell' + i]: target }
    // Fill the intervening points even when touch events are sparse.
    if (stroke) {
      const count = Math.abs(i - index)
      for (let n = 1; n < count; n++) {
        values['cell' + (index + Math.sign(i - index) * n)] = Math.round(
          value + ((target - value) * n) / count,
        )
      }
    }
    change(values)
  }
  const draw = (e: PointerEvent) => {
    const el = e.currentTarget as HTMLElement
    if (!e.isPrimary) return
    if (e.type === 'pointerdown' && e.button === 0) el.setPointerCapture(e.pointerId)
    if (!el.hasPointerCapture(e.pointerId)) return
    const b = el.getBoundingClientRect()
    const i = Math.max(0, Math.min(points - 1, Math.floor((points * (e.clientX - b.left)) / b.width)))
    edit(i, (0.5 - (e.clientY - b.top) / b.height) * 2400, e.type === 'pointermove')
  }
  const key = (e: KeyboardEvent) => {
    const amount = e.shiftKey ? 100 : 10
    switch (e.key) {
      case 'ArrowLeft':
        change({ head: (index + points - 1) % points })
        break
      case 'ArrowRight':
        change({ head: (index + 1) % points })
        break
      case 'ArrowUp':
        edit(index, value + amount)
        break
      case 'ArrowDown':
        edit(index, value - amount)
        break
      case 'Home':
        edit(index, -1000)
        break
      case 'End':
        edit(index, 1000)
        break
      case 'Enter':
        edit(index, 0)
        break
      default:
        return
    }
    e.preventDefault()
    e.stopPropagation()
  }
  const plot = increments(points + 1)
    .map(i => i + ',' + (24 - 20 * readTape(p, (i * bar) / points)))
    .join(' ')
  return html`
    <div style="${well};display:grid;align-items:center;gap:4px;grid-template-columns:min(19%,72px) minmax(0,1fr) min(19%,72px);padding:5px;color:#eee5cc;background:linear-gradient(#38342e,#100f10)">
      ${reel(playhead * 720, 30 - playhead * 9)}
      <div style="min-width:0">
        <div style="${mono};display:flex;justify-content:space-between;color:${p.tape ? amber : '#dbd7c9'}">
          <span>TAPE 4 beats</span><span>${Math.round(100 * readTape(p, playhead * bar))}%</span>
        </div>
        <div role="slider" tabindex="0" aria-label=${'Tape point ' + (index + 1) + ' of ' + points}
          aria-valuemin="-1000" aria-valuemax="1000" aria-valuenow=${value} aria-valuetext=${value / 10 + '%'}
          aria-description="Left and right select a point. Up and down change its level. Enter centers it."
          style="touch-action:none;cursor:crosshair;background:#130f0c;box-shadow:0 1px #7772"
          @pointerdown=${draw} @pointermove=${draw} @keydown=${focusedKey(key)}>
          <svg viewBox="0 0 64 48" preserveAspectRatio="none" width="100%" height="46" style="display:block" aria-hidden="true">
            <path d="M0 24h64M16 0v48M32 0v48M48 0v48" stroke="#59442f" vector-effect="non-scaling-stroke"/>
            <polyline points=${plot} fill="none" stroke=${amber} stroke-width="1.8" vector-effect="non-scaling-stroke"/>
            <path d=${'M' + playhead * points + ' 0v48'} stroke="#fff4c0" vector-effect="non-scaling-stroke"/>
            <rect x=${index} y=${22 - value / 50} width="1" height="5" fill=${red}/>
          </svg>
        </div>
      </div>
      ${reel(playhead * 720 + 30, 21 + playhead * 9)}
    </div>`
}

function keys({ patch: p, tick, change }: Face) {
  const group = 'display:grid;flex:1 1 208px;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px'
  const button = (name: string, click: () => void, pressed?: boolean) => html`
    <button type="button" aria-pressed=${pressed === undefined ? nothing : String(pressed)} @click=${click}
      style="padding:3px 1px;height:39px;line-height:1;font:700 11px system-ui;outline-color:#28799b;letter-spacing:.01em;border-radius:3px;
      color:${pressed ? '#ecffff' : '#282725'};background:${pressed ? 'linear-gradient(#1d272a,#30494e)' : 'linear-gradient(#fffdf6,#d8d3c8 57%,#b4aea4 90%,#8f887d)'};
      border:1px solid #484744;box-shadow:${pressed ? 'inset 0 3px 6px #0009' : '0 2px 1px #0006,inset 1px 1px #fff9'}">
      ${
        pressed === undefined
          ? nothing
          : html`<span aria-hidden="true" style="display:block;height:4px;width:16px;
        border-radius:2px;margin:0 auto 3px;background:${pressed ? aqua : '#605d56'};
        box-shadow:${pressed ? '0 0 5px #61ffffad' : 'inset 0 1px 1px #0006'}"></span>`
      }
      ${
        name === 'Print LFO'
          ? html`<span aria-hidden="true" style="display:inline-block;width:7px;height:7px;
        margin-right:4px;border-radius:50%;background:#912e20;box-shadow:inset 0 1px 2px #470e00,0 1px #fff9"></span>`
          : nothing
      }${name}
    </button>`
  return html`<div style="display:flex;flex-wrap:wrap;gap:6px">
    <div style=${group}>
      ${button('Live', () => change({ tape: 0 }), !p.tape)}
      ${button('Tape', () => change({ tape: 1 }), !!p.tape)}
      ${button('+ Input', () => change({ sum: 1 - p.sum! }), !!p.sum)}
    </div>
    <div style=${group}>
      ${button('Hold', () => change(transport(p, tick, { hold: 1 - p.hold! })), !!p.hold)}
      ${button('Cue', () => change(transport(p, tick, {}, true)))}
      ${button('Print LFO', () => {
        if (window.confirm('Replace Tape with four beats of the LFO?')) change(capture(p, tick))
      })}
    </div>
  </div>`
}

export const face: Draw = state => html`
  <div style="background:${wood};padding:4px clamp(4px,1.7cqw,11px);border-radius:5px;box-shadow:inset 0 1px 2px #ffde9d44">
    <div style="display:grid;gap:7px;padding:8px 7px 10px;background:${silver};border-radius:2px;box-shadow:0 1px 5px #120d08,inset 0 1px #fff">
      <div style="${well};background:${glass};padding:6px 8px">
        ${tuner(state)}${display(state)}
      </div>
      ${deck(state)}
      ${keys(state)}
    </div>
  </div>`
