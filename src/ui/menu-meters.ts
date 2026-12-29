import { html, type LitElement } from 'lit'
import { peakReader } from '@waterfallsim/sdk/audio/nodes'
import { anySolo, type MeterId } from '@waterfallsim/studio/scene/mixer'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { sourceStatus } from '@waterfallsim/studio/ui/app-activity'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

export type MenuAudio = Pick<FallsAudio, 'scopeTap' | 'state'>
export const menuMeter = (id: MeterId) =>
  html`<span aria-hidden="true" class="menu-meter" data-meter=${id}></span>`

const extent = (level: number) => Math.min(100, Math.max(0, Math.round(25 + 8 * Math.log10(level)) * 4))
type Reading = ReturnType<typeof peakReader> & { tap: AudioNode; left: number; right: number }

/** One slow, visibility-gated refresh for the open menu. Read the existing
 * dry taps directly. No FFT, settings writes, audio start or output route.
 * References are local to this menu and released with the visible list. */
export class MenuMeters {
  private readonly clock: VisibleMeter
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  // Multiple app rows may monitor one strip. Keep each tap stable across refreshes.
  private readonly readings = new Map<MeterId, Reading>()
  private rows = new Set<HTMLElement>()
  private next = 0

  constructor(
    private readonly host: LitElement & {settings?: Settings},
    private readonly audio: () => MenuAudio | undefined,
  ) {
    this.clock = new VisibleMeter(host, 110, () => !this.reduced.matches && this.audio()?.state === 'running',
      () => this.update(), () => this.clear())
    host.addController({
      hostConnected: () => this.reduced.addEventListener('change', this.wake),
      hostDisconnected: () => {
        this.reduced.removeEventListener('change', this.wake)
        cancelAnimationFrame(this.next)
      },
    })
  }

  // A native select opens after the initiating keyboard or pointer event.
  readonly wake = () => {
    cancelAnimationFrame(this.next)
    this.next = requestAnimationFrame(() => this.clock.hostUpdated())
  }

  private reset(row: HTMLElement) {
    row.style.removeProperty('--l')
    row.style.removeProperty('--r')
  }
  private clear() {
    for (const reader of this.readings.values()) reader.disconnect()
    for (const row of this.rows) this.reset(row)
    this.readings.clear()
    this.rows.clear()
  }
  private update() {
    this.clock.hostUpdated()
    const audio = this.audio()
    if (audio?.state !== 'running' || this.reduced.matches) return
    const s = this.host.settings
    const solo = s && anySolo(s)
    const seen = new Set<MeterId>()
    const next = new Set<HTMLElement>()
    for (const el of this.host.renderRoot.querySelectorAll<HTMLElement>('[data-meter]')) {
      const id = el.dataset.meter as MeterId
      let reading = this.readings.get(id)
      if (!seen.has(id)) {
        if (sourceStatus(s, id, solo)) continue
        const tap = audio.scopeTap(id)
        if (!tap) continue
        if (reading?.tap !== tap) {
          reading?.disconnect()
          reading = { ...peakReader(tap.context, tap), tap, left: 0, right: 0 }
          this.readings.set(id, reading)
        }
        const [l, r] = reading.peaks()
        reading.left = Math.max(extent(l), reading.left - 12)
        reading.right = Math.max(extent(r), reading.right - 12)
        seen.add(id)
      }
      if (!reading) continue
      next.add(el)
      // An analyser may yield silence until its first complete block.
      // Leave an idle row at the CSS default until there is a level.
      const left = reading.left + '%', right = reading.right + '%'
      if ((el.style.getPropertyValue('--l') || '0%') !== left) el.style.setProperty('--l', left)
      if ((el.style.getPropertyValue('--r') || '0%') !== right) el.style.setProperty('--r', right)
    }
    for (const [id, reading] of this.readings) if (!seen.has(id)) {
      reading.disconnect()
      this.readings.delete(id)
    }
    for (const row of this.rows) if (!next.has(row)) this.reset(row)
    this.rows = next
  }
}
