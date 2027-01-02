import { html, svg, nothing } from 'lit'
import { envelopeTimes, frequency, lfoEnvelope, oscillator, type Channel } from '@waterfallsim/studio/scene/modulation'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { cycleMs, cycleName, cycleTime } from '@waterfallsim/studio/ui/lfo-clock'
import { reading as dialReading } from '@waterfallsim/studio/ui/setting-step'

const ranges = [.1, .25, .5, 1, 2, 5, 10, 20, 50, 100]

/** The centre sample is the routed output. The surrounding cycles project
 * this instant's rate, phase and envelope, even on a feedback connection. */
export function scope(s: Settings, id: Channel, time: number, still: boolean) {
  const hz = frequency(s, id)
  const rate = dialReading(`rate${id}`, hz)
  const ms = cycleMs(`division${id}`, s)
  const cycle = ms === undefined ? '' : ` ${cycleName(s[`division${id}`])} · ${cycleTime(ms)} per cycle.`
  const depth = s[`depth${id}`]
  const scale = ranges.find(range => depth <= range) ?? 100
  const output = (t: number) => oscillator(s, id, t) * depth
  const current = output(time)
  const reading = (current > 0 ? '+' : '') + current.toFixed(1) + '%'
  const span = ['Sine', 'Square', 'Saw', 'Triangle', 'Clock pulse'].includes(s[`shape${id}`]) ? 2 : 6
  const y = (level: number) => 36 - 32 * level / scale
  // Repeat a single period only for a periodic wave at constant depth.
  // Keep sampling both for ADSR and the quarter-cycle edge of Clock pulse.
  const repeat = span === 2 && !s[`envelope${id}`] && s[`shape${id}`] !== 'Clock pulse'
  let d = ''
  let second = ''
  for (let x = 0; x <= (repeat ? 96 : 192); x++) {
    // Seconds per column = cycles shown / (192 × Hz). This keeps the shape the
    // same width when the rate changes. A 1 Hz sine uses 96 columns per second, a
    // 3 Hz sine uses 96 per third of a second.
    const level = x === 96 ? current : output(time + (x - 96) * span / (192 * hz))
    const point = y(level).toFixed(1)
    d += (x ? 'L' : 'M') + x + ' ' + point
    if (repeat && x) second += 'L' + (96 + x) + ' ' + point
  }
  d += second
  const description = `LFO ${id} · ${s[`shape${id}`]} at ${rate}.${cycle} Output ${reading}. ${span} cycles at the current rate. Centre line is now. Vertical range ±${scale}%.`
  return html`<div class="scope" role="img" aria-label=${'LFO ' + id + ' output'} aria-description=${description} data-tip=${description}>
    <div class="readout"><b>${rate}</b><span>${reading}</span></div>
    ${svg`<svg aria-hidden="true" viewBox="0 0 192 72" preserveAspectRatio="none">
      <path class="ticks" d="M0 36H192M96 0V72"/>
      <path class="shine" d=${d}/>
      <path class="trace" d=${d}/>
      ${still ? nothing : svg`<circle cx="96" cy=${y(current)} r="3"/>`}
    </svg>`}
    <div class="scale"><span>±${scale}%</span><i style=${'--level:' + (current / scale) * 50 + '%'}></i><span>${ms === undefined ? span + ' cyc' : cycleTime(ms)}</span></div>
  </div>`
}

export function envelopeScreen(s: Settings, id: Channel, t: number, still: boolean) {
  const { attack, decay, sustain, release, duration, position } = envelopeTimes(s, id, t)
  const x = (seconds: number) => 4 + 160 * seconds / duration
  const y = (value: number) => 32 - 28 * value
  const level = lfoEnvelope(s, id, t)
  const active = s[`envelope${id}`]
  const text = active ? Math.round(level * 100) + '%' : 'Bypass'
  const points = `4,32 ${x(attack)},4 ${x(attack + decay)},${y(sustain)} ${x(duration - release)},${y(sustain)} 164,32`
  return html`<div class="envelope-screen" role="img" aria-label=${'LFO ' + id + ' amplitude envelope'}
      aria-description=${duration.toFixed(2) + ' seconds · ' + text}>
    ${svg`<svg viewBox="0 0 168 36" preserveAspectRatio="none" aria-hidden="true">
      <polygon points=${points} fill="currentColor" opacity=".15"/>
      <polyline class="trace" points=${points}/>
      ${!active || still ? nothing : svg`<path class="ticks" d=${'M' + x(position) + ' 0V36'}/>
        <circle cx=${x(position)} cy=${y(level)} r="2.6"/>`}
    </svg>`}
    <div>${duration.toFixed(2)} s<br>${text}</div>
  </div>`
}
