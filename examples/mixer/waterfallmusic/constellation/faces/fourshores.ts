import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import {
  blend,
  corners,
  grid,
  lanes,
  memory,
  mutate,
  pathPoint,
  place,
  position,
  recall,
  store,
  weights,
} from '@waterfallmusic/sdk/constellation/fourshores'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const cream = '#fff4d5'
const peach = '#ff956f'
const mint = '#79f1cf'
const ink = '#0a2a30'
const enamel = 'background:linear-gradient(#265057,#12323a);border:1px solid #528186;color:#fff4d5'
const plate =
  'font:700 12px system-ui;padding:3px 5px;border-radius:7px;box-shadow:inset 0 1px #fff3,0 2px #041a22'
const digits = 'font:700 12px ui-monospace,monospace;font-variant-numeric:tabular-nums'
const percent = (value: number) => Math.round(value * 100)
const whole = (value: number) => percent(value) + '%'

function palm(transform: string) {
  return svg`<g transform=${transform} fill="#093c41">
    <path d="M-44 130Q-8 70-3-2L3-2Q0 76-28 130Z"/>
    <path d="M-31 109l9 3m-4-18 9 3m-4-16 9 2m-4-16 8 2m-4-15 8 2m-5-15 7 1m-4-13 5 1" stroke="#20706c" stroke-width="2"/>
    ${[-24, 11, 54, 98, 151, 197].map(
      (angle, i) => svg`
      <path transform="rotate(${angle}) scale(${i % 2 ? 0.84 : 1})"
        d="M-2 2Q41-31 71 22L59 13L60 18L48 8L48 14L36 4L37 11L25 3L26 9L13 4Z"/>`,
    )}
    <circle cx="-5" cy="4" r="5"/><circle cx="4" cy="7" r="6"/>
  </g>`
}

const postcard = html`<svg aria-hidden="true" viewBox="0 0 380 280" preserveAspectRatio="xMidYMid slice"
  width="100%" height="100%" style="position:absolute;inset:0">
  <defs>
    <linearGradient id="shoresSky" x2="0" y2="1">
      <stop stop-color="#e94a62"/><stop offset=".59" stop-color="#ff9765"/><stop offset="1" stop-color="#ffdc86"/>
    </linearGradient>
    <linearGradient id="shoresSea" x2="0" y2="1">
      <stop stop-color="#12707b"/><stop offset=".47" stop-color="#14aea4"/><stop offset="1" stop-color="#98ecd0"/>
    </linearGradient>
  </defs>
  <rect width="380" height="153" fill="url(#shoresSky)"/>
  <circle cx="219" cy="111" r="55" fill="#ffd682" opacity=".4"/>
  <circle cx="219" cy="111" r="45" fill="#fff1ac"/>
  <path fill="#ffac70" d="M155 101h120v2H155zm0 10h120v3H155zm0 11h120v4H155zm0 12h120v5H155z"/>
  <path fill="#fff3d2" opacity=".73" d="M16 75h42q10-20 30-8q20-10 28 5l43 4H16Zm202 6h44q10-8 20-5q18-20 40-2l41 7Z"/>
  <path fill="none" stroke="#593c49" stroke-linecap="round" stroke-width="2.6"
    d="M149 61q8-3 15 5q3-8 13-10m-2 18q5-2 9 2q2-5 8-6m73 27q7-3 11 2q2-6 9-6"/>
  <path fill="#bc5461" d="M0 82l70 32 47 9 36 17 37 7H0zm228 66 41-15 30-23 15 8 40-27 26-9v66z"/>
  <path fill="#774961" d="M0 102l50 2 48 30 42 2 26 12H0zm259 46 22-10 21-22 14 12 29-19 35-4v43z"/>
  <path fill="#285961" d="M0 118q36-8 55 10q28-11 55 12l32 8H0zm282 31q19-19 49-15q10-15 49-23v38z"/>
  <path fill="url(#shoresSea)" d="M0 147H380V280H0Z"/>
  <path fill="#ffe698" d="M148 148h129l-7 3H156zm32 6h68l-8 2h-53zm11 5h70l-13 3h-50zm-12 9h46l-9 3h-42zm22 11h45l-10 3h-29z"/>
  <path fill="#095965" d="M0 150l144-2-36 6 11 2-54 5zm380-1h-95l41 7-18 2 72 6z"/>
  <path stroke="#acf7de" fill="none" stroke-width="2" stroke-linecap="round"
    d="M39 165h77m17-2h24m-56 9h47m12 7h17m-64 7h36m46 3h25m14 19h45m-138-7h34m85-29h45m-37-10h12m-6 59h65m-179-3h29m18 14h44"/>
  <g transform="translate(272 183)">
    <path fill="#0c414a" d="M-20 0h39l-9 6h-23zm16-44h2v43h-2z"/>
    <path fill="#fff7ca" d="M-1-42L18-4H-1Z"/><path fill="#ff7a59" d="M-6-32V-4H-20Z"/>
    <path fill="#105864" d="M-13 9h27l-7 2h-23zm11 5h17l-4 2H-5Z"/>
  </g>
  <path fill="#f0ffdd" d="M0 192q57 0 143 29t237 12v47H0Z"/>
  <path fill="#ffdb91" d="M0 200q57 0 143 28t237 11v41H0Z"/>
  <path fill="#f39d6e" d="M0 216q71-4 151 27t229 12v25H0Z"/>
  ${palm('translate(83 99) scale(.94)')}
  ${palm('translate(31 127) scale(-.65 .65)')}
  <path fill="#093c41" d="M0 164q29-2 33 26l-1-22 20 28q10-24 36-15l-22 20q25-12 41-1l-34 9q48 4 76 26L0 246zm380 54q-30 0-42 28l-9-24-5 25q-22-17-49-12l27 15-51 1-52 29h181z"/>
</svg>`

