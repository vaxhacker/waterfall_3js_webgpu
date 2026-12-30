import { html, svg } from 'lit'
import { bodies, orbit, period } from '@waterfallsim/studio/scene/constellation/spincycle'
import type { Draw } from '@waterfallsim/studio/ui/constellation/types'

export const face: Draw = ({ patch: p, tick, tempo, targets }) => {
  const { steps, hours } = period(p)
  const color = ['#ffd17c', '#adf0d8', '#ff9981', '#adbdf8']
  const points = Array.from({ length: 161 }, (_, i) =>
    [152 + i * 2.55, 114 - orbit(p, (i * Math.abs(steps)) / 160, 0) * 89].join(','),
  ).join(' ')
  const angle = Math.PI * 2 * (tick / steps + p.phase! / 360)
  const sec = (Math.abs(steps) * 15) / (tempo || 120)
  return html`<div style="background:radial-gradient(ellipse at 14% 32%,#304556,#101929 68%);padding:10px;border-radius:5px;color:#f6d599;font:12px ui-monospace,monospace">
    <div style="display:flex;gap:6px 15px;justify-content:space-between;flex-wrap:wrap">
      <strong>${bodies[p.body!]![0]} · ${p.motion ? 'Orbit' : 'Spin'}</strong>
      <span>${hours.toFixed(1)} h &nbsp; / &nbsp; ${sec.toPrecision(4)} s</span>
    </div>
    <svg viewBox="0 0 570 145" style="width:100%;display:block" role="img" aria-label="Orbital position and warped cycle">
      ${[22, 36, 50, 64].map(r => svg`<circle cx="72" cy="72" r=${r} stroke="#87b1bf" opacity=".45" fill="none"/>`)}
      ${Array.from({ length: 36 }, (_, i) => svg`<path d="M72 8v${i % 3 ? 4 : 9}" transform="rotate(${i * 10} 72 72)" stroke="#f7d597" opacity=".7"/>`)}
      <circle cx="72" cy="72" r="10" fill="#ffc674"/>
      <g transform="rotate(${(angle * 180) / Math.PI} 72 72)"><path d="M72 72V22" stroke="#ffe5b1"/><circle cx="72" cy="22" r="6" fill="#a9f6dc"/></g>
      ${Array.from({ length: 9 }, (_, i) => svg`<path d="M${152 + i * 51} 16v109" stroke="#526373" opacity=".6"/>`)}
      <path d="M152 25H560M152 69H560M152 114H560" stroke="#526373"/>
      <polyline points=${points} stroke="#99e3c9" stroke-width="3" fill="none"/>
      <circle cx=${152 + 408 * (tick / Math.abs(steps) - Math.floor(tick / Math.abs(steps)))} cy=${114 - 89 * orbit(p, tick, 0)} r="6" fill="#ffcf77"/>
    </svg>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">
      ${targets.map(
        (
          t,
          i,
        ) => html`<div title=${t.name} style="padding:6px 4px;min-width:0;background:#080f1b;color:${color[i % 4]};text-align:center;border-top:1px solid #566173">
        ${String.fromCharCode(65 + i)} ${Math.round(orbit(p, tick, i) * 100)}%
        <div style="height:4px;width:${orbit(p, tick, i) * 100}%;background:currentColor;margin-top:5px"></div></div>`,
      )}
    </div>
  </div>`
}
