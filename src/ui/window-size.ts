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
  private size: Size | number | undefined

  constructor(private readonly host: HTMLElement & ReactiveControllerHost) {
    host.addController(this)
    host.addEventListener('size-window', (e) => this.move((e as CustomEvent<CornerMove | null>).detail))
    host.addEventListener('size-window-end', () => this.save())
  }
  private get name() {
    return this.host.dataset.size ?? this.host.id
  }
  private get heightOnly() { return this.host.hasAttribute('height-only') }
  private get storageName() { return this.heightOnly ? `${this.name}.height` : this.name }
  hostConnected() {
    const sizes = saved()
    const size = sizes[this.name]
    if (this.heightOnly) {
      // Older layouts saved both dimensions. Other desktops can still use
      // that pair, so give the height its own entry and leave the pair alone.
      const key = this.storageName
      const height = key in sizes ? sizes[key] : isSize(size) ? size[1] : undefined
      if (typeof height === 'number' && Number.isFinite(height) && height >= smallest[1]) this.set(height)
    } else if (isSize(size)) this.set(size)
  }
  private move(by: CornerMove | null) {
    if (!by) return this.set(undefined)
    const { left, top, width, height } = this.host.getBoundingClientRect()
    const side = (i: 0 | 1, wanted: number, room: number) => Math.round(Math.max(smallest[i], Math.min(wanted, room - space)))
    const next = side(1, height + by.y, innerHeight - top)
    if (this.heightOnly) {
      if (by.y && next !== Math.round(height)) this.set(next)
    } else this.set([side(0, width + by.x, innerWidth - left), next])
  }
  private set(size: Size | number | undefined) {
    this.size = size
    this.host.toggleAttribute('sized', !!size)
    const { style } = this.host
    if (size) style.setProperty('--own-height', `${typeof size === 'number' ? size : size[1]}px`)
    else style.removeProperty('--own-height')
    if (this.heightOnly) return
    if (size && typeof size !== 'number') {
      style.setProperty('--window-width', `${size[0]}px`)
      style.setProperty('--window-height', `calc(100dvh - ${2 * space}px)`)
    } else {
      style.removeProperty('--window-width')
      style.removeProperty('--window-height')
    }
  }
  private save() {
    const sizes = saved()
    const key = this.storageName
    if (this.size) sizes[key] = this.size
    // A reset must not resurrect the old height on the next open.
    else if (this.heightOnly && isSize(sizes[this.name])) sizes[key] = null
    else delete sizes[key]
    try {
      localStorage.setItem(storageKey, JSON.stringify(sizes))
    } catch {
      // Private windows and full disks refuse. The size lasts until the window closes.
    }
  }
}