function steer({ change, patch, tick }: Face) {
  const point = position(patch, tick)
  const drag = (e: PointerEvent) => {
    const pad = e.currentTarget as HTMLElement
    if (e.type === 'pointerdown') {
      if (!e.isPrimary || e.button !== 0) return
      pad.setPointerCapture(e.pointerId)
      pad.focus({ preventScroll: true })
    } else if (!pad.hasPointerCapture(e.pointerId)) return
    // Keep the full life ring draggable when its center reaches the edge.
    const rect = pad.firstElementChild!.getBoundingClientRect()
    if (rect.width && rect.height)
      change(
        place({
          x: (e.clientX - rect.left) / rect.width,
          y: (e.clientY - rect.top) / rect.height,
        }),
      )
  }
  const key = (e: KeyboardEvent) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    let { x, y } = point
    const steps = e.shiftKey ? 10 : 1
    switch (e.key) {
      case 'ArrowLeft':
        x -= steps / grid.x
        break
      case 'ArrowRight':
        x += steps / grid.x
        break
      case 'ArrowUp':
        y -= steps / grid.y
        break
      case 'ArrowDown':
        y += steps / grid.y
        break
      case 'Home':
        x = 0
        break
      case 'End':
        x = 1
        break
      case 'PageUp':
        y = 0
        break
      case 'PageDown':
        y = 1
        break
      case 'Enter':
        x = y = 0.5
        break
      default:
        return
    }
    e.preventDefault()
    e.stopPropagation()
    change(place({ x, y }))
  }
  return { point, drag, key }
}

