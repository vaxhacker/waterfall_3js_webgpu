/** A host can opt its own controls into a common response. No global setting
 * on the document, no changes to the saved numeric domain or modulation. */
export type KnobMotion = 'vertical' | 'horizontal' | 'axis' | 'diagonal' | 'circle' | 'twice'
export interface KnobResponse {
  motion: KnobMotion
  travel: number
  fine: number
  center: number
  octaves: boolean
  semitones: number
  accelerate: boolean
  slider: number
  wheel: number
}
export interface KnobDomain {
  min: number
  max: number
  step: number
  unit?: string | undefined
  middle?: number | undefined
  preserveOffset?: boolean
}
export interface KnobHost extends EventTarget {
  readonly response: KnobResponse | undefined
}
const hosts = new WeakMap<Node, KnobHost>()

/** How a range follows a drag once a preset is on. A dial uses the knob throw
 * and a device slider the slider throw, which may be far longer than the
 * slider itself for finer steps. A mixer fader keeps its cap under the hand. */
export type RangeKind = 'dial' | 'slider' | 'fader'

function rangeKind(el: EventTarget | undefined): RangeKind | undefined {
  if (!(el instanceof HTMLInputElement) || el.type !== 'range') return
  return (
    (el.dataset.response as RangeKind | undefined) ?? (el.closest('[data-device-ranges]') ? 'slider' : undefined)
  )
}

// The size browsers give the thumb of a range that draws none of its own.
const nativeThumb = 16
/** How far the cap of a fader can run, in the pixels of the pointer. Its middle
 * stops half a cap before each end, so one cap (`--thumb`) comes off the track.
 * A fader that draws its cap beside the input marks the box its middle runs in
 * with `data-cap-run`. Returns 0 while nothing is laid out. */
function capTravel(el: HTMLElement, vertical: boolean) {
  const run = el.parentElement?.querySelector('[data-cap-run]')
  const { width, height } = (run ?? el).getBoundingClientRect()
  const thumb = run ? 0 : parseFloat(getComputedStyle(el).getPropertyValue('--thumb')) || nativeThumb
  return Math.max(0, (vertical ? height : width) - thumb)
}

export function bindKnobs(root: HTMLElement, host: KnobHost, signal: AbortSignal) {
  hosts.set(root, host)
  // Only marked device ranges participate. Transport, timelines, editors
  // and mapping widgets keep native positioning and keyboard handling.
  root.addEventListener(
    'pointerdown',
    event => {
      const el = event.composedPath()[0]
      const kind = rangeKind(el)
      if (kind && el instanceof HTMLInputElement) grabRange(event, el, kind, signal)
    },
    { capture: true, signal },
  )
  root.addEventListener(
    'keydown',
    event => {
      const el = event.composedPath()[0]
      if (el instanceof HTMLInputElement && rangeKind(el))
        knobKey(el, event, el.valueAsNumber, rangeDomain(el), n => turnRange(el, n, true))
    },
    { signal },
  )
  root.addEventListener(
    'wheel',
    event => {
      const el = event.composedPath()[0]
      if (el instanceof HTMLInputElement && rangeKind(el) === 'dial') knobWheel(el, event)
    },
    { signal, passive: false },
  )
  signal.addEventListener(
    'abort',
    () => {
      if (hosts.get(root) === host) hosts.delete(root)
    },
    { once: true },
  )
}

export function knobHost(node: Node) {
  // A desk can contain several nested shadow trees, or be embedded on a
  // page beside a completely different desk.
  for (let item: Node | undefined = node; item;) {
    const host = hosts.get(item)
    if (host) return host
    item = item.parentNode ?? (item.getRootNode?.() as ShadowRoot | undefined)?.host
  }
  return undefined
}

export function rangeDomain(el: HTMLInputElement): KnobDomain {
  return {
    min: Number(el.min || 0),
    max: Number(el.max || 100),
    step: Number(el.step || 1),
    unit: el.dataset?.knobUnit,
    middle: el.dataset?.knobCenter === undefined ? undefined : Number(el.dataset.knobCenter),
  }
}

const clamp = (n: number) => Math.max(0, Math.min(1, n))
function logarithmic(d: KnobDomain, p: KnobResponse) {
  return p.octaves && (d.unit === 'Hz' || d.unit === 'Q') && d.min > 0
}
export function knobPosition(v: number, d: KnobDomain, p?: KnobResponse) {
  return clamp(
    p && logarithmic(d, p)
      ? Math.log(Math.max(d.min, v) / d.min) / Math.log(d.max / d.min)
      : (v - d.min) / (d.max - d.min),
  )
}
type Point = Pick<PointerEvent, 'clientX' | 'clientY' | 'shiftKey'>
/** A drag always accumulates from the last event, including while Shift is
 * changing. Clamping the accumulator lets a reversal leave an end immediately. */
