import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { live } from 'lit/directives/live.js'
import {
  curve,
  grid,
  interpolate,
  lanes,
  modulate,
  phase,
  pointKey,
  readCurve,
  reroll,
  triggerAt,
} from '@waterfallmusic/sdk/constellation/cascade8'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const amber = '#ffc155'
const cyan = '#5de7ef'
const digits = 'font:12px/1.35 ui-monospace,monospace;font-variant-numeric:tabular-nums'
const button = 'height:auto;min-height:36px;min-width:0;padding:4px 6px;font-size:12px'
const bound = (v: number) => Math.max(0, Math.min(100, Math.round(v)))

function plot(nodes: ReturnType<typeof curve>, smooth: number, samples: number) {
  const path = [`M0 ${100 * (1 - nodes[0]!.y)}`]
  nodes.slice(1).forEach((end, i) => {
    const start = nodes[i]!
    for (let j = 1; j <= samples; j++) {
      const t = j / samples
      const x = (start.x + t * (end.x - start.x)) * 400
      const y = interpolate(start.y, end.y, t, start.bend, smooth)
      path.push(`L${x.toFixed(1)} ${((1 - y) * 100).toFixed(1)}`)
    }
  })
  return path.join(' ')
}

const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const noteLabels = Array.from({ length: 128 }, (_, n) => n + ' · ' + names[n % 12] + (Math.floor(n / 12) - 1))
const value = (e: Event) => Number((e.currentTarget as HTMLInputElement).value)

function triggerStrip({ patch: p, change, sockets }: Face) {
  const source = p.noteSource!
  const note = p.noteFilter!
  const depth = p.velocityDepth!
  return html`<div style="display:grid;gap:6px;padding:7px;border:1px solid #37454e;background:#151d23;border-radius:5px;${digits}">
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,123px),1fr));gap:6px">
      <span style="color:${source ? cyan : amber}">Trigger · ${source ? 'MIDI' : 'Clock'}</span>
      ${
        source
          ? html`<label style="display:grid;gap:3px;min-width:0">Trigger note
        ${choiceMenu(
          html,
          {
            label: 'Trigger note',
            style: 'width:100%;min-height:36px',
            min: -1,
            choices: ['Any note', ...noteLabels],
          },
          note,
          noteFilter => change({ noteFilter }),
        )}
      </label>`
          : null
      }
    </div>
    ${
      source
        ? html`<label style="min-width:0;display:grid;gap:2px">
      <span>Velocity depth <output style="color:${cyan}">${depth}%</output></span>
      <input type="range" min="0" max="100" step="1" aria-label="Velocity depth"
        aria-valuetext=${depth + ' percent'} style="width:100%;height:32px;margin:0"
        .value=${live(String(depth))} @input=${(e: Event) => change({ velocityDepth: value(e) })}>
    </label>${sockets?.('velocityDepth')}`
        : null
    }
  </div>`
}

// The last knot closes the loop and belongs to the first editable point.
function selection(p: Face['patch'], nodes = curve(p, p.selected!)) {
  const last = nodes.length - 2
  const index = Math.min(last, p.node!)
  return { nodes, last, index, chosen: nodes[index]!, edit: pointKey(p.selected!, index) }
}

