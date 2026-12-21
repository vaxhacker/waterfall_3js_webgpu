import { html, type LitElement } from 'lit'
import { peakReader } from '../sim/audio-nodes'
import { anySolo, type MeterId } from '../sim/mixer'
import type { Settings } from '../sim/settings'
import type { FallsAudio } from '../sim/sound'
import { sourceStatus } from './app-activity'
import { VisibleMeter } from './visible-meter'

export type MenuAudio = Pick<FallsAudio, 'scopeTap' | 'state'>
export const menuMeter = (id: MeterId) =>
  html`<span aria-hidden="true" class="menu-meter" data-meter=${id}></span>`

const extent = (level: number) => Math.min(100, Math.max(0, Math.round(25 + 8 * Math.log10(level)) * 4))
type Reading = ReturnType<typeof peakReader> & { tap: AudioNode; el: HTMLElement; left: number; right: number }

/** One slow, visibility-gated refresh for the open menu. Read the existing
 * dry taps directly. No FFT, settings writes, audio start or output route.
 * References are local to this menu and released with the visible list. */
export class MenuMeters {
  private readonly clock: VisibleMeter
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  // Multiple app rows may monitor one strip. Keep each tap stable across refreshes.
  private readonly readings = new Map<HTMLElement, Reading>()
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

  private remove(id: HTMLElement, reading: Reading) {
    reading.disconnect()
    reading.el.style.removeProperty('--l')
    reading.el.style.removeProperty('--r')
    this.readings.delete(id)
  }
  private clear() {
    for (const [id, reading] of this.readings) this.remove(id, reading)
  }
  private update() {
    this.clock.hostUpdated()
    const audio = this.audio()
    if (audio?.state !== 'running' || this.reduced.matches) return
    const s = this.host.settings
    const solo = s && anySolo(s)
    const seen = new Set<HTMLElement>()
    for (const el of this.host.renderRoot.querySelectorAll<HTMLElement>('[data-meter]')) {
      const id = el.dataset.meter as MeterId
      if (sourceStatus(s, id, solo)) continue
      const tap = audio.scopeTap(id)
      if (!tap) continue
      seen.add(el)
      let reading = this.readings.get(el)
      if (reading && reading.tap !== tap) {
        this.remove(el, reading)
        reading = undefined
      }
      if (!reading) {
        reading = { ...peakReader(tap.context, tap), tap, el, left: 0, right: 0 }
        this.readings.set(el, reading)
      }
      const [l, r] = reading.peaks()
      const left = Math.max(extent(l), reading.left - 12)
      const right = Math.max(extent(r), reading.right - 12)
      if (reading.left !== left) el.style.setProperty('--l', `${left}%`)
      if (reading.right !== right) el.style.setProperty('--r', `${right}%`)
      reading.left = left
      reading.right = right
    }
    for (const [id, reading] of this.readings) if (!seen.has(id)) this.remove(id, reading)
  }
}
