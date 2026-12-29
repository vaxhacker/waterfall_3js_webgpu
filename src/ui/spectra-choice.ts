import { html, svg } from 'lit'
import type { MeterId } from '@waterfallsim/studio/scene/mixer'
import { sourceIcon } from '@waterfallsim/studio/ui/app-activity'
import { paletteKey, type SpectraPalette, type SpectraView } from '@waterfallsim/studio/ui/spectra-plot'

// The menu diagrams are fixed examples of each projection. The trace
// remains the only live spectrum and keeps its selected reader throughout.
const shapes: Record<SpectraView, readonly [string, string]> = {
  Waterfall: ['M4 2h25l4 7-27 1Z M6 10v6m27-7v5M10 11v8M16 10v7M29 10v9', 'M6 5h24M8 7h13M12 11v7M20 11v9M23 11v4M31 10v8'],
  Curtains: ['M3 6l8-3 7 3 8-4 9 4M3 6v11m4-12v10m4-11v14m4-13v9m4-8v12m4-14v12m4-13v16m4-15v9m4-7v11', 'M4 18l8-3 7 3 8-4 8 3'],
  Ridges: ['M2 14l6-4 5 2 5-7 7 8 5-4 5 4M2 18l6-5 5 3 5-6 7 7 5-3 5 3', 'M2 9l6-3 5 1 5-5 7 6 5-3 5 4'],
  Spectrogram: ['M2 5h18m4 0h8M5 9h29M2 13h9m3 0h11m4 0h6M9 17h26', 'M5 3h8M2 7h9m7 0h7M2 11h30M6 15h13m7 0h9'],
  Spectrum: ['M2 18l5-7 4 2 4-9 4 10 4-4 3 4 3-3 6 7', 'M2 15l5-7 4 3 5 6 4-11 5 4 6 5 4-2'],
  'Stereo bands': ['M3 9V4m4 5V2m4 7V6m4 3V4m4 5V1m4 8V6m4 3V5m4 4V7m4 2V6', 'M3 12v3m4-3v4m4-4v6m4-6v4m4-4v2m4-2v7m4-7v4m4-4v6m4-6v2'],
  Sunburst: ['M20 11l3-3-1-4 3 3 5-2-1 4 4 1-6 2 3 4-6-1-2 3Z', 'M17 11l-4-6-1 5-6-3 4 4-4 2 5 1-1 3 5-3Z'],
  Waveform: ['M1 11h3l2-5 2 10 2-13 3 16 2-14 2 11 2-9 3 6 3-3h9', 'M1 10h8l3-3 2 6 3-6 2 10 3-15 2 14 2-10 3 7 2-3h5'],
  'Mid / Side': ['M1 6h3l2-3 2 6 2-7 2 8 2-7 3 5 2-3 3 1 3-2 3 2h7', 'M1 15h10l2-2 3 4 3-5 3 6 2-4 3 1h8'],
  'Stereo field': ['M18 2 8 11l10 8 11-8Z', 'M18 2c-7 7 6 13 0 17-4-6-4-6-1-12l4 7-6-1 2-8'],
  'Level history': ['M2 13l4-5 5 2 4-7 6 6 6-2 8 6', 'M2 17l4-2 5 1 4-5 6 4 6-3 8 5'],
  Levels: ['M2 6h24m4-3v6', 'M2 15h18m5-3v6'],
  Loudness: ['M2 17l5-2 3-5 3 3 4-10 4 7 5-2 4 6 5-3', 'M2 15Q10 14 16 10T35 12'],
}

export function choiceIcon(label: string, value: string) {
  if (label === 'Source') return sourceIcon(value as MeterId)
  if (label === 'Palette') {
    return html`<i aria-hidden="true" class="ramp" style=${`background:linear-gradient(90deg,${paletteKey(value as SpectraPalette)})`}></i>`
  }
  const [left, right] = shapes[value as SpectraView]
  return svg`<svg class="plot-key" aria-hidden="true" viewBox="0 0 37 21" fill="none" stroke-width="1.5"
    stroke-linejoin="round" stroke-linecap="round">
    <path d=${left} stroke="var(--left)"/><path d=${right} stroke="var(--right)"/>
  </svg>`
}
