import { clamp, db, type FourMeter } from '@waterfallmusic/sdk/four-model'

// A wider scale near full level. The face, needle and peak marks all use this calibration.
const ticks = [-54, -36, -24, -18, -12, -9, -6, -3, 0]
const sweep = (index: number) => -40 + 10 * index
export function meterPosition(level: number) {
  const d = db(level)
  let i = 1
  while (i < ticks.length - 1 && d > ticks[i]!) i++
  return i - 1 + clamp((d - ticks[i - 1]!) / (ticks[i]! - ticks[i - 1]!), 0, 1)
}
const point = (index: number, radius: number) => {
  const a = (sweep(index) * Math.PI) / 180
  return [118 + radius * Math.sin(a), 150 - radius * Math.cos(a)]
}
function meter(side: string) {
  const scale = ticks
    .map((tick, i) => {
      const [x, y] = point(i, 137)
      return `<g fill="${tick >= -6 ? '#ae351f' : '#252a2c'}">
      <text class="${i % 2 ? 'minor' : 'major'}" x="${x}" y="${y}" dy="4" text-anchor="middle">${tick}</text>
      <path d="M${point(i, 115)}L${point(i, 126)}" stroke="${tick >= -6 ? '#ae351f' : '#252a2c'}" stroke-width="1.6"/>
      ${i ? `<path d="M${point(i - 0.5, 115)}L${point(i - 0.5, 121)}" stroke="#42362c"/>` : ''}
    </g>`
    })
    .join('')
  return `<div class="dialMeter" role="img" aria-label="${side === 'L' ? 'Left' : 'Right'} RMS and peak level in dBFS">
    <svg viewBox="0 0 236 83" aria-hidden="true" font-family="Arial" font-size="13" font-weight="bold">
      <path d="M${point(0, 115)}A115 115 0 0 1 ${point(8, 115)}" stroke="#272929" stroke-width="2" fill="none"/>
      <path d="M${point(6, 117)}A117 117 0 0 1 ${point(8, 117)}" stroke="#d64328" stroke-width="6" fill="none"/>
      ${scale}
      <text x="11" y="76" font-size="18" fill="#372f29">${side}</text>
      <text x="225" y="76" text-anchor="end" font-size="11" fill="#614c37">RMS</text>
      <path d="M96 83Q118 73 140 83" fill="#473c32" opacity=".68"/>
      <path id="needle${side}" d="M117 150L117.4 19H118.6L119 150Z" fill="#141419" transform="rotate(-40 118 150)"/>
    </svg>
    <div class="peakLine"><i id="peak${side}"></i><b id="hold${side}" hidden></b></div>
  </div>`
}
export const meterPair = meter('L') + meter('R')
const nice = (v: number) => (v < -85 ? '−∞' : v.toFixed(1))
const reduction = (v: number) => (v < 0.05 ? '0.0' : '−' + v.toFixed(1)) + ' dB'
function text(field: HTMLElement, next: string) {
  if (field.textContent !== next) field.textContent = next
}

/** Keep the dial artwork static. Only write changed readings. */
export function stereoMeters(el: (id: string) => HTMLElement) {
  const level = el('level'),
    bp = el('bp'),
    sp = el('sp'),
    tp = el('tp')
  const channels = ['L', 'R'].map(side => ({
    needle: el('needle' + side),
    peak: el('peak' + side),
    mark: el('hold' + side),
    held: 0,
    until: 0,
    angle: -40,
    width: 0,
    at: 0,
  }))
  let last = 0
  let previous: FourMeter | undefined
  function reset() {
    previous = undefined
    for (const ch of channels) ch.held = ch.until = 0
  }
  function draw(t: number, met: FourMeter) {
    let falling = false
    for (const [k, ch] of channels.entries()) {
      if (t > ch.until) ch.held *= 10 ** ((-24 * Math.min(t - last, t - ch.until)) / 20000)
      if (met.peak[k]! > ch.held) {
        ch.held = met.peak[k]!
        ch.until = t + 1500
      }
      const angle = Math.round(sweep(meterPosition(met.rms[k]!)) * 10) / 10
      const width = Math.round((1000 * meterPosition(met.peak[k]!)) / 8) / 1000
      const at = Math.round((1000 * meterPosition(ch.held)) / 8) / 10
      if (at > 0 && ch.held > met.peak[k]!) falling = true
      if (ch.angle !== angle) {
        ch.needle.setAttribute('transform', 'rotate(' + angle + ' 118 150)')
        ch.angle = angle
      }
      if (ch.width !== width) {
        ch.peak.style.transform = 'scaleX(' + (1 - width) + ')'
        ch.width = width
      }
      if (ch.at !== at) {
        ch.mark.style.left = at + '%'
        ch.mark.hidden = !at
        ch.at = at
      }
    }
    last = t
    if (met === previous) return falling
    previous = met
    text(level, nice(db(Math.max(...met.rms))) + ' RMS · ' + nice(db(Math.max(...met.peak))) + ' peak')
    text(bp, 'Parallel ' + reduction(met.parallel))
    text(sp, 'Limiter ' + reduction(met.limit))
    text(tp, 'True peak ' + nice(db(met.tp)) + ' dBTP')
    return falling
  }
  return { draw, reset }
}
