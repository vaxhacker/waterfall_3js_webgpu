import { html, svg } from 'lit'
import type { Draw } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  at,
  cellCode,
  cells,
  draw,
  lanes,
  locate,
  pack,
  readLane,
} from '@waterfallmusic/sdk/constellation/cairn'

const inks = ['#b8e780', '#61d9c6', '#f8be71', '#bfadff']
const weights = ['fast', 'medium', 'slow']
const number = (i: number) => String(i + 1).padStart(2, '0')
const caption = 'font:600 11px ui-monospace,monospace;letter-spacing:.06em;color:#bdc8cc'
const range = 'min-width:0;width:100%;height:30px;cursor:pointer;margin:0'

export const face: Draw = ({ patch: p, change, tick, targets }) => {
  const play = locate(p, tick)
  const { cell: selected = 0, roll = 0, locks = 0, seed = 39, spread = 68 } = p
  const code = cellCode(p, selected)
  const count = cells.filter(i => cellCode(p, i) >= 0).length
  const actual = lanes.map(i => readLane(p, play, i))
  const stored = lanes.map(i => (code < 0 ? (actual[i] ?? 0.5) : at(code, i)))
  const capture = () =>
    lanes.map(i => {
      const target = targets[i]
      return target && target.name !== 'Unassigned' ? target.value : (stored[i] ?? 0.5)
    })
  const write = (values: number[]) => change({ [`cell${selected}`]: pack(values) })
  const vary = () => {
    const next = (roll + 1) % 65536
    const values = stored.map((v, i) =>
      locks & (1 << i) ? v : v + ((draw(seed + selected, next * 4 + i) - v) * spread) / 100,
    )
    change({ roll: next, [`cell${selected}`]: pack(values) })
  }
  const sum = weights.reduce((a, key) => a + (p[key] ?? 0), 0)

  return html`
    <div style="display:grid;gap:12px;padding:10px;border-radius:8px;background:#10161a;border:1px solid #394446">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));gap:14px">
        <div style="min-width:0">
          <div style="${caption};display:flex;justify-content:space-between;margin-bottom:8px">
            <span>BANK · ${count}/64</span>
            <span style="color:var(--accent)">OUT ${number(play.current)}</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px">
            ${cells.map(i => {
              const snapshot = cellCode(p, i)
              const active = play.cursor === i
              const focus = i === selected
              const label = snapshot < 0 ? 'Copy output into empty cell ' : 'Recall cell '
              return html`<button type="button" title=${label + (i + 1)} aria-label=${label + (i + 1)}
                aria-pressed=${focus}
                style="display:grid;place-items:center;min-width:0;min-height:32px;padding:0;border-radius:4px;
                  box-shadow:${focus ? 'inset 0 0 0 1px #f9fbef' : 'none'};
                  border:1px solid ${focus ? '#f9fbef' : active ? '#b8e780' : '#344144'};
                  background:${active ? '#466046' : snapshot < 0 ? '#141c20' : '#263438'}"
                @click=${() =>
                  change(
                    snapshot < 0 ? { cell: i, order: 0, [`cell${i}`]: pack(actual) } : { cell: i, order: 0 },
                  )}>
                <svg viewBox="0 0 27 25" width="100%" height="26" aria-hidden="true">
                  ${
                    snapshot < 0
                      ? svg`<path d="M10 12.5h7M13.5 9v7" stroke="#98adb1" stroke-width="1.3"/>`
                      : lanes.map(lane => {
                          const h = 2 + at(snapshot, lane) * 17
                          return svg`<rect x=${4 + 5 * lane} y=${21 - h} width="3.6" height=${h}
                        rx="1" fill=${inks[lane]} />`
                        })
                  }
                  ${active ? svg`<path d="M0 24H${27 * (p.order ? play.phase : 1)}" stroke="#d7ff9c" stroke-width="2"/>` : ''}
                </svg>
              </button>`
            })}
          </div>
        </div>
        <div style="min-width:0;display:flex;flex-direction:column;gap:5px">
          <div style="${caption};display:flex;justify-content:space-between">
            <span>EDIT ${number(selected)}</span><span>PIN · SNAPSHOT · OUT</span>
          </div>
          ${lanes.map(i => {
            const locked = !!(locks & (1 << i))
            const name =
              targets[i]?.name && targets[i]?.name !== 'Unassigned' ? targets[i]!.name : `Output ${i + 1}`
            const label = `${locked ? 'Unpin' : 'Pin'} ${name} during variation`
            return html`<div style="display:grid;grid-template-columns:32px minmax(0,1fr) 35px;gap:7px;align-items:center">
              <button type="button" aria-label=${label} title=${label} aria-pressed=${locked}
                style="padding:0;min-width:0;height:35px;color:${locked ? '#111719' : inks[i]};
                  background:${locked ? inks[i] : '#1b272b'};border:1px solid ${inks[i]}"
                @click=${() => change({ locks: locks ^ (1 << i) })}>${'ABCD'[i]}</button>
              <label style="min-width:0;display:grid">
                <span style="display:flex;justify-content:space-between;gap:4px;font-size:12px">
                  <span style="overflow-wrap:anywhere">${name}</span>
                  <span>${Math.round(100 * (stored[i] ?? 0.5))}%</span>
                </span>
                <input type="range" min="0" max="127" aria-label=${`${name} stored value`}
                  style="${range};accent-color:${inks[i]}" .value=${String(Math.round((stored[i] ?? 0.5) * 127))}
                  @input=${(event: Event) =>
                    write(
                      stored.map((value, lane) =>
                        lane === i ? (event.target as HTMLInputElement).valueAsNumber / 127 : value,
                      ),
                    )} />
              </label>
              <span style="${caption};color:${inks[i]};text-align:right">${Math.round((actual[i] ?? 0.5) * 100)}%</span>
            </div>`
          })}
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin-top:auto">
            <button type="button" title="Store mapped base settings"
              ?disabled=${!targets.some(target => target.name !== 'Unassigned')} @click=${() => write(capture())}>Store</button>
            <button type="button" title="Vary unpinned values of selected cell"
              ?disabled=${p.locks === 15 || p.spread === 0} @click=${vary}>Vary</button>
            <button type="button" title="Empty selected cell" ?disabled=${code < 0 || count <= 1}
              @click=${() => change({ [`cell${selected}`]: -1 })}>Clear</button>
          </div>
          <span style="font-size:11px;color:#b7c6cb">${targets.some(t => t.name !== 'Unassigned') ? `${targets.filter(t => t.name !== 'Unassigned').length} mapped · ${lanes.filter(i => locks & (1 << i)).length} pinned` : 'Store unavailable · no mapped outputs'}</span>
        </div>
      </div>
      <div style="display:grid;gap:6px;border-top:1px solid #3c4849;padding-top:8px">
        <div style="${caption};display:flex;align-items:center;gap:10px">
          <span style="white-space:nowrap">HOLD ODDS</span>
          <svg viewBox="0 0 256 16" preserveAspectRatio="none" style="width:100%;height:16px" aria-hidden="true">
            ${play.durations.map(
              (duration, i) => svg`<rect x=${i * 4} y=${16 - duration * 4}
              width="3" height=${duration * 4} fill=${i === play.interval && p.order ? '#f5ffbd' : '#527c6d'}/>`,
            )}
          </svg>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px">
          ${weights.map(
            (key, i) => html`<label style="${caption};display:grid;gap:3px">
            <span style="display:flex;justify-content:space-between">1/${16 >> i}
              <span style="color:var(--accent)">${sum ? Math.round((100 * (p[key] ?? 0)) / sum) : i === 2 ? 100 : 0}%</span>
            </span>
            <input type="range" min="0" max="100" .value=${String(p[key])}
              aria-label=${`1/${16 >> i} duration weight`} style="${range};accent-color:var(--accent)"
              @input=${(event: Event) => change({ [key]: (event.target as HTMLInputElement).valueAsNumber })} />
          </label>`,
          )}
        </div>
      </div>
    </div>
  `
}
