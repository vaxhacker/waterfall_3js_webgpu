import { html, svg } from 'lit'
import { Directive, directive } from 'lit/directive.js'
import type { Patch } from '@waterfallmusic/sdk/constellation/types'
import type { Draw } from '@waterfallmusic/sdk/constellation/faces/types'

/** How far the two heads have come. The sound keeps its place when a dial
 * turns, so this adds up the way since the last picture. */
const heads = directive(
  class extends Directive {
    private turns = 0
    private tick = 0
    /** Turns per sixteenth note since the last picture. */
    private speed: number | undefined
    render(p: Patch, tick: number, tempo: number) {
      const speed = p.interval ? ((15 / tempo) * p.rate!) / (2 * p.interval) : 0
      if (!tick) this.turns = 0
      else this.turns += Math.max(0, tick - this.tick) * (this.speed ?? speed)
      this.tick = tick
      this.speed = speed
      return ['#ffbd68', '#80ecdb'].map((ink, i) => {
        const phase = 0.25 + this.turns + i * 0.5
        const t = phase - Math.floor(phase)
        const power = Math.sin(Math.PI * t) ** (0.75 + p.dropoff! / 32)
        const x = 34 + 499 * t
        const y = 130 - 120 * t
        return svg`<g fill=${ink} transform=${'translate(' + x + ' ' + y + ')'}>
          <path d="M0 0V165" stroke=${ink} opacity=".45" stroke-dasharray="3 3"/>
          <circle r="20" opacity=${0.15 * power}/><circle r="12" opacity=${0.36 * power}/>
          <circle r="7" stroke=${ink} fill-opacity=${power} stroke-width="2"/>
          <circle r="2.3" fill="#fff" opacity=${power}/>
        </g>`
      })
    }
  },
)

export const face: Draw = ({ patch: p, tick, change, tempo = 120 }) => {
  const direction = !p.rate || !p.interval ? 'HOLD' : p.rate > 0 ? 'RISE' : 'FALL'
  return html`<div style="background:#14232a;border:1px solid #556261;border-radius:5px;overflow:hidden">
    <header style="display:flex;justify-content:space-between;gap:8px;align-items:center;padding:10px 14px;background:#253138;color:#ffcf8f;font:600 12px monospace">
      <span style="letter-spacing:.2em">${direction}</span><span>${Math.abs(p.rate!)} ST/S</span>
    </header>
    <svg role="img" aria-label="Two pitch ramps with fading handoffs" viewBox="0 0 568 174" width="100%" style="display:block">
      <path fill="#101e24" d="M0 166L568 10V174H0Z"/>
      ${Array.from({ length: 25 }, (_, i) => {
        const x = 34 + i * 20.8
        const y = 147 - i * 5
        return svg`<path d=${'M' + x + ' ' + y + 'v-5h20.8v' + (30 + i * 5)} fill="#25343a" stroke="#3e5559" stroke-width=".7"/>
          <path d=${'M' + x + ' ' + (y - 5) + 'h20.8'} fill="none" stroke="#97bfb7" stroke-width="1.5"/>
          <path d=${'M' + x + ' 9v5'} stroke="#9fbbb9" opacity=${i % 6 ? 0.35 : 1}/>`
      })}
      ${heads(p, tick, tempo)}
      <text x="26" y="44" fill="#f4ddb7" font-size="19" font-family="monospace" letter-spacing="2">F ∞</text>
      <path d="M23 52h68" stroke="#ffbd68"/>
      <text x="539" y="148" text-anchor="end" fill="#d0e6df" font-size="16" font-family="monospace">${p.interval} ST</text>
    </svg>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:8px;border-top:1px solid #475455">
      ${['Fall', 'Hold', 'Rise'].map(
        (name, i) => html`<button type="button" style="min-height:40px"
        aria-pressed=${Math.sign(p.rate!) === i - 1}
        @click=${() => change({ rate: (i - 1) * (Math.abs(p.rate!) || 3) })}>${name}</button>`,
      )}
    </div>
  </div>`
}
