import { html, nothing, svg } from 'lit'
import { bloomAt, bloomShape } from '@waterfallsim/studio/scene/scripture-delay'
import { scriptureCuts, type ScriptureEchoes } from '@waterfallsim/studio/scene/scripture-design'
import traces from './scripture-peaks.json'

const alphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
const paths = new Map<string, string>()

export function reading(index: number) {
  const cut = scriptureCuts[index]
  if (!cut) throw Error('Unknown SCRIPTURE recording ' + index)
  return cut
}

/** Absolute peaks from the source audio. A square-root scale brings out
 * the quiet starts of words. Use the same scale in the index and player. */
export function overview(index: number, compact = false) {
  const file = reading(index).file
  const key = compact ? file + '-mini' : file
  const step = compact ? 4 : 1
  let d = paths.get(key)
  if (!d) {
    const trace = traces[file as keyof typeof traces]
    d = ''
    for (let i = 0; i < trace.length; i += step) {
      // Each miniature stroke covers four peaks. The maximum keeps a one-bin
      // attack at full height and i + 1.5 puts it halfway between the outer bin
      // centres.
      let y = 1
      for (let j = i; j < i + step; j++) y = Math.max(y, alphabet.indexOf(trace.charAt(j)))
      d += `M${i + (step - 1) / 2} ${-y}V${y}`
    }
    paths.set(key, d)
  }
  return html`<svg viewBox="-.5 -63 176 126" preserveAspectRatio="none" aria-hidden="true">
    <path d=${d} stroke="currentColor" stroke-width=${step * .9}/>
  </svg>`
}

export function delayLength(s: ScriptureEchoes) {
  const shape = bloomShape(s)
  return shape.hold + shape.release
}

export function reply(s: ScriptureEchoes) {
  const shape = bloomShape(s)
  const end = shape.hold + shape.release
  const x = (time: number) => Math.round(540 * time / end)
  const y = (level: number) => 47 - 43 * level
  const curve = `M0 ${y(shape.floor)}L${x(shape.attack)} 4H${x(shape.hold)}L540 47`
  // Hypothetical impulse on the last word, before crossfeed and filtering.
  // Each stem loses the feedback gain and follows the same gate as the audio.
  const taps = (ms: number, side: string) => {
    let d = ''
    let gain = 1
    // Stem n starts at feedback^(n−1). The .014 cutoff (about −37 dB) applies
    // before ducking. With 50% feedback and enough time, 1/64 survives as the
    // seventh stem and 1/128 drops out.
    for (let t = ms / 1000; t < end && gain > .014; t += ms / 1000) {
      d += `M${x(t)} 47V${y(bloomAt(shape, t) * gain).toFixed(1)}`
      gain *= s.audioScriptureFeedback / 100
    }
    return svg`<path class=${side} d=${d} stroke-width="3" stroke="currentColor"/>`
  }
  const mono = s.audioScriptureLeft === s.audioScriptureRight
  const summary = `Echo envelope from the last word. ${s.audioScriptureDuck}% ducking, ${s.audioScriptureAttack} ms bloom, ${s.audioScriptureRelease} ms tail. Lines mark the repeats of a final impulse before filtering and width.`
  return html`<div class="contour" data-tip=${summary}>
    <svg viewBox="0 0 540 48" preserveAspectRatio="none" role="img"
      aria-label=${s.audioScriptureWet ? summary : 'Echoes off'}>
      <path fill="none" d="M0 25H540M135 0V47M270 0V47M405 0V47" stroke="#99c8ec52" stroke-dasharray="2 3"/>
      ${s.audioScriptureWet ? svg`
        <path d=${curve + 'H0Z'} fill="#e8b36024"/>
        ${taps(s.audioScriptureLeft,mono ? 'mono' : 'left')}
        ${mono ? nothing : taps(s.audioScriptureRight,'right')}
        <path d=${curve} stroke="#ffdc95" stroke-width="2" fill="none"/>` : nothing}
    </svg>
    <div class="times">
      ${s.audioScriptureWet ? html`<span>Last word</span>
        ${mono ? html`<span class="mono">L + R · ${Math.round(s.audioScriptureLeft)} ms</span>` : html`
          <span class="left">L · ${Math.round(s.audioScriptureLeft)} ms</span>
          <span class="right">R · ${Math.round(s.audioScriptureRight)} ms</span>`}
        <span>${end.toFixed(2)} s</span>` : html`<span>Echoes off</span>`}
    </div>
  </div>`
}

/** Voice output after pan and echoes, downmixed by the analyser. */
export function scope(canvas: HTMLCanvasElement, samples?: Float32Array, peak = 0) {
  const pen = canvas.getContext('2d')
  if (!pen) return
  const { width, height } = canvas
  pen.clearRect(0, 0, width, height)
  if (!samples) return
  const scale = .5 / Math.max(.25,peak)
  pen.strokeStyle = '#9fead9'
  pen.lineWidth = 1.7
  pen.beginPath()
  for (let x = 0; x < width; x++) {
    let lo = 0, hi = 0
    // Both sides of each column boundary use floor, so each sample belongs to
    // exactly one column even when the widths differ by a sample. Taking both
    // extremes preserves a one-frame spike of either sign.
    const stop = Math.floor((x + 1) * samples.length / width)
    for (let j = Math.floor(x * samples.length / width); j < stop; j++) {
      const sample = samples[j] ?? 0
      lo = Math.min(lo, sample)
      hi = Math.max(hi, sample)
    }
    pen.moveTo(x, (.5 - hi * scale) * height)
    pen.lineTo(x, (.5 - lo * scale) * height)
  }
  pen.stroke()
}
