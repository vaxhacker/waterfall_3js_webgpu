import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { ref } from 'lit/directives/ref.js'

interface IconDrag {
  hover(event: PointerEvent, overIcon: boolean): boolean
  finish(drop: boolean): void
}

/** Leave commands and custom elements mounted during a swap. In particular,
 * disconnecting the launcher would discard a live search or a folder draft. */
export class IconOrder {
  private readonly key: string
  private order: number[] = []
  private bar: HTMLElement | undefined
  private listeners: AbortController | undefined
  private cancel: (() => void) | undefined
  private dragged = false

  constructor(name: string, private readonly selector: string,
    private readonly exchange?: (a: number, b: number) => void,
    private readonly lift?: (item: HTMLElement) => IconDrag | undefined) {
    this.key = 'waterfallsim.icons.' + name
    if (exchange) return
    try {
      const order = JSON.parse(localStorage.getItem(this.key) ?? 'null')
      if (Array.isArray(order) && order.every((_, i) => order.includes(i))) this.order = order
    } catch { /* Use the original order. */ }
  }

  reset() {
    this.order = []
    if (this.bar) for (const item of this.items(this.bar)) item.style.removeProperty('order')
    try { localStorage.removeItem(this.key) } catch { /* Session only. */ }
  }

  private items(bar: Element) {
    return [...bar.querySelectorAll<HTMLElement>(':scope > ' + this.selector)]
  }
  private apply(items: HTMLElement[]) {
    if (this.exchange || this.order.length !== items.length) return
    items.forEach((item, i) => { item.style.order = String(this.order[i]! - items.length) })
  }
  private swap(items: HTMLElement[], from: HTMLElement, to: HTMLElement) {
    const a = items.indexOf(from), b = items.indexOf(to)
    if (a < 0 || b < 0 || a === b) return
    if (this.exchange) return this.exchange(a, b)
    if (this.order.length !== items.length) this.order = items.map((_, i) => i)
    const before = this.order[a]!
    this.order[a] = this.order[b]!
    this.order[b] = before
    this.apply(items)
    try { localStorage.setItem(this.key, JSON.stringify(this.order)) } catch { /* Session only. */ }
  }

  readonly bind = ref(bar => {
    this.cancel?.()
    this.listeners?.abort()
    this.bar = bar instanceof HTMLElement ? bar : undefined
    if (!(bar instanceof HTMLElement)) return
    this.listeners = new AbortController()
    const options = { signal: this.listeners.signal, capture: true }
    // Lit binds the parent before committing the list of tools.
    queueMicrotask(() => this.apply(this.items(bar)))
    bar.addEventListener('pointerdown', this.start, options)
    bar.addEventListener('click', this.click, options)
    bar.addEventListener('keydown', inputDispatcher.focused(this.keydown), options)
  })

  private source(e: Event, items: HTMLElement[]) {
    const path = e.composedPath()
    if (path.some(node => node instanceof HTMLElement && node.matches('[popover]'))) return
    return items.find(item => path.includes(item))
  }
  private readonly keydown = (e: KeyboardEvent) => {
    if (!e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    const items = this.items(e.currentTarget as Element)
    const source = this.source(e, items)
    if (!source || source.hasAttribute('data-orb')) return
    e.preventDefault()
    e.stopPropagation()
    const shown = items.filter(item => item.offsetWidth && !item.hasAttribute('data-orb')).sort((a, b) => Number(a.style.order) - Number(b.style.order))
    const target = shown[shown.indexOf(source) + (e.key === 'ArrowRight' ? 1 : -1)]
    if (target) this.swap(items, source, target)
  }
  private readonly click = (e: MouseEvent) => {
    if (!e.detail || !this.dragged) return
    e.preventDefault()
    e.stopImmediatePropagation()
    this.dragged = false
  }
  private readonly start = (down: PointerEvent) => {
    if (!down.isPrimary || down.button !== 0) return
    this.cancel?.()
    this.dragged = false
    const items = this.items(down.currentTarget as Element)
    const from = this.source(down, items)
    const button = down.composedPath().find(node => node instanceof HTMLButtonElement)
    if (!from || !button || button.disabled) return
    const session = new AbortController()
    const options = { signal: session.signal, capture: true }
    let target: HTMLElement | undefined
    let floating: IconDrag | undefined
    const clear = (drop = false) => {
      const end = floating
      floating = undefined
      session.abort()
      this.cancel = undefined
      from.removeAttribute('data-lifting')
      target?.removeAttribute('data-landing')
      from.style.removeProperty('translate')
      end?.finish(drop)
    }
    this.cancel = clear
    button.setPointerCapture(down.pointerId)
    window.addEventListener('blur', () => clear(), options)
    inputDispatcher.register('drag', e => {
      if (e.key !== 'Escape') return
      if (this.dragged) {
        e.stopPropagation()
        e.preventDefault()
      }
      clear()
    }, session.signal)
    for (const name of ['pointercancel', 'lostpointercapture', 'pointerup'] as const) {
      button.addEventListener(name, e => {
        if (e.pointerId !== down.pointerId) return
        clear(e.type === 'pointerup')
        if (target && e.type === 'pointerup') this.swap(items, from, target)
      }, options)
    }
    button.addEventListener('pointermove', e => {
      if (e.pointerId !== down.pointerId) return
      const x = e.clientX - down.clientX, y = e.clientY - down.clientY
      if (!this.dragged) {
        if (Math.hypot(x, y) <= 12) return
        // A completed hold owns any subsequent slide (notably Volume).
        if (button.matches('.tool, .volume, .undo') && !button.hasAttribute('data-holding')) return clear()
        this.dragged = true
        floating = this.lift?.(from)
        from.setAttribute('data-lifting', '')
      }
      let next = items.find(item => {
        if (item === from || item.hasAttribute('data-orb')) return false
        const box = item.getBoundingClientRect()
        return box.width && e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom
      })
      if (floating?.hover(e, !!next)) next = undefined
      if (next !== target) {
        target?.removeAttribute('data-landing')
        target = next
        target?.setAttribute('data-landing', '')
      }
      from.style.translate = x + 'px ' + y + 'px'
    }, options)
  }
}
