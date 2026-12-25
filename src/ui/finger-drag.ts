import { LitElement } from 'lit'
import { FingerReading } from './finger-reading'

/** What a finger does on every slider, knob and fader of the app.
 *
 * - Up and down scrolls the window, wherever the finger lands.
 * - Sideways changes the value from where it is. The whole row of a slider
 *   takes the finger, with its name and its number.
 * - Moving away from the row while sliding makes the steps finer.
 * - A tap changes nothing. A second tap resets what a double click resets.
 * - An upright fader moves up and down, but only from its cap.
 *
 * Every finger has a control of its own, so two hands can move two faders.
 * A mouse and a pen never come here. A range that is part of a drawing follows
 * its fingers itself. Its stylesheet says `touch-action: none`, or
 * `--fingers: own` where up and down should still scroll. */

/** Elements that are one row around one slider. */
const rows = 'flow-slider, audio-fader, designer-dial, step-slider'
const slider = 'input[type=range]'
/** Before a finger has moved this far, nobody can tell which way it goes. */
const slack = 8
/** Half of the place that takes hold of the cap of an upright fader. */
const cap = 24
/** The least a finger travels from one end of a value to the other. */
const travel = 160

interface Finger {
  readonly input: HTMLInputElement
  /** What listens for this finger: the row, or the slider without one. */
  readonly holder: Element
  readonly landing: PointerEvent
  /** Whether it landed on the slider itself, not beside it in its row. */
  readonly within: boolean
  readonly upright: boolean
  /** Which way along the screen the value grows. */
  readonly way: 1 | -1
  phase: 'waiting' | 'sliding' | 'left'
  /** Where it was along the slider at the last move. */
  at: number
  value: number
  moved: boolean
  readonly reading: FingerReading
}

const fingers = new Map<number, Finger>()
/** What each slider under a finger shows. */
const still = new WeakMap<HTMLInputElement, number>()
let lastTap: { input: HTMLInputElement; time: number } | undefined
let last = ''

/** Whether the last press was a finger. Before any press, whether the device
 * has nothing finer. */
export const fingerUsed = () => last ? last === 'touch' : matchMedia('(pointer: coarse)').matches

const range = (node: EventTarget): node is HTMLInputElement => node instanceof HTMLInputElement && node.type === 'range'

function rowOf(input: HTMLInputElement): Element {
  const root = input.getRootNode()
  if (root instanceof ShadowRoot && root.host.matches(rows) && !input.closest('[popover]')) return root.host
  return input.closest('label') ?? input
}

/** The slider a finger landed on or beside. */
function sliderAt(path: readonly EventTarget[]) {
  for (const node of path) {
    if (range(node)) return node
    if (!(node instanceof HTMLElement)) continue
    // Text is typed, and a small window above the row is not part of it.
    if (node.matches('input, select, textarea, [popover], [role=slider]')) return
    // The number of a slider usually stands right beside it.
    if (node.localName === 'precise-value') {
      const near = node.parentElement?.querySelectorAll<HTMLInputElement>(slider)
      if (near?.length === 1) return near[0]
    }
    if (node instanceof HTMLLabelElement && node.control && range(node.control)) return node.control
    if (node.matches(rows)) return node.shadowRoot?.querySelector<HTMLInputElement>(slider) ?? undefined
  }
  return
}

/** Set a slider as its own thumb would, on one of its steps. */
export function slideTo(input: HTMLInputElement, value: number) {
  // A range without a step (for example Walk the gallery) steps by one.
  const min = Number(input.min), max = Number(input.max || 100), step = Number(input.step || 1)
  const next = Number.isNaN(step) ? value : min + Math.round((value - min) / step) * step
  const previous = input.valueAsNumber
  input.valueAsNumber = Math.max(min, Math.min(max, next))
  if (input.valueAsNumber !== previous) input.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
  return input.valueAsNumber !== previous
}

const along = (finger: Finger, event: PointerEvent) => finger.upright ? event.clientY : event.clientX