function chart(state: Face) {
  const { patch: p, change } = state
  const { point, drag, key } = steer(state)
  const share = weights(point)
  const route = p.loop
    ? Array.from({ length: 65 }, (_, i) => {
        const { x, y } = pathPoint(p, i / 64)
        return (x * 100).toFixed(2) + ',' + (y * 100).toFixed(2)
      }).join(' ')
    : ''
  const x = point.x * 100,
    y = point.y * 100
  return html`<div style="position:relative;min-height:244px;flex:1.6 1 254px;min-width:0;user-select:none;
      border:4px solid #fff0c5;border-radius:9px;overflow:hidden;background:#177d81;box-shadow:0 2px 4px #03181a">
    ${postcard}
    <div tabindex="0" role="slider" aria-label="Preset blend" aria-roledescription="XY pad"
      aria-valuemin="0" aria-valuemax=${grid.x} aria-valuenow=${Math.round(point.x * grid.x)}
      aria-valuetext=${'X ' + whole(point.x) + ', Y ' + whole(point.y)}
      aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Enter Home End PageUp PageDown"
      @keydown=${focusedKey(key)} @pointerdown=${drag} @pointermove=${drag}
      style="position:absolute;inset:38px 5px;cursor:crosshair;touch-action:none">
      <div style="position:absolute;inset:18px;border-radius:2px;pointer-events:none;
          box-shadow:0 0 0 1px #fffee390,0 0 0 2px #042f392b">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%"
          style="display:block;pointer-events:none" aria-hidden="true">
          <path d="M25 0V100M50 0V100M75 0V100M0 25H100M0 50H100M0 75H100" stroke="#fffad9" opacity=".27"
            vector-effect="non-scaling-stroke" stroke-width="1"/>
          ${
            route
              ? svg`<polyline points=${route} fill="none" stroke="#10262e" opacity=".45" stroke-width="3" vector-effect="non-scaling-stroke"/>
            <polyline points=${route} fill="none" stroke="#fffadc" stroke-dasharray="4 5" stroke-width="2" vector-effect="non-scaling-stroke"/>`
              : null
          }
          <path d=${'M' + x + ' 0V100M0 ' + y + 'H100'} stroke="#fff9d5" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
        </svg>
        <svg viewBox="0 0 40 40" aria-hidden="true" width="36" height="36"
          style="position:absolute;pointer-events:none;left:${x}%;top:${y}%;transform:translate(-50%,-50%);filter:drop-shadow(1px 2px 1px #0929319e)">
          <g fill="none">
            <circle cx="20" cy="20" r="12" stroke="#12353c" stroke-width="11"/>
            <circle cx="20" cy="20" r="12" stroke="#fff9d5" stroke-width="8"/>
            <circle cx="20" cy="20" r="12" stroke="#f25246" stroke-width="8" stroke-dasharray="9.425 9.425" stroke-dashoffset="4.71"/>
          </g>
          <circle cx="20" cy="20" r="3" fill="#fff" stroke="#0a333d" stroke-width="1.5"/>
        </svg>
      </div>
    </div>
    ${corners.map((name, i) => {
      const on = !p.loop && p.corner === i && share[i] === 1
      const amount = whole(share[i]!)
      return html`<button type="button" aria-label=${'Recall corner ' + name + ', weight ' + amount} aria-pressed=${on}
        @click=${() => change(recall(i))}
        style="position:absolute;${i < 2 ? 'top' : 'bottom'}:5px;${i % 2 ? 'right' : 'left'}:5px;${plate};
          display:flex;align-items:center;gap:3px;min-height:33px;padding:3px 4px;background:${ink};color:${cream};
          border:2px solid ${on ? '#ffea77' : '#397478'}">
        <b style="display:grid;place-items:center;color:${ink};width:19px;height:19px;border-radius:50%;
          background:${on ? '#ffea77' : mint};box-shadow:0 0 ${3 + 12 * share[i]!}px ${on ? '#ffbe50' : mint}">${name}</b>
        <span style="${digits};font-size:11px;min-width:3ch">${amount}</span>
      </button>`
    })}
    <button type="button" aria-pressed=${!!p.loop} @click=${() => change(p.loop ? place(point) : { loop: 1 })}
      style="position:absolute;top:5px;left:50%;transform:translateX(-50%);${plate};min-height:33px;
        background:${p.loop ? mint : ink};color:${p.loop ? ink : cream};border:1px solid #fff8d8;min-width:53px">Loop</button>
    <span style="position:absolute;bottom:8px;left:50%;transform:translateX(-50%);${digits};font-size:11px;
      color:${cream};background:${ink};white-space:nowrap;border-radius:12px;padding:6px 5px">
      X${percent(point.x)} Y${percent(point.y)}
    </span>
  </div>`
}

function fader(label: string, value: number, set: (n: number) => void, tint: string, step = 1) {
  return html`<input type="range" min="0" max="100" step=${step} .value=${String(value)}
    aria-label=${label} aria-valuetext=${Number(value.toFixed(1)) + '%'}
    style="margin:0;min-width:0;width:100%;height:31px;cursor:ew-resize;accent-color:${tint}"
    @input=${(e: Event) => set((e.currentTarget as HTMLInputElement).valueAsNumber)}>`
}

