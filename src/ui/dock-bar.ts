import { html, nothing } from 'lit'
import { ref } from 'lit/directives/ref.js'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { arrowStep, PressDrag } from '@waterfallsim/studio/ui/press-drag'
import { clearDock, magneticPosition, neighbors } from '@waterfallsim/studio/ui/dock-layout'
import { icon } from '@waterfallsim/studio/ui/icons'

import { edges, isPlace, type Edge, type Place, type BarId, type ToolbarConfig } from '@waterfallsim/studio/ui/toolbar-config'

const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value))
const inset = 8
const fraction = (offset: number, room: number) => room > 0 ? clamp((offset - inset) / room, 1) : .5

function readPlace(key: string): Place | undefined {
  try {
    const place = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (isPlace(place)) return place
  } catch { /* Keep the automatic layout. */ }
}

/** A grip lives in the bar it moves. Returning it Home hands the layout
 * back to CSS, including the normal breakpoints and presentation mode. */
export class DockBar {
  private readonly key: string
  private popup: Place | undefined
  private bar: HTMLElement | undefined
  private readonly drag = new PressDrag()
  private surface?: AbortController
  private size?: ResizeObserver
  private moved = false
  private release: (() => void) | undefined

  constructor(readonly name: string, private readonly restore?: () => void,
    private readonly binding?: { id: BarId; config: ToolbarConfig }) {
    this.key = 'waterfallsim.dock.' + name
    if (!binding) this.popup = readPlace(this.key)
  }

  private readonly bind = (grip?: Element) => {
    this.release?.()
    this.size?.disconnect()
    this.surface?.abort()
    // The shell can enter presentation mode without replacing the header.
    this.drag.drop()
    if (this.bar) this.automatic(this.bar)
    window.removeEventListener('resize', this.fit)
    this.bar = undefined
    // The grip is the root of a nested Lit template. Its parent exists
    // only once the containing template has been committed.
    if (grip) queueMicrotask(() => {
      const bar = grip.parentElement
      if (!grip.isConnected || !bar) return
      this.bar = bar
      this.size ??= new ResizeObserver(this.fit)
      this.size.observe(bar)
      if (!this.restore) {
        // The exposed padding and separators are also handles. Buttons keep
        // their own pointer capture, including holds, sliders and icon drags.
        this.surface = new AbortController()
        const options = { signal: this.surface.signal }
        bar.addEventListener('pointerdown', e => {
          const hit = e.composedPath()[0]
          if (hit === bar || hit instanceof HTMLElement && hit.matches('.chooser,.line,.studio-actions'))
            this.start(e)
        }, options)
        bar.addEventListener('pointermove', this.drag.move, options)
        bar.addEventListener('pointerup', this.drag.end, options)
        bar.addEventListener('pointercancel', this.drag.cancel, options)
        bar.addEventListener('lostpointercapture', this.drag.cancel, options)
      }
      window.addEventListener('resize', this.fit)
      this.fit()
    })
  }

  get element() { return this.bar }
  private get place() {
    return this.binding ? this.binding.config.current.bars[this.binding.id] : this.popup
  }
  get visible() { return !!this.bar?.offsetWidth }
  get edge() { return this.place?.edge }
  dock(edge: Edge, x = .5) { this.save({ x, y: .5, edge }) }
  reset() { this.save() }

  private save(place?: Place) {
    if (this.binding) {
      const { id, config } = this.binding
      const bars = { ...config.current.bars }
      if (place) bars[id] = place
      else delete bars[id]
      config.move({ ...config.current, bars })
    } else {
      // The Apps popup is separate from the six toolbars.
      this.popup = place
      try {
        if (place) localStorage.setItem(this.key, JSON.stringify(place))
        else localStorage.removeItem(this.key)
      } catch { /* Still movable for this visit. */ }
    }
    this.fit()
  }

  private automatic(bar: HTMLElement) {
    for (const key of ['data-moved', 'data-vertical', 'data-edge', 'data-below']) bar.removeAttribute(key)
    for (const key of ['left', 'top', '--hint-x', '--hint-y']) bar.style.removeProperty(key)
  }

