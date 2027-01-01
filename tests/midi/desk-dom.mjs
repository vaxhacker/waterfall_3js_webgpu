import { JSDOM, VirtualConsole } from 'jsdom'

// What a browser has and jsdom leaves out. Copies belong to the page's own realm.
const missing = `{
  const copy = (value, seen = new Map()) => {
    if (typeof value !== 'object' || !value) return value
    if (seen.has(value)) return seen.get(value)
    const same = Array.isArray(value) ? [] : value instanceof Map ? new Map() : value instanceof Set ? new Set() : {}
    seen.set(value, same)
    if (value instanceof Map) for (const [k, v] of value) same.set(copy(k, seen), copy(v, seen))
    else if (value instanceof Set) for (const v of value) same.add(copy(v, seen))
    else if (ArrayBuffer.isView(value)) return value.slice()
    else for (const k of Object.keys(value)) same[k] = copy(value[k], seen)
    return same
  }
  globalThis.structuredClone = value => copy(value)
  globalThis.PointerEvent ??= class extends MouseEvent {
    constructor(type, init = {}) {
      super(type, init)
      Object.assign(this, { pointerId: 1, pointerType: 'mouse', isPrimary: true, ...init })
    }
  }
  const popovers = new WeakSet()
  const toggle = (el, open) => {
    if (popovers.has(el) === open) return
    const event = Object.assign(new Event('beforetoggle'), { oldState: open ? 'closed' : 'open', newState: open ? 'open' : 'closed' })
    popovers[open ? 'add' : 'delete'](el)
    el.dispatchEvent(event)
  }
  HTMLElement.prototype.showPopover = function () { toggle(this, true) }
  HTMLElement.prototype.hidePopover = function () { toggle(this, false) }
  HTMLCanvasElement.prototype.getContext = () => null
  Element.prototype.scrollIntoView = () => {}
  Element.prototype.getAnimations = () => []
}`

export function musicWindow(html) {
  const errors = []
  const virtualConsole = new VirtualConsole()
  virtualConsole.on('jsdomError', error => errors.push(error))
  const dom = new JSDOM(html, {
    runScripts: 'outside-only', url: 'https://music.test/', pretendToBeVisual: true, virtualConsole,
  })
  const { window } = dom
  window.reportError = error => errors.push(error)
  window.HTMLImageElement.prototype.decode ??= async () => {}
  // JSDOM has the element and none of its methods.
  const dialog = window.HTMLDialogElement.prototype
  dialog.show = dialog.showModal = function () { this.open = true }
  dialog.close = function () { this.open = false; this.dispatchEvent(new window.Event('close')) }
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
  window.CSS = { supports: () => false, escape: text => text.replace(/[^\w-]/g, '\\$&') }
  window.ResizeObserver = window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }
  window.eval(missing)
  return { dom, window, errors }
}
