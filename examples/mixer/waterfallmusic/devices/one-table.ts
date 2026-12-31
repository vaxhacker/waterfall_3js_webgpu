import { html, svg, nothing } from 'lit'
import { buildTable, settingsFor, wavePeriod } from '@waterfallmusic/sdk/devices/one-engine'
import { toneRate } from '@waterfallmusic/sdk/devices/one-tones'
import type { WaveAudio } from '@waterfallmusic/sdk/devices/one-model'
import type { Patch } from '@waterfallmusic/sdk/devices/types'

// Use the same full-band cycles and interpolation as the reader. Changing
// Position, a performance control or the display perspective never resamples.
function traces(audio: WaveAudio, p: Patch) {
  const { table, usable } = buildTable(audio, toneRate, settingsFor(p))
  const path = (frame: number, flat = false) => {
    const j = Math.min(30, Math.floor(frame)),
      mix = frame - j
    const values = Array.from({ length: 129 }, (_, n) => {
      const i = j * wavePeriod + ((n * (wavePeriod / 128)) % wavePeriod)
      return table[i]! * (1 - mix) + table[i + wavePeriod]! * mix
    })
    const scale = (flat ? 48 : 21) / Math.max(0.001, ...values.map(Math.abs))
    return values.map((v, i) => (i ? 'L' : 'M') + i * 2 + ' ' + (-v * scale).toFixed(2)).join('')
  }
  return { usable, path, stack: Array.from({ length: 32 }, (_, f) => path(f)) }
}
const cache = new WeakMap<WaveAudio, { key: string; data: ReturnType<typeof traces> }>()
const transform = (f: number) => 'translate(' + (5 + f * 2.6) + ' ' + (98 - 2.4 * f) + ')'
export function tableDisplay(
  audio: WaveAudio | undefined,
  p: Patch,
  flat: boolean,
  view: () => void,
  set: (v: number) => void,
) {
  const key = [p.root, p.tune, p.snap, p.start, p.end, p.reverse].join('/')
  let entry = audio && cache.get(audio)
  if (audio && entry?.key !== key) {
    entry = { key, data: traces(audio, p) }
    cache.set(audio, entry)
  }
  const data = entry?.data,
    frame = p.position! * 0.31,
    at = Math.round(frame)
  const modulated =
    p.motion ||
    (p.modAmount &&
      [1, 2, 3, 4, 5, 6].some(
        n => p['route' + n + 'Source'] && p['route' + n + 'Target'] === 2 && p['route' + n + 'Depth'],
      ))
  const drag = (e: PointerEvent) => {
    const el = e.currentTarget as HTMLElement
    if (e.type === 'pointerdown' && e.button === 0) {
      el.setPointerCapture(e.pointerId)
      el.focus({ preventScroll: true })
    }
    if (!el.hasPointerCapture(e.pointerId)) return
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height) return
    set(
      flat ? (100 * (e.clientX - r.x)) / r.width : ((98 - (124 * (e.clientY - r.y)) / r.height) * 100) / 74.4,
    )
  }
  const move = (event: KeyboardEvent) => {
    const v = (
      {
        ArrowUp: at + 1,
        ArrowRight: at + 1,
        ArrowLeft: at - 1,
        ArrowDown: at - 1,
        Home: 0,
        End: 31,
      } as Record<string, number>
    )[event.key]
    if (v !== undefined) {
      event.preventDefault()
      event.stopPropagation()
      set((v * 100) / 31)
    }
  }
  return html`<div class="ow-screen ow-cycle">
    <div class="ow-caption">
     <span>Wavetable</span>
     <span class="ow-frame">${modulated ? 'Base ' : ''}${data?.usable ? at + 1 + '/32' : '—'}</span>
     ${modulated ? html`<b title="Motion or a modulation route can move playback away from this base frame">MOD</b>` : nothing}
     <button type="button" class="perspective" aria-label="Show single cycle" aria-pressed=${flat} @click=${view}>${flat ? '2D' : '3D'}</button>
    </div>
    <div id="cycle" class="ow-trace" role="slider" tabindex="0" aria-label="Wavetable frame" aria-valuemin="1" aria-valuemax="32"
     title=${flat ? 'Drag across to scan the table' : 'Drag vertically to scan the table'} aria-valuenow=${at + 1} aria-orientation=${flat ? 'horizontal' : 'vertical'}
     style=${flat ? 'cursor:ew-resize' : 'cursor:ns-resize'} @pointerdown=${drag} @pointermove=${drag} @keydown=${move}>
      ${
        data?.usable
          ? html`<svg viewBox="0 0 350 124" preserveAspectRatio="none" aria-hidden="true">
        ${
          flat
            ? nothing
            : data.stack.map((_, k) => {
                const n = 31 - k
                return svg`<path transform=${transform(n)} d=${data.stack[n]} stroke="#6bdae9" stroke-width=".85" stroke-opacity=${0.32 + (0.46 * k) / 31} vector-effect="non-scaling-stroke" fill="none"/>`
              })
        }
        <g transform=${flat ? 'translate(4 62) scale(1.33 1)' : transform(frame)}>
         <path class="focus-wave" d=${data.path(frame, flat)} stroke="#101822" stroke-width="4" vector-effect="non-scaling-stroke" fill="none"/>
         <path d=${data.path(frame, flat)} stroke="#ffca60" stroke-width="2.1" vector-effect="non-scaling-stroke" fill="none"/>
        </g></svg>`
          : html`<span class="ow-empty">${audio ? 'No usable cycle · sample playback' : '—'}</span>`
      }
    </div>
   </div>`
}