/** How far the cap of an upright fader is from the finger. */
function fromCap(input: HTMLInputElement, y: number, way: 1 | -1) {
  const { top, bottom, height } = input.getBoundingClientRect()
  const share = (input.valueAsNumber - Number(input.min)) / (Number(input.max || 100) - Number(input.min))
  const inside = Math.min(12, height / 4), length = height - 2 * inside
  return Math.abs(y - (way < 0 ? bottom - inside - share * length : top + inside + share * length))
}

function land(event: PointerEvent) {
  // The first finger on the screen. Any other was lost with its window.
  if (event.isPrimary) abandon()
  const path = event.composedPath(), input = sliderAt(path)
  if (!input || input.disabled || fingers.has(event.pointerId)) return
  if (drawn(input)) return
  // Another finger has it.
  for (const other of fingers.values()) if (other.input === input) return
  const within = path[0] === input, { upright, way } = lie(input)
  const finger: Finger = { input, holder: rowOf(input), landing: event, within, upright, way, phase: 'waiting', at: 0, value: input.valueAsNumber, moved: false, reading: new FingerReading() }
  if (!fingers.size) follow(true)
  fingers.set(event.pointerId, finger)
  hold(input)
  // The mouse events that follow a tap would move the thumb there.
  if (within) event.preventDefault()
  if (upright && within && fromCap(input, event.clientY, way) <= cap) begin(finger, event)
}

/** A slider that is part of a drawing follows its fingers itself. */
function drawn(input: HTMLInputElement) {
  const style = getComputedStyle(input)
  return style.touchAction === 'none' || style.getPropertyValue('--fingers').trim() === 'own'
}

/** Which way a slider runs. Some stand up by their writing mode, others are turned. */
function lie(input: HTMLInputElement): Pick<Finger, 'upright' | 'way'> {
  const { writingMode, direction, transform } = getComputedStyle(input), { width, height } = input.getBoundingClientRect()
  if (writingMode !== 'horizontal-tb') return { upright: true, way: direction === 'ltr' ? 1 : -1 }
  if (height > width * 1.5 || input.getAttribute('aria-orientation') === 'vertical')
    return { upright: true, way: new DOMMatrix(transform).b > 0 ? 1 : -1 }
  return { upright: false, way: direction === 'rtl' ? -1 : 1 }
}

// The browser moves a slider to every finger that touches it, and once more
// when the finger leaves, even after it took the finger for scrolling.
const native = ['input', 'change'] as const
function hold(input: HTMLInputElement) {
  still.set(input, input.valueAsNumber)
  for (const type of native) input.addEventListener(type, holdStill, true)
}
function holdStill(event: Event) {
  if (!event.isTrusted) return
  const input = event.currentTarget as HTMLInputElement
  event.stopImmediatePropagation()
  input.valueAsNumber = still.get(input) ?? input.valueAsNumber
}
function release(input: HTMLInputElement) {
  for (const other of fingers.values()) if (other.input === input) return
  still.delete(input)
  for (const type of native) input.removeEventListener(type, holdStill, true)
}

function begin(finger: Finger, event: PointerEvent) {
  const { input, within } = finger
  finger.phase = 'sliding'
  finger.at = along(finger, event)
  // A slide that starts beside the slider begins on it, for whoever draws it.
  if (!within) {
    const { pointerId, pointerType, isPrimary, clientX, clientY } = event
    input.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true, cancelable: true, pointerId, pointerType, isPrimary, clientX, clientY, buttons: 1 }))
  }
  input.focus({ preventScroll: true })
  finger.value = input.valueAsNumber
  still.set(input, finger.value)
  finger.reading.show(input, event.clientX, event.clientY, 1)
}

