import { html, svg } from 'lit'
import { frostDisplay, iceField } from '@waterfallmusic/sdk/constellation/frosthold'
import type { Draw } from '@waterfallmusic/sdk/constellation/faces/types'

const field = iceField()
const slots = Array.from({ length: 8 }, (_, i) => i)
const labels = ['Sub', 'Low', 'Body', 'Mid', 'Edge', 'High', 'Air', 'Top']
const pink = '#ff63b3'
const green = '#a1e894'
const button = 'min-width:0;padding:6px 2px;font-size:12px;min-height:36px;'
const grid = 'display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px;'

export const face: Draw = ({ patch: p, tick, change }) => {
  const t = Math.max(0, tick)
  const selected = field.index(p, t)
  const remaining = p.interval! - Math.floor(t % p.interval!)
  const phase = (t % p.interval!) / p.interval!
  const display = frostDisplay(p, t)
  const take = () => change({ auto: 0, take: (p.take! + 1) % 256, empty: 0 })
  return html`
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
      <button type="button" style="border-color:${pink};color:${pink};min-height:34px" @click=${take}>● Capture</button>
      <button type="button" aria-pressed=${!!p.auto} style="min-height:34px;background:#192128;color:${p.auto ? green : '#f2f3f4'}"
        @click=${() => change({ auto: 1 - p.auto!, empty: 0 })}>${p.auto ? 'Stop auto' : 'Start auto'}</button>
      <button type="button" style="min-height:34px" ?disabled=${!!p.empty} @click=${() => change({ auto: 0, empty: 1 })}>Clear</button>
      <span style="margin-left:auto;color:#b5c2ca;font-size:11px;font-variant-numeric:tabular-nums">
        ${p.empty ? 'Cleared' : p.auto ? `Next in ${remaining} step${remaining === 1 ? '' : 's'}` : 'Manual capture'}
      </span>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap;margin:8px 0 4px;font-size:12px">
      <button type="button" style="min-height:36px;padding:4px 6px" aria-expanded=${!!display}
        @click=${() => change({ spectrum: display ? 0 : 1 })}>${display ? 'Hide spectrum' : 'Show spectrum'}</button>
      ${display ? html`<span style="color:${green}">${Math.round(100 * display.mean)}% mean gain</span>` : null}
    </div>
    ${
      display
        ? html`
    <div style="color:${pink};font-size:12px;margin-bottom:3px">Spectral gain · low to high</div>
    <svg viewBox="0 0 576 135" role="img" aria-label="Per-bin gain grouped into eight frequency ranges"
      style="width:100%;display:block;background:#100e18;border-radius:6px 6px 0 0">
      ${[20, 45, 70, 95, 120].map(y => svg`<path d="M0 ${y}h576" stroke="#362436" stroke-dasharray="3 4"/>`)}
      ${display.bands.map(({ mean, bars }, i) => {
        const step = 65 / bars.length
        return svg`<g transform="translate(${i * 72} 0)">
          <rect x="3" y="11" width="66" height="109" fill=${mean ? '#39152d' : '#22222a'} opacity=".37"/>
          ${bars.map((value, j) => {
            return svg`<rect x=${4 + j * step} y=${120 - value * 100} width=${step - 1.5}
              height=${Math.max(1, value * 100)} fill=${pink} opacity=${0.44 + 0.49 * value} rx="1.4"/>`
          })}
          <path d="M4 ${120 - 100 * mean}h64" stroke=${green} stroke-width="2.4"/>
        </g>`
      })}
      <rect y="130" height="4" width="576" fill="#362b36"/>
      ${p.auto ? svg`<rect y="130" height="4" width=${phase * 576} fill=${green}/>` : ''}
    </svg>`
        : null
    }
    <div style="${grid}gap:1px" role="group" aria-label="Mute frequency bands">
      ${slots.map(i => {
        const muted = !!(p.mute! & (1 << i))
        return html`<button type="button" aria-label="Mute ${labels[i]} band" aria-pressed=${muted}
          style="${button}background:#192128;padding-inline:0;font-size:clamp(10px,3.55cqi,12px);letter-spacing:-.2px;color:${muted ? '#ad9eae' : pink};text-decoration:${muted ? 'line-through' : 'none'}"
          @click=${() => change({ mute: p.mute! ^ (1 << i) })}>${labels[i]}</button>`
      })}
    </div>
    <div style="display:flex;align-items:center;gap:5px;margin:10px 0 5px">
      <span style="font-size:12px;color:#d3dfe6;margin-right:auto">Slices</span>
      ${['Still', 'Forward', 'Random'].map(
        (label, order) => html`
        <button type="button" aria-pressed=${p.order === order}
          style="${button}padding:5px 7px;border-color:${p.order === order ? pink : '#39434b'}"
          @click=${() => change({ order, slot: order ? p.slot! : selected })}>${label}</button>`,
      )}
    </div>
    <div style=${grid} role="group" aria-label="Hold one slice">
      ${slots.map(
        i => html`<button type="button" title="Hold slice ${i + 1}"
        aria-label="Hold slice ${i + 1}" aria-pressed=${p.order === 0 && p.slot === i}
        style="${button}background:${i === selected && !p.order ? green : '#192128'};
          border-color:${i === selected ? green : '#38434d'};color:${i === selected ? (p.order ? green : '#10151a') : '#d1d7da'}"
        @click=${() => change({ order: 0, slot: i })}>${i + 1}</button>`,
      )}
    </div>
    <div style="margin-top:6px;color:#bdc8ce;font-size:12px;line-height:1.4">
      ${
        p.empty
          ? 'Empty buffer'
          : p.mute === 255
            ? 'All bands muted'
            : p.holes === 100
              ? 'All bands blocked by thinning'
              : `Slice ${selected + 1} / 8 · ${p.spacing! * 256} samples apart`
      }
    </div>`
}