export function knobTurn(
  el: HTMLElement,
  start: Point,
  value: number,
  d: KnobDomain,
  kind: RangeKind = 'dial',
  sideways = false,
) {
  const p = knobHost(el)?.response
  const slider = kind !== 'dial'
  if (!p || (slider && !p.slider) || !(d.max > d.min)) return
  const circle = !slider && !sideways && (p.motion === 'circle' || p.motion === 'twice')
  const rect = circle ? el.getBoundingClientRect() : undefined
  const vertical = slider && !!getComputedStyle(el).writingMode?.startsWith('vertical')
  // Measure a fader once, at the press. A move must never wait for layout.
  const travel = (kind === 'fader' && capTravel(el, vertical)) || (slider ? p.slider : p.travel)
  // A slider already exposes its track coordinates (including log tracks).
  // Only dials need a second mapping from pitch to displayed rotation.
  const scale = slider ? undefined : p
  let axis = sideways ? 'horizontal' : slider ? (vertical ? 'vertical' : 'horizontal') : p.motion
  let x = start.clientX,
    y = start.clientY,
    t = knobPosition(value, d, scale)
  const middle = d.middle ?? (d.min < 0 && d.min === -d.max ? 0 : undefined)
  const catchAt = middle === undefined ? -1 : knobPosition(middle, d, scale)
  const inCenter = () => Math.abs(t - catchAt) <= p.center / 100
  // Preserve an off-center pickup, including a precise Shift adjustment.
  let canSnap = t === catchAt || !inCenter()
  return (e: Point) => {
    const dx = e.clientX - x,
      dy = y - e.clientY
    if (axis === 'axis') {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 2) return
      axis = Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical'
    }
    let delta: number
    if (rect) {
      const cx = rect.left + rect.width / 2,
        cy = rect.top + rect.height / 2
      // Reject the entire crossing, even if no sample landed on the hub.
      const length2 = dx * dx + dy * dy
      if (!length2) return
      const along = clamp(((cx - x) * dx - (cy - y) * dy) / length2)
      const near = Math.hypot(x + along * dx - cx, y - along * dy - cy)
      const a = Math.atan2(e.clientY - cy, e.clientX - cx) - Math.atan2(y - cy, x - cx)
      delta =
        near < Math.min(rect.width, rect.height) * 0.085
          ? 0
          : Math.atan2(Math.sin(a), Math.cos(a)) / (Math.PI * (p.motion === 'twice' ? 4 : 1.5))
    } else {
      const amount = axis === 'vertical' ? dy : axis === 'horizontal' ? dx : dx + dy
      delta = amount / travel
    }
    x = e.clientX
    y = e.clientY
    if (!delta) return
    t = clamp(t + delta / (e.shiftKey ? p.fine : 1))
    if (!inCenter() || t === catchAt) canSnap = true
    else if (e.shiftKey) canSnap = false
    if (!e.shiftKey && canSnap && middle !== undefined && inCenter()) return middle
    return knobValue(t, d, scale)
  }
}

function knobValue(t: number, d: KnobDomain, p?: KnobResponse) {
  return p && logarithmic(d, p) ? d.min * (d.max / d.min) ** t : d.min + (d.max - d.min) * t
}

interface WheelState {
  value: number
  pending: number
  profile: KnobResponse
  domain: KnobDomain
  shift: boolean
}
const residual = new WeakMap<HTMLInputElement, WheelState>()
/** Wheel notches travel on the same scale as a drag. Retain fractions
 * between trackpad events on one control only, even for integer ranges. */
export function knobWheel(el: HTMLInputElement, e: WheelEvent) {
  const p = knobHost(el)?.response
  if (!p) return false
  const delta = e.deltaY || e.deltaX
  if (
    e.defaultPrevented ||
    !delta ||
    e.ctrlKey ||
    (el.getRootNode() as Document | ShadowRoot).activeElement !== el
  )
    return true
  const d = rangeDomain(el)
  if (!(d.max > d.min)) return true
  e.preventDefault()
  const prior = residual.get(el)
  const v = el.valueAsNumber
  // Lit can reuse a focused range for a differently scaled parameter.
  const same = prior?.profile === p && prior.value === v && prior.shift === e.shiftKey &&
    prior.domain.min === d.min && prior.domain.max === d.max && prior.domain.step === d.step && prior.domain.unit === d.unit
  const base = same ? prior.pending : knobPosition(v, d, p)
  const step = Math.abs(knobPosition(v + (delta < 0 ? d.step : -d.step), d, p) - knobPosition(v, d, p))
  const pending = clamp(
    base - (delta / (e.deltaMode ? 3 : 100)) * Math.max(step, p.wheel / 100 / (e.shiftKey ? p.fine : 1)),
  )
  turnRange(el, snap(knobValue(pending, d, p), d), true)
  residual.set(el, { value: el.valueAsNumber, pending, profile: p, domain: d, shift: e.shiftKey })
  return true
}

const presses = new WeakMap<HTMLElement, number>()
/** Keep the device's exact step on Shift and on switches. A wide range
 * gets a usable normal step even if the editor accepts tiny increments. */