function move(event: PointerEvent) {
  const finger = fingers.get(event.pointerId)
  if (!finger || finger.phase === 'left') return
  const { input, landing, upright, way } = finger
  const x = Math.abs(event.clientX - landing.clientX), y = Math.abs(event.clientY - landing.clientY)
  if (finger.phase === 'waiting') {
    if (Math.max(x, y) < slack) return
    if (upright || x < y) finger.phase = 'left'
    else begin(finger, event)
    return
  }
  if (!input.isConnected) return end(event)
  const away = upright ? x : y
  const speed = away > 150 ? .1 : away > 90 ? .25 : away > 50 ? .5 : 1
  const min = Number(input.min), max = Number(input.max || 100), at = along(finger, event)
  const { width, height } = input.getBoundingClientRect()
  const length = Math.max(travel, upright ? height : width)
  finger.value = Math.max(min, Math.min(max, finger.value + way * (at - finger.at) * speed * (max - min) / length))
  finger.at = at
  if (slideTo(input, finger.value)) finger.moved = true
  still.set(input, input.valueAsNumber)
  finger.reading.show(input, event.clientX, event.clientY, speed)
}

function drop(id: number) {
  const finger = fingers.get(id)
  if (!finger) return
  fingers.delete(id)
  finger.reading.hide()
  if (!fingers.size) follow(false)
  return finger
}

// A window can lose the end of a gesture. Its inputs must still take keys
// and mouse events when the window comes back.
function abandon() {
  for (const id of fingers.keys()) {
    const finger = drop(id)
    if (finger) release(finger.input)
  }
}

function end(event: PointerEvent) {
  const finger = drop(event.pointerId)
  if (!finger) return
  const { input, landing, phase, within, moved } = finger
  const done = () => {
    input.removeEventListener('touchend', done)
    input.removeEventListener('touchcancel', done)
    setTimeout(release, 0, input)
  }
  if (event.type === 'pointerup' || !within) done()
  else for (const type of ['touchend', 'touchcancel']) input.addEventListener(type, done, { once: true })
  if (moved) input.dispatchEvent(new Event('change', { bubbles: true }))
  const tapped = event.type === 'pointerup' && phase !== 'left' && !moved && within &&
    Math.hypot(event.clientX - landing.clientX, event.clientY - landing.clientY) < slack
  if (!tapped) return
  input.focus({ preventScroll: true })
  if (lastTap?.input === input && event.timeStamp - lastTap.time < 350) {
    lastTap = undefined
    input.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, composed: true, cancelable: true, clientX: event.clientX, clientY: event.clientY }))
  } else lastTap = { input, time: event.timeStamp }
}

function follow(on: boolean) {
  if (on) window.addEventListener('blur', abandon)
  else window.removeEventListener('blur', abandon)
  const listen = on ? document.addEventListener.bind(document) : document.removeEventListener.bind(document)
  listen('pointermove', move as EventListener, true)
  listen('pointerup', end as EventListener, true)
  listen('pointercancel', end as EventListener, true)
}

/** Safari scrolls a list under a finger that slides sideways once it drifts,
 * whatever `touch-action` says. Only a canceled touch keeps the list still. */
function keep(event: Event) {
  if (!event.cancelable) return
  for (const { holder, phase } of fingers.values())
    if (phase === 'sliding' && holder === event.currentTarget) return event.preventDefault()
}

/** A touch can only be canceled where a listener said so before it began. */
const armed = new WeakSet<Element>()
function arm(input: HTMLInputElement) {
  const row = rowOf(input)
  if (armed.has(row)) return
  armed.add(row)
  for (const type of ['touchstart', 'touchmove']) row.addEventListener(type, keep, { passive: false })
}

document.addEventListener('pointerdown', event => {
  // What begin() passes on to a slider is not another finger.
  if (!event.isTrusted) return
  last = event.pointerType
  if (last !== 'touch') return
  land(event)
}, true)
// Two quick taps are counted above, the same way in every browser.
document.addEventListener('dblclick', event => {
  const input = event.isTrusted && last === 'touch' && event.composedPath().find(range)
  if (input && !drawn(input)) event.stopImmediatePropagation()
}, true)
// Every slider of the app is drawn by a Lit element.
if (navigator.maxTouchPoints > 0) LitElement.addInitializer(element => {
  element.addController({ hostUpdated: () => { for (const input of element.renderRoot.querySelectorAll<HTMLInputElement>(slider)) arm(input) } })
})
