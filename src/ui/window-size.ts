import type { ReactiveController, ReactiveControllerHost } from 'lit'
import type { CornerMove } from '@waterfallsim/studio/ui/size-grip'

const storageKey = 'cascade.window-sizes.v1'
type Size = readonly [width: number, height: number]
const smallest: Size = [320, 320]
/** The space that windows keep to the edge of the screen. */
const space = 8

const isSize = (value: unknown): value is Size =>
  Array.isArray(value) && value.length === 2 && value.every((side, i) => Number.isFinite(side) && side >= (smallest[i] ?? 0))

function saved(): Record<string, unknown> {
  try {
    const sizes: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    return sizes && typeof sizes === 'object' && !Array.isArray(sizes) ? { ...sizes } : {}
  } catch {
    return {}
  }
}

/** Lets a `size-grip` inside a window resize it, and keeps the size in this
 * browser under the window's id, or its `data-size` name. CSS owns the usual size, and holds any other
 * to the screen: `sized`, `--window-width`, `--window-height` and `--own-height`. */
export class WindowSize implements ReactiveController {
  private size: Size | undefined

  constructor(private readonly host: HTMLElement & ReactiveControllerHost) {
    host.addController(this)
    host.addEventListener('size-window', (e) => this.move((e as CustomEvent<CornerMove | null>).detail))
    host.addEventListener('size-window-end', () => this.save())
  }
  private get name() {
    return this.host.dataset.size ?? this.host.id
  }
  hostConnected() {
    const size = saved()[this.name]
    if (isSize(size)) this.set(size)
  }
  private move(by: CornerMove | null) {
    if (!by) return this.set(undefined)
    const { left, top, width, height } = this.host.getBoundingClientRect()
    const side = (i: 0 | 1, wanted: number, room: number) => Math.round(Math.max(smallest[i], Math.min(wanted, room - space)))
    this.set([side(0, width + by.x, innerWidth - left), side(1, height + by.y, innerHeight - top)])
  }
  private set(size: Size | undefined) {
    this.size = size
    this.host.toggleAttribute('sized', !!size)
    const { style } = this.host
    const put = (name: string, value: string) => size ? style.setProperty(name, value) : style.removeProperty(name)
    put('--window-width', `${size?.[0]}px`)
    put('--window-height', `calc(100dvh - ${2 * space}px)`)
    put('--own-height', `${size?.[1]}px`)
  }
  private save() {
    const { [this.name]: _, ...others } = saved()
    try {
      localStorage.setItem(storageKey, JSON.stringify(this.size ? { ...others, [this.name]: this.size } : others))
    } catch {
      // Private windows and full disks refuse. The size lasts until the window closes.
    }
  }
}
