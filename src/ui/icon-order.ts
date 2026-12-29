import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { ref } from 'lit/directives/ref.js'

export interface IconDrag {
  hover(event: PointerEvent, overIcon: boolean): boolean
  finish(drop: boolean): void
}

/** Leave commands and custom elements mounted during a swap. In particular,
 * disconnecting the launcher would discard a live search or a folder draft. */
export class IconOrder {
  private readonly key: string
  private order: string[] = []
  private readonly hidden = new Set<number>()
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
      const order: unknown = JSON.parse(localStorage.getItem(this.key) ?? 'null')
      if (Array.isArray(order) && order.every(id => typeof id === 'string')) this.order = [...new Set(order)]
      else {
        // Earlier drafts saved the rank of each button in two independent
        // Utilities groups. Keep those ranks when removing the separator.
        const ranks = (raw: unknown, items: string[]) =>
          Array.isArray(raw) && raw.length === items.length && raw.every((_, i) => raw.includes(i))
            ? items.map((_, i) => items[raw.indexOf(i)]!) : items
        if (name === 'utilities') {
          const actions: unknown = JSON.parse(localStorage.getItem('waterfallsim.icons.actions') ?? 'null')
          if (actions || order) this.order = [
            ...ranks(actions, ['0','1','2','3','4']), ...ranks(order, ['5','6','7','9','10','11']), '8',
          ]
        } else if (Array.isArray(order)) this.order = ranks(order, order.map((_, i) => String(i)))
      }
      const hidden: unknown = JSON.parse(localStorage.getItem(this.key + '.hidden') ?? '[]')
      if (Array.isArray(hidden)) for (const index of hidden) if (Number.isInteger(index)) this.hidden.add(index)
    } catch { /* Use the original order. */ }
  }

  reset() {
    this.order = []
    this.hidden.clear()
    this.refresh()
    try {
      localStorage.removeItem(this.key)
      localStorage.removeItem(this.key + '.hidden')
      if (this.key === 'waterfallsim.icons.utilities') localStorage.removeItem('waterfallsim.icons.actions')
    } catch { /* Session only. */ }
  }

  private items(bar: Element) {
    return [...bar.querySelectorAll<HTMLElement>(':scope > ' + this.selector)]
  }
  // Built-ins are stable, while pinned apps may come and go at the end of
  // the template. Keep their identities when a different pin disappears.
  private keys(items: HTMLElement[]) {
    return items.map((item, i) => item.dataset.pin ?? String(i))
  }
  refresh() {
    const bar = this.bar
    if (!bar || this.exchange) return
    const items = this.items(bar)
    const keys = this.keys(items)
    this.order = this.order.filter(id => keys.includes(id))
    if (this.order.length) for (const key of keys) if (!this.order.includes(key)) this.order.push(key)
    bar.toggleAttribute('data-reordered', !!this.order.length)
    let slot = 0
    for (const key of this.order.length ? this.order : keys) {
      const i = keys.indexOf(key)
      const item = items[i]!
      item.style.order = this.order.length ? String(this.order.indexOf(key) - keys.length) : ''
      if (item.dataset.pin) item.dataset.slot = String(++slot)
      else item.toggleAttribute('data-omitted', this.hidden.has(i) && item.localName !== 'instrument-menu')
    }
  }

  firstPin(id: string) {
    if (!this.bar) return
    const items = this.items(this.bar)
    const from = items.find(item => item.dataset.pin === id)
    const first = items.find(item => item.dataset.pin && item.dataset.slot === '1')
    if (from && first) this.swap(items, from, first)
  }

  controls() {
    if (!this.bar) return []
    return this.items(this.bar).flatMap((item, i) => {
      if (item.dataset.pin || item.matches('instrument-menu,on-air-light')) return []
      const name = item.getAttribute('aria-label') ?? item.getAttribute('label') ??
        (item.localName === 'studio-launch' ? 'Explorer' : item.querySelector('button')?.ariaLabel)
      if (!name) return []
      return [{ name, visible: !this.hidden.has(i), toggle: () => {
        if (!this.hidden.delete(i)) this.hidden.add(i)
        this.refresh()
        try { localStorage.setItem(this.key + '.hidden', JSON.stringify([...this.hidden])) } catch { /* Session only. */ }
      } }]
    })
  }

  private swap(items: HTMLElement[], from: HTMLElement, to: HTMLElement) {
    const a = items.indexOf(from), b = items.indexOf(to)
    if (a < 0 || b < 0 || a === b) return
    if (this.exchange) return this.exchange(a, b)
    const keys = this.keys(items)
    if (this.order.length !== keys.length) this.order = keys.slice()
    const left = this.order.indexOf(keys[a]!), right = this.order.indexOf(keys[b]!)
    this.order[left] = keys[b]!
    this.order[right] = keys[a]!
    this.refresh()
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
    queueMicrotask(() => this.refresh())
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
    if (!e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    const items = this.items(e.currentTarget as Element)
    const source = this.source(e, items)
    if (!source || source.hasAttribute('data-orb')) return
    e.preventDefault()
    e.stopPropagation()
    const shown = items.filter(item => item.offsetWidth && !item.hasAttribute('data-orb')).sort((a, b) => Number(a.style.order) - Number(b.style.order))
    const target = shown[shown.indexOf(source) + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1)]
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