export function knobKey(el: HTMLElement, e: KeyboardEvent, v: number, d: KnobDomain, set: (n: number) => void) {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return false
  const dir =
    e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
  if (!dir) return false
  const p = knobHost(el)?.response
  if (!p || !p.semitones || !(d.step > 0)) return false
  const count = e.repeat ? (presses.get(el) ?? 0) + 1 : 0
  presses.set(el, count)
  const span = d.max - d.min
  const precise = e.shiftKey || span / d.step <= 64
  const speed = !precise && p.accelerate ? 1 + Math.min(4, Math.floor(count / 5)) : 1
  const by = dir * speed
  const frequency = d.unit === 'Hz' && d.min > 0
  const delta =
    precise
      ? d.step
      : frequency
        ? Math.abs(v * (2 ** ((by * p.semitones) / 12) - 1)) / speed
        : (span * p.semitones) / 100
  const n = v + by * Math.max(d.step, delta)
  e.preventDefault()
  // Precise editors can begin between the visible dial's coarser steps.
  set(d.preserveOffset ? Math.max(d.min, Math.min(d.max, n)) : snap(n, d))
  return true
}

function snap(n: number, d: KnobDomain) {
  if (!(d.step > 0)) return n
  const snapped = d.min + d.step * Math.round((n - d.min) / d.step)
  return Math.max(d.min, Math.min(d.max, Number(snapped.toPrecision(12))))
}

function turnRange(el: HTMLInputElement, n: number, change = false, lastDragValue?: number) {
  const earlier = el.valueAsNumber
  el.valueAsNumber = n
  // A mapped readout can already show the next value while the saved
  // control still holds the previous drag value. Publish that step once.
  if (earlier === el.valueAsNumber && (lastDragValue === undefined || lastDragValue === earlier)) return
  el.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
  if (change) el.dispatchEvent(new Event('change', { bubbles: true }))
}

export function rangeKey(e: KeyboardEvent) {
  const el = e.currentTarget as HTMLInputElement
  return knobKey(el, e, el.valueAsNumber, rangeDomain(el), n => turnRange(el, n, true))
}

// The desk owns the listeners, but each finger can play its own control.
const grabbed = new WeakSet<HTMLInputElement>()
function grabRange(e: PointerEvent, el: HTMLInputElement, kind: RangeKind, life: AbortSignal) {
  if (e.button !== 0 || e.ctrlKey || el.disabled || e.defaultPrevented) return
  if (grabbed.has(el)) return e.preventDefault()
  const d = rangeDomain(el)
  const turn = knobTurn(el, e, el.valueAsNumber, d, kind)
  if (!turn) return
  e.preventDefault()
  el.setPointerCapture(e.pointerId)
  grabbed.add(el)
  const controller = new AbortController()
  const options = { signal: controller.signal }
  const before = el.valueAsNumber
  let written: number | undefined
  function release() {
    controller.abort()
    grabbed.delete(el)
    if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId)
  }
  function finish() {
    release()
    // A stationary press never commits a value supplied by automation.
    if (written === undefined || !el.isConnected || el.disabled) return
    // A second view can have changed the same dial during this drag.
    // Restore both the model and the thumb only if they diverged.
    turnRange(el, written)
    if (before !== written) el.dispatchEvent(new Event('change', { bubbles: true }))
  }
  const move = (ev: PointerEvent) => {
    if (ev.pointerId !== e.pointerId) return
    if (!el.isConnected || el.disabled) return release()
    if (ev.type === 'pointermove' && ev.pointerType === 'mouse' && !ev.buttons) return finish()
    const next = turn(ev)
    if (next === undefined) return
    const value = snap(next, d)
    // A sub-step move has not claimed a value. A second control can
    // still change it before release. Keep accumulating the movement.
    if (written === undefined && value === before) return
    const previous = written ?? before
    written = value
    turnRange(el, value, false, previous)
  }
  function stop(ev: PointerEvent) {
    if (ev.pointerId !== e.pointerId) return
    if (ev.type === 'pointerup') move(ev)
    if (!controller.signal.aborted) finish()
  }
  // A touch on a native range can still jump to its absolute track position
  // even when pointerdown is cancelled. Keep only our relative edits.
  el.addEventListener('input', event => {
    if (!event.isTrusted) return
    event.stopImmediatePropagation()
    el.valueAsNumber = written ?? before
  }, { ...options, capture: true })
  el.addEventListener('pointermove', move, options)
  el.addEventListener('pointercancel', stop, options)
  el.addEventListener('pointerup', stop, options)
  // Capture loss targets the document if the control was removed.
  el.ownerDocument.addEventListener('lostpointercapture', stop, { ...options, capture: true })
  el.ownerDocument.defaultView?.addEventListener('blur', finish, options)
  life.addEventListener('abort', release, options)
  if (e.isPrimary) el.focus({ preventScroll: true })
}