export const face: Draw = state => {
  const { patch: p, readPatch = () => p, tick, change, targets, noteEvent } = state
  const trigger = triggerAt(p, tick, noteEvent)
  const preview = !!p.noteSource && !p.manual && !trigger
  const shapes = lanes.map(lane => curve(p, lane))
  const selected = p.selected!
  const { nodes, index, chosen, edit } = selection(p, shapes[selected]!)
  const pos = phase(p, tick, trigger)
  const head = readCurve(nodes, pos, p.smooth!)
  const trace = plot(nodes, p.smooth!, 14)
  const divisions = grid(p) || 4
  const ink = selected < 4 ? amber : cyan
  const reset = () => change({ [selection(readPatch()).edit]: -1 })
  const redraw = () => {
    const now = readPatch()
    change(reroll(now, [now.selected!]))
  }
  const move = (e: PointerEvent) => {
    const panel = e.currentTarget as HTMLButtonElement
    if (!e.isPrimary) return
    if (e.type === 'pointerdown' && e.button === 0) panel.setPointerCapture(e.pointerId)
    if (!panel.hasPointerCapture(e.pointerId)) return
    const rect = panel.getBoundingClientRect()
    const x = (((e.clientX - rect.left) / rect.width) * 412 - 6) / 400
    const y = bound((112 * (rect.bottom - e.clientY)) / rect.height - 6)
    const now = readPatch()
    const { nodes, last, index } = selection(now)
    let nearest = 0
    for (let i = 1; i < nodes.length; i++) {
      if (Math.abs(nodes[i]!.x - x) < Math.abs(nodes[nearest]!.x - x)) nearest = i
    }
    if (nearest > last) nearest = 0
    const key = pointKey(now.selected!, nearest)
    if (nearest !== index || now[key] !== y) change({ node: nearest, [key]: y })
  }
  const keys = (e: KeyboardEvent) => {
    const { index, last, chosen, edit } = selection(readPatch())
    const delta = e.shiftKey ? 10 : 1
    switch (e.key) {
      case 'ArrowLeft':
        change({ node: (index + last) % (last + 1) })
        break
      case 'ArrowRight':
        change({ node: (index + 1) % (last + 1) })
        break
      case 'ArrowUp':
        change({ [edit]: bound(100 * chosen.y + delta) })
        break
      case 'ArrowDown':
        change({ [edit]: bound(100 * chosen.y - delta) })
        break
      case 'Home':
        change({ [edit]: 0 })
        break
      case 'End':
        change({ [edit]: 100 })
        break
      default:
        return
    }
    e.stopPropagation()
    e.preventDefault()
  }

  return html`
    <div style="display:grid;gap:7px;padding:9px;background:#101316;border:1px solid #3e464d;border-radius:9px">
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px">
        ${shapes.map((shape, i) => {
          const color = i < 4 ? amber : cyan
          const value = readCurve(shape, pos, p.smooth!)
          return html`
            <button type="button" aria-label="Edit curve ${i + 1}" aria-pressed=${i === selected}
              style="display:flex;align-items:center;gap:4px;padding:3px 5px;height:42px;min-width:0;color:${color};
                background:${selected === i ? '#303238' : '#090c0f'};border:1px solid ${selected === i ? color : '#42494d'}"
              @click=${() => change({ selected: i, node: 0 })}>
              ${i + 1}
              <svg viewBox="0 -8 400 116" aria-hidden="true" preserveAspectRatio="none" style="min-width:0;flex:1;height:28px">
                <path d=${plot(shape, p.smooth!, 4)} stroke=${color} stroke-width="1.5"
                  vector-effect="non-scaling-stroke" fill="none"/>
                <path d="M${400 * pos} ${(1 - value) * 100 - 10}v20" stroke="white" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
              </svg>
            </button>`
        })}
      </div>
      <div style="display:flex;justify-content:space-between;color:#cbd1d4;${digits}">
        <span style="color:${ink}">Curve ${selected + 1}</span>
        <span>Point ${index + 1} · ${bound(chosen.y * 100)}%</span>
        <span>${preview ? 'Start' : 'Now'} ${bound(100 * head)}%</span>
      </div>
      <button type="button" @pointerdown=${move} @pointermove=${move} @keydown=${focusedKey(keys)}
        @click=${(e: MouseEvent) => {
          if (!e.detail) reset()
        }}
        aria-label="Curve ${selected + 1}, point ${index + 1} at ${bound(chosen.y * 100)} percent."
        aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Enter"
        style="display:block;width:100%;height:clamp(110px,29vw,154px);padding:0;touch-action:none;cursor:crosshair;background:#080a0c;border:1px solid #515661">
        <svg viewBox="-6 -6 412 112" aria-hidden="true" preserveAspectRatio="none" style="display:block;width:100%;height:100%;overflow:visible;pointer-events:none">
          ${Array.from(
            { length: divisions + 1 },
            (_, i) => svg`
            <path d="M${(400 * i) / divisions} 0v100" stroke=${i % (divisions / 4) === 0 ? '#464c54' : '#23292e'} stroke-width=".7"/>`,
          )}
          ${[0, 25, 50, 75, 100].map(y => svg`<path d="M0 ${y}h400" stroke="#363d42" stroke-width=".65"/>`)}
          <path d="${trace} L400 100H0Z" fill=${ink} opacity=".10"/>
          <path d=${trace} stroke=${ink} stroke-width="2.5" vector-effect="non-scaling-stroke" fill="none"/>
          <g stroke-linecap="round">
            ${nodes.map(
              (n, i) => svg`<path d="M${n.x * 400} ${100 - n.y * 100}h.01"
              stroke=${index === i ? 'white' : ink} stroke-width=${index === i ? 9 : 7} vector-effect="non-scaling-stroke"/>`,
            )}
            <path d="M${400 * pos} 0v100" stroke="white" opacity=".74" vector-effect="non-scaling-stroke"/>
            <path d="M${pos * 400} ${100 - head * 100}h.01" stroke="white" stroke-width="9" vector-effect="non-scaling-stroke"/>
            <path d="M${pos * 400} ${100 - head * 100}h.01" stroke="#0e1318" stroke-width="5" vector-effect="non-scaling-stroke"/>
          </g>
        </svg>
      </button>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(47%,124px),1fr));gap:5px">
        <button type="button" style="${button};color:${ink}" @click=${redraw}>Redraw ${selected + 1}</button>
        <button type="button" style=${button} @click=${() => change(reroll(readPatch(), lanes))}>Redraw all</button>
        <button type="button" style=${button} @click=${() => change({ rotate: (readPatch().rotate! + 1) % 8 })}>Rotate</button>
        <button type="button" style=${button} ?disabled=${p[edit]! < 0} @click=${reset}>Reset point</button>
      </div>
      ${triggerStrip(state)}
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;${digits}">
        <label style="display:flex;align-items:center;gap:4px;min-height:32px;cursor:pointer">
          <input type="checkbox" style="accent-color:${amber};width:18px;height:18px;margin:0" .checked=${live(!!p.manual)}
            @change=${(e: Event) =>
              change({
                manual: Number((e.target as HTMLInputElement).checked),
                scan: Math.round(phase(readPatch(), tick, noteEvent) * 1000),
              })}>
          Manual
        </label>
        ${
          p.manual
            ? html`
          <input type="range" min="0" max="1000" aria-label="Scan all curves" style="width:0;flex:1;accent-color:${ink}"
            .value=${live(String(p.scan))} @input=${(e: Event) => change({ scan: (e.target as HTMLInputElement).valueAsNumber })}>
          ${(pos * 100).toFixed(1)}%
        `
            : html`<span style="color:#bcc6cf">${
                preview
                  ? 'Note start preview'
                  : (trigger ? 'MIDI ' + trigger.note + ' · ' : 'Cycle · ') + Math.round(pos * 100) + '%'
              }</span>`
        }
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:5px;${digits}">
        ${lanes.slice(0, 4).map(i => {
          const a = (p.rotate! + i) % 8
          const b = (a + 4) % 8
          const target = targets[i]
          const blend = p.mix!
          const primary = a < 4 ? amber : cyan
          const secondary = b < 4 ? amber : cyan
          return html`
            <div title=${target?.name || 'Unassigned'} style="text-align:center">
              <span style="color:#b3bec8">Out ${i + 1} ·</span>
              <span style="color:${primary};opacity:${blend === 100 ? 0.7 : 1}">${a + 1}</span>/<span
                style="color:${secondary};opacity:${blend === 0 ? 0.7 : 1}">${b + 1}</span>
              <div style="font-size:11px;overflow-wrap:anywhere;margin-top:3px">${target?.name || 'Unassigned'}</div>
              <div style="height:4px;background:#35414b;margin-top:4px">
                <div style="background:color-mix(in srgb,${primary},${secondary} ${blend}%);height:100%;width:${bound(modulate(p, tick, i, undefined, target?.value, trigger) * 100)}%"></div>
              </div>
            </div>`
        })}
      </div>
    </div>
  `
}