function bankEditor({ patch: p, tick, targets, change }: Face) {
  const corner = corners[p.corner!]!
  const point = position(p, tick)
  const mix = lanes.map(i => blend(p, point, i))
  const linked = lanes.map(i => (targets[i]?.name === 'Unassigned' ? undefined : targets[i]?.value))
  const mapped = linked.filter(value => value !== undefined).length
  const varied = !!(p.mask && p.amount)
  const same = !p.loop && lanes.every(i => p[memory(p.corner!, i)] === mix[i])
  const capture = mapped ? 'Capture assigned controls in ' + corner : 'Capture needs an assigned output'
  const save = same ? 'Mix already stored in ' + corner : 'Store current mix in ' + corner
  const mutation = !p.mask
    ? 'No outputs selected'
    : !p.amount
      ? 'Variation is zero'
      : 'Mutate corner ' + corner
  const layout = 'display:grid;grid-template-columns:45px minmax(0,1fr) 31px 37px;gap:5px;align-items:center'
  const edit = change
  return html`<div style="flex:1 1 204px;min-width:0;display:grid;gap:4px;padding:8px;border-radius:8px;
      background:linear-gradient(115deg,#17464a,#092b31 70%);box-shadow:inset 0 1px 1px #fff4,0 2px 3px #03181a">
    <div style="display:grid;grid-template-columns:auto minmax(0,1fr) minmax(0,1.2fr);gap:5px">
      ${choiceMenu(
        html,
        {
          label: 'Edit bank',
          style: `${plate};${enamel};font-size:11px;padding:0`,
          choices: corners.map(s => 'Bank ' + s),
        },
        p.corner!,
        corner => change({ corner }),
      )}
      <button type="button" title=${save} aria-label=${save} ?disabled=${same} @click=${() => change(store(p, mix))}
        style="${plate};${enamel};padding:2px 0;font-size:11px;${same ? 'opacity:.67;cursor:default' : ''}">Store blend</button>
      <button type="button" title=${capture} aria-label=${capture} ?disabled=${!mapped} @click=${() => change(store(p, linked))}
        style="${plate};${enamel};padding:2px 0;font-size:11px;line-height:1.1;${!mapped ? 'opacity:.76;cursor:default' : ''}">
        Capture targets<span style="display:block;font:10px system-ui;color:${mint}">${mapped} linked</span>
      </button>
    </div>
    <div style="${layout};font:700 10px system-ui;text-transform:uppercase;letter-spacing:1px;text-align:center;
        margin-top:5px;color:#d7eee7">
      <span>Vary</span><span style="grid-column:span 2">Stored %</span><span style="color:${mint}">Mix</span>
    </div>
    ${lanes.map(i => {
      const key = memory(p.corner!, i)
      const name = 'Output ' + (i + 1) + (linked[i] === undefined ? '' : ', ' + targets[i]!.name)
      const active = !!(p.mask! & (1 << i))
      const value = p[key]!
      return html`<div style="${layout};text-align:center;row-gap:0" title=${name}>
        ${
          linked[i] === undefined
            ? null
            : html`<span style="grid-column:2/-1;text-align:left;
          font:600 11px/1.3 system-ui;color:#d7eee7;overflow-wrap:anywhere">${targets[i]!.name}</span>`
        }
        <button type="button" aria-pressed=${active} aria-label=${'Vary ' + name} @click=${() => change({ mask: p.mask! ^ (1 << i) })}
          style="${plate};display:flex;gap:5px;align-items:center;justify-content:center;
            grid-column:1;grid-row:1/3;align-self:stretch;
            background:${active ? peach : ink};color:${active ? ink : cream};border:1px solid ${active ? '#ffcf82' : '#43777b'}">
          <span style="border:1px solid currentColor;background:${active ? ink : 'none'};width:8px;height:8px;border-radius:50%"></span>
          ${i + 1}
        </button>
        ${fader('Bank ' + corner + ', ' + name, value * 100, n => edit({ [key]: n / 100 }), cream, 0.1)}
        <span style="${digits};color:${cream}">${Number((value * 100).toFixed(1))}</span>
        <span role="meter" aria-label=${name + ' mix'} aria-valuenow=${percent(mix[i]!)} aria-valuemin="0" aria-valuemax="100"
          style="${digits};color:${mint};display:grid;gap:3px;background:#051f26;padding:5px 2px 2px;
          border-radius:4px;box-shadow:0 1px 0 #ffffff24">
          ${whole(mix[i]!)}
          <span style="height:3px;display:block;border-radius:1px;background:linear-gradient(to right,${mint} ${whole(mix[i]!)},#244449 ${whole(mix[i]!)})"></span>
        </span>
      </div>`
    })}
    <div style="display:grid;align-items:center;grid-template-columns:64px minmax(0,1fr) 37px;gap:6px;
        padding-top:6px;border-top:1px solid #487273;margin-top:2px">
      <button type="button" title=${mutation} aria-label=${mutation} ?disabled=${!varied} @click=${() => change(mutate(p))}
        style="${plate};background:linear-gradient(#ffae78,#ff816a);color:${ink};border:1px solid #ffcf82;
          ${!varied ? 'opacity:.6;cursor:default' : ''}">Mutate</button>
      ${fader('Mutation amount', p.amount!, amount => change({ amount }), peach)}
      <span style="${digits};text-align:center;color:${peach}">${p.amount}%</span>
    </div>
  </div>`
}

export const face: Draw = state => html`
  <div style="display:flex;flex-wrap:wrap;gap:8px;min-width:0;border-radius:11px;padding:5px;
    background:repeating-linear-gradient(132deg,#d25149 0 11px,#ffefc3 11px 21px,#13757e 21px 32px,#ffefc3 32px 42px)">
    <div style="display:flex;flex-wrap:wrap;gap:8px;min-width:0;flex:1;padding:5px;background:#063239;border-radius:7px">
      ${chart(state)}
      ${bankEditor(state)}
    </div>
  </div>`
