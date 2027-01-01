import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { callAt, flock, sensor, sensors } from '@waterfallmusic/sdk/constellation/murmur'
import type { Draw } from '@waterfallmusic/sdk/constellation/faces/types'

const bound = (value: number) => Math.round(Math.max(0, Math.min(100, value)))
const routes = [
  ['pitch', 'Pitch'],
  ['pan', 'Stereo'],
  ['accent', 'Emphasis'],
] as const

export const face: Draw = ({ patch: p, readPatch = () => p, tick, change }) => {
  const position = Math.max(0, tick)
  const birds = flock(p, position)
  const fraction = position % 1
  const calls = birds.map((_, i) => callAt(p, i, position))
  const nestX = 80 + (0.35 + p.homeX! * 0.013) * 160
  const nestY = 8 + (0.78 - p.homeY! * 0.0056) * 160
  const place = (e: MouseEvent) => {
    if (e.detail === 0) {
      change({ homeX: 50, homeY: 50 })
      return
    }
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    change({
      homeX: bound((((e.clientX - rect.left) / rect.width) * 480 - 136) / 2.08),
      homeY: bound((132.8 - ((e.clientY - rect.top) / rect.height) * 176) / 0.896),
    })
  }
  const move = (e: KeyboardEvent) => {
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const dy = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')
    if (!dx && !dy) return
    e.preventDefault()
    e.stopPropagation()
    const now = readPatch()
    change({ homeX: bound(now.homeX! + dx * 5), homeY: bound(now.homeY! + dy * 5) })
  }
  return html`<section style="background:#20262d;border:1px solid #465259;border-radius:9px;overflow:hidden;color:#f2f3f4">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;padding:6px 9px;flex-wrap:wrap">
      <span style="font:600 11px monospace;letter-spacing:1px;color:#ffb08d">FLOCK · ${birds.length}</span>
      <span style="font:11px monospace">${calls.filter(Boolean).length} calling</span>
      <button type="button" style="min-height:32px" title="Next formation"
        @click=${() => change({ seed: (readPatch().seed! + 1) % 1000 })}>New flock · ${p.seed}</button>
    </div>
    <button type="button" aria-label="Nest position. Across ${p.homeX} percent, height ${p.homeY} percent"
      aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Enter"
      style="padding:0;border:0;display:block;width:100%;cursor:crosshair;line-height:0;overflow:hidden;border-radius:0"
      @click=${place} @keydown=${focusedKey(move)}>
      <svg viewBox="0 0 480 176" style="display:block;width:100%;height:auto" aria-hidden="true">
        <defs>
          <linearGradient id="murmurSky" x2="0" y2="1">
            <stop stop-color="#59637b"/><stop offset=".43" stop-color="#b8b3b4"/>
            <stop offset=".81" stop-color="#ffbc93"/><stop offset="1" stop-color="#f48969"/>
          </linearGradient>
        </defs>
        <rect width="480" height="176" fill="url(#murmurSky)"/>
        <circle cx="386" cy="105" r="35" fill="#ffe8b9" opacity=".29"/>
        <circle cx="386" cy="105" r="26" fill="#fff3cf"/>
        <path d="M0 129 Q23 122 49 128 T107 134 Q159 118 224 141 Q288 111 311 119 T378 127 Q429 100 480 118 V176 H0 Z" fill="#515268" opacity=".43"/>
        <path d="M0 118 Q32 127 71 142 T160 156 Q204 144 245 151 T331 143 T413 140 L480 115 V176 H0 Z" fill="#453f53" opacity=".67"/>
        <path d="M0 141 L36 148 L62 159 Q169 166 285 161 Q406 167 480 138 V176 H0 Z" fill="#242d39"/>
        <g fill="none" transform=${`translate(${nestX} ${nestY})`}>
          ${['#392d38', '#fff8ea'].map(
            (stroke, i) => svg`<g stroke=${stroke} stroke-width=${i ? 1.5 : 3.5}>
            <circle r="9"/><path d="M-15 0 H-5 M5 0 H15 M0 -15 V-5 M0 5 V15"/>
          </g>`,
          )}
        </g>
        <g opacity=".6" stroke="#ffe6c4" stroke-dasharray="4 4" fill="none">
          <circle cx=${80 + birds[0]!.x * 160} cy=${8 + birds[0]!.y * 160} r=${(0.07 + p.sight! * 0.0054) * 160}/>
        </g>
        ${birds.map((bird, i) => {
          const x = 80 + (bird.x + fraction * bird.vx) * 160
          const y = 8 + (bird.y + fraction * bird.vy) * 160
          const wing = -3 + 3.5 * Math.sin(position * 2.3 + i * 7)
          return svg`<g transform=${`translate(${x} ${y})`}>
            ${calls[i] ? svg`<circle r=${5 + fraction * 7} fill="#ff954f" fill-opacity=".28" stroke="#fff3cb" opacity=${1 - fraction * 0.7}/>` : ''}
            <g transform=${`rotate(${bird.vy * Math.sign(bird.vx) * 420}) scale(${bird.vx < 0 ? -1 : 1} 1)`}>
              <path d=${`M-9 ${wing - 1} Q-3 ${wing} 0 0 Q4 ${wing - 2} 8 ${wing} L3 .3 L5 1 L1 1.3 L-2 3 L-1 1 Z`}
                fill=${calls[i] ? '#8b331e' : '#182330'}/>
            </g>
          </g>`
        })}
        <g stroke="#eeece1" opacity=".8">${Array.from(
          { length: 33 },
          (_, i) => svg`<path d=${`M${80 + i * 10} 175 v${i % 4 ? -3 : -6}`}/>`,
        )}</g>
        <rect x=${79 + (position % 128) * 2.5} y="165" width="3" height="10" fill="#ff9e75"/>
      </svg>
    </button>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:space-between;padding:6px 8px">
      <span style="font-size:11px;color:#d9dfe2">Nest · ${p.homeX}% / ${p.homeY}%</span>
      <div style="display:flex;gap:5px">
        ${['AM', 'FM'].map(
          (
            label,
            i,
          ) => html`<button type="button" style="min-height:32px;color:${p.mode === i ? '#271610' : 'inherit'}"
          aria-pressed=${p.mode === i} @click=${() => change({ mode: i })}>${label}</button>`,
        )}
        <button type="button" style="min-height:32px;color:${p.revert ? '#271610' : 'inherit'}" aria-pressed=${!!p.revert}
          title="Phase reset per syllable"
          @click=${() => change({ revert: readPatch().revert ? 0 : 1 })}>Reset phase</button>
      </div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;padding:0 8px 8px">
      ${routes.map(
        ([
          key,
          label,
        ]) => html`<label style="display:grid;min-width:0;flex:1 1 136px;gap:4px;background:#131a22;border-radius:5px;padding:6px">
        <span style="font:12px system-ui">${label}</span>
        ${choiceMenu(
          html,
          {
            label: label + ' source',
            style:
              'width:100%;min-height:36px;color:#f3f4f5;background:#2d3640;border:1px solid #52606b;border-radius:4px;font:12px system-ui',
            choices: sensors,
          },
          p[key]!,
          n => change({ [key]: n }),
        )}
        <svg viewBox="0 0 140 20" width="100%" height="22" preserveAspectRatio="none" aria-hidden="true">
          ${birds.map((b, i) => {
            const h = 1 + 18 * sensor(b, p[key]!, birds.length)
            return svg`<rect x=${(i * 140) / birds.length} y=${20 - h} width=${140 / birds.length - 1}
              height=${h} fill=${calls[i] ? '#ffac80' : '#80909f'}/>`
          })}
        </svg>
      </label>`,
      )}
    </div>
  </section>`
}
