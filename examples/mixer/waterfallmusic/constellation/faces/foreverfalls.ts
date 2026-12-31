import { keyButton } from '@waterfallmusic/sdk/choice'
import { html, svg } from 'lit'
import { Directive, directive } from 'lit/directive.js'
import { liftShape, liftWindow } from '@waterfallmusic/sdk/constellation/foreverfalls'
import type { Draw } from '@waterfallmusic/sdk/constellation/faces/types'

// Each mounted face integrates the previous rate to the instant of an
// edit. Holding or reversing the sweep must not rewind its history.
const sweep = directive(
  class extends Directive {
    private previous: number | undefined
    private speed = 0
    private turns = 0
    render(state: Parameters<Draw>[0]) {
      const { patch: p, tick, tempo = 120, barSteps = 16 } = state
      const { interval } = liftShape(p)
      const speed = interval ? (15 * p.rate!) / (tempo * (p.voices ? 10 : 2) * interval) : 0
      if (this.previous === undefined || state.running === false) this.turns = tick * speed
      else {
        const elapsed = tick - this.previous
        this.turns += this.speed * (elapsed < 0 ? elapsed + barSteps : elapsed)
      }
      this.previous = tick
      this.speed = speed
      return ramps(state, this.turns)
    }
  },
)
export const face: Draw = state => html`${sweep(state)}`
function ramps({ patch: p, change }: Parameters<Draw>[0], turns: number) {
  const count = p.voices ? 10 : 2
  const { interval, dropoff } = liftShape(p)
  const direction = !p.rate || !interval ? 'HOLD' : p.rate > 0 ? 'RISE' : 'FALL'
  const color = ['#ffbd68', '#80ecdb']
  return html`<div style="background:#14232a;border:1px solid #556261;border-radius:5px;overflow:hidden">
    <header style="display:flex;justify-content:space-between;gap:8px;align-items:center;padding:10px 14px;background:#253138;color:#ffcf8f;font:600 12px monospace">
      <span style="letter-spacing:.2em">${direction}</span><span>${interval ? Math.abs(p.rate!) : 0} ST/S</span>
    </header>
    <svg role="img" aria-label=${`${count} pitch ramps with fading handoffs`} viewBox="0 0 568 174" width="100%" style="display:block">
      <path fill="#101e24" d="M0 166L568 10V174H0Z"/>
      ${Array.from({ length: 25 }, (_, i) => {
        const x = 34 + i * 20.8
        const y = 147 - i * 5
        return svg`<path d=${'M' + x + ' ' + y + 'v-5h20.8v' + (30 + i * 5)} fill="#25343a" stroke="#3e5559" stroke-width=".7"/>
          <path d=${'M' + x + ' ' + (y - 5) + 'h20.8'} fill="none" stroke="#97bfb7" stroke-width="1.5"/>
          <path d=${'M' + x + ' 9v5'} stroke="#9fbbb9" opacity=${i % 6 ? 0.35 : 1}/>`
      })}
      ${Array.from({ length: count }, (_, i) => {
        const ink = color[i % 2]!
        const phase = 0.25 + turns + i / count
        const t = phase - Math.floor(phase)
        const power = p.voices ? liftWindow(t, dropoff) : Math.sin(Math.PI * t) ** (0.75 + dropoff / 32)
        const x = 34 + 499 * t
        const y = 130 - 120 * t
        return svg`<g fill=${ink} transform=${'translate(' + x + ' ' + y + ')'}>
          <path d="M0 0V165" stroke=${ink} opacity=".45" stroke-dasharray="3 3"/>
          <circle r="20" opacity=${0.15 * power}/><circle r="12" opacity=${0.36 * power}/>
          <circle r="7" stroke=${ink} fill-opacity=${power} stroke-width="2"/>
          <circle r="2.3" fill="#fff" opacity=${power}/>
        </g>`
      })}
      <text x="26" y="44" fill="#f4ddb7" font-size="19" font-family="monospace" letter-spacing="2">F ∞</text>
      <path d="M23 52h68" stroke="#ffbd68"/>
      <text x="539" y="148" text-anchor="end" fill="#d0e6df" font-size="16" font-family="monospace">${interval} ST</text>
    </svg>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:8px;border-top:1px solid #475455">
      ${['Fall', 'Hold', 'Rise'].map((name, i) =>
        keyButton(
          html,
          {
            label: name,
            disabled: !interval,
            pressed: Math.sign(interval ? p.rate! : 0) === i - 1,
            style: 'min-height:40px',
          },
          name,
          () => change({ rate: (i - 1) * (Math.abs(p.rate!) || 3) }),
        ),
      )}
    </div>
  </div>`
}