  readonly fit = () => {
    const bar = this.bar
    if (!bar || this.drag.dragging) return
    if (!this.place) {
      if (!bar.hasAttribute('data-moved')) return
      this.automatic(bar)
      this.restore?.()
      return
    }
    this.positionBar(this.place)
  }

  private positionBar(place: Place) {
    const bar = this.bar!
    const { edge } = place
    bar.setAttribute('data-moved', '')
    if (edge) bar.dataset.edge = edge
    else bar.removeAttribute('data-edge')
    bar.toggleAttribute('data-vertical', edge === 'left' || edge === 'right')
    const width = bar.offsetWidth, height = bar.offsetHeight
    const x = innerWidth - width, y = innerHeight - height
    const at = (room: number, value: number) => room < 2 * inset ? room / 2 : inset + (room - 2 * inset) * clamp(value, 1)
    const left = at(x, edge === 'left' ? 0 : edge === 'right' ? 1 : place.x)
    const top = at(y, edge === 'top' ? 0 : edge === 'bottom' ? 1 : place.y)
    const point = edge && !this.drag.dragging
      ? clearDock(left, top, width, height, innerWidth, innerHeight, neighbors(bar, true)) : { x: left, y: top }
    bar.style.left = Math.round(point.x) + 'px'
    bar.style.top = Math.round(point.y) + 'px'
    bar.toggleAttribute('data-below', point.y < y / 2)
    // Tool messages can contain live controls, even beside a vertical dock.
    if (bar.classList.contains('dock')) {
      bar.style.setProperty('--hint-x', (innerWidth / 2 - point.x) + 'px')
      bar.style.setProperty('--hint-y', (innerHeight - point.y - 90) + 'px')
    }
  }

  private moveTo(x: number, y: number, edge?: Edge) {
    const bar = this.bar!
    bar.setAttribute('data-moved', '')
    bar.toggleAttribute('data-vertical', edge === 'left' || edge === 'right')
    return {
      x: fraction(x, innerWidth - bar.offsetWidth - 2 * inset),
      y: fraction(y, innerHeight - bar.offsetHeight - 2 * inset), edge,
    }
  }

