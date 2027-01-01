import { html } from 'lit'
import previews from './field-previews.json'

// The list and the idle transport share the same 128 measured peak pairs.
// Opening the picker never fetches a recording or starts an audio context.
export function recordingTrace(file: string) {
  const bins = atob(previews[file as keyof typeof previews])
  const peaks = new Float32Array(bins.length * 2)
  for (let i = 0; i < bins.length; i++) {
    const value = bins.charCodeAt(i) / 255
    peaks[2*i] = -value
    peaks[2*i+1] = value
  }
  return waveform(peaks, 'preview')
}

export function waveform(peaks: Float32Array, style = 'trace') {
  const width = peaks.length / 2
  const y = (i: number) => Math.round(50 - 50 * (peaks[i] ?? 0))
  let path = 'M0 50'
  for (let i = 0; i < width; i++) path += `L${i} ${y(i * 2 + 1)}`
  for (let i = width - 1; i >= 0; i--) path += `L${i} ${y(i * 2)}`
  return html`<svg class=${style} viewBox=${`0 0 ${width} 100`} preserveAspectRatio="none" aria-hidden="true">
    <path fill="currentColor" d=${`${path}Z`}/>
  </svg>`
}