  private readonly start = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0 || this.drag.active) return
    const bar = this.bar!
    const box = bar.getBoundingClientRect()
    const dx = e.clientX - box.left, dy = e.clientY - box.top
    const previous = this.place
    let next = previous
    let nearby: ReturnType<typeof neighbors> = []
    this.moved = false
    this.drag.start(e, {
      begin: () => {
        this.moved = true
        bar.setAttribute('data-moving', '')
        if (!this.restore) nearby = neighbors(bar)
        this.release = inputDispatcher.register('drag', this.drag.escape)
      },
      move: (_, __, event) => {
        const { clientX: x, clientY: y } = event
        const distances = { left: x, right: innerWidth - x, top: y, bottom: innerHeight - y }
        const nearest = edges.reduce((a, b) => distances[a] < distances[b] ? a : b)
        // Remain attached while sliding along an edge, even if the grip
        // itself stands more than 36 pixels from the edge.
        const held = previous?.edge
        const along = held && Math.abs(held === 'left' || held === 'right' ? x - e.clientX : y - e.clientY) <= 24
        const edge = this.restore || event.altKey ? undefined : distances[nearest] <= 36 ? nearest : along ? held : undefined
        // Keep the same grab point while sliding. When the strip turns,
        // the leading grip moves from the left end to the top or back.
        const turned = edge === 'left' || edge === 'right'
        const wasVertical = previous?.edge === 'left' || previous?.edge === 'right'
        bar.toggleAttribute('data-vertical', turned)
        bar.setAttribute('data-moved', '')
        const grip = wasVertical !== turned ? bar.querySelector<HTMLElement>(':scope > .dock-grip') : null
        const left = x - (grip ? grip.offsetLeft + grip.offsetWidth / 2 : dx)
        const top = y - (grip ? grip.offsetTop + grip.offsetHeight / 2 : dy)
        const point = event.altKey || this.restore ? { x: left, y: top } :
          magneticPosition(left, top, bar.offsetWidth, bar.offsetHeight, innerWidth, innerHeight, nearby)
        next = this.moveTo(point.x, point.y, edge)
        this.positionBar(next)
      },
      undo: () => { next = previous },
      end: () => {
        this.release?.()
        this.release = undefined
        bar.removeAttribute('data-moving')
        this.save(next)
      },
    })
  }

  private readonly keys = (e: KeyboardEvent) => {
    if (this.drag.active || e.altKey || e.ctrlKey || e.metaKey) return
    const step = arrowStep(e)
    if (!step && e.key !== 'Home') return
    e.preventDefault()
    e.stopPropagation()
    if (!step) return this.save()
    const { left, top } = this.bar!.getBoundingClientRect()
    const edge = this.place?.edge
    const along = edge === 'left' || edge === 'right' ? !step[0] : !step[1]
    this.save(this.moveTo(left + step[0] * 8, top - step[1] * 8, along ? edge : undefined))
  }

  private readonly menu = (e: MouseEvent) => {
    if (e.detail && this.moved) return
    const grip = e.currentTarget as HTMLElement
    const menu = grip.nextElementSibling as HTMLElement
    if (menu.matches(':popover-open')) return menu.hidePopover()
    menu.showPopover()
    const box = grip.getBoundingClientRect()
    menu.style.left = clamp(box.left + box.width / 2 - menu.offsetWidth / 2, innerWidth - menu.offsetWidth) + 'px'
    menu.style.top = clamp(box.bottom + menu.offsetHeight < innerHeight ? box.bottom : box.top - menu.offsetHeight,
      innerHeight - menu.offsetHeight) + 'px'
    if (!e.detail) menu.querySelector('button')?.focus()
  }

  private choose(e: MouseEvent, edge?: Edge) {
    const menu = (e.currentTarget as HTMLElement).closest<HTMLElement>('[popover]')!
    menu.hidePopover()
    if (edge) this.dock(edge)
    else this.reset()
    ;(menu.previousElementSibling as HTMLElement).focus({ preventScroll: true })
  }

  grip(edit?: () => void, count = 0) {
    const label = 'Move ' + this.name
    const hint = 'Drag to move · Alt to skip snapping · Arrows to nudge · Home to reset'
    return html`<button type="button" class="dock-grip" aria-label=${label} aria-haspopup="dialog" data-count=${count || nothing}
      title=${label + ' · ' + hint} aria-description=${hint} ${ref(this.bind)}
      @pointerdown=${this.start} @pointermove=${this.drag.move} @pointerup=${this.drag.end}
      @pointercancel=${this.drag.cancel} @lostpointercapture=${this.drag.cancel}
      @click=${this.menu} @keydown=${inputDispatcher.focused(this.keys)}></button>
      <div class="dock-menu glass" role="dialog" aria-label=${this.name + ' position'} popover="auto"
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => e.stopPropagation())}>
        <strong>${this.name}</strong>
        ${this.restore ? nothing : html`<div>${edges.map(edge => html`<button type="button"
          aria-label=${'Dock ' + edge} title=${'Dock ' + edge} @click=${(e: MouseEvent) => this.choose(e, edge)}>
          ${icon(edge === 'top' ? 'up' : edge === 'bottom' ? 'down' : edge, 18)}</button>`)}</div>`}
        <button type="button" @click=${(e: MouseEvent) => this.choose(e)}>Reset position</button>
        ${edit ? html`<button type="button" class="edit-bar" @click=${(e: MouseEvent) => {
          (e.currentTarget as HTMLElement).closest<HTMLElement>('[popover]')!.hidePopover()
          edit()
        }}>${icon('plus', 15)} Customize bar</button>` : nothing}
      </div>`
  }
}
