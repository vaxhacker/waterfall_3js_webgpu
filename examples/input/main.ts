import { appAutomation, command, offerPage, scriptDialog } from '@waterfallsim/sdk/automation'
import { GamepadSampler, focusedKey, keySource, sourceLabel, type PadSnapshot } from '@waterfallsim/sdk/input'
import { requiredElements } from '@waterfallsim/sdk/dom'

const find = requiredElements(document)
const status = find('#status')
const connect = find('#connect')
const zone = find<HTMLInputElement>('#zone')
const drift = find<HTMLButtonElement>('#drift')
const apply = find<HTMLButtonElement>('#apply')
const hint = find('#hint')
const unfiltered = new GamepadSampler()
const sampler = new GamepadSampler()
const keys = new Set<string>()
const virtualMessages = {
  drift: 'Simulated drift · The stick rests 12% to the right.',
  script: 'Virtual stick · WaterfallScript',
  drag: 'Virtual stick · Release to return to center.',
}
let live = false
let frame = 0
let step = 0
let pointer: number | undefined
let virtual: { source: keyof typeof virtualMessages; reading: PadSnapshot } | undefined
let device = ''
let measurement: { start: number; peak: number } | undefined

function display(id: string) {
  const panel = find(id)
  panel.append(find<HTMLTemplateElement>('template').content.cloneNode(true))
  const axis = find<SVGCircleElement>('.axis', panel)
  const light = find('.lamp', panel)
  const text = find('output', panel)
  const labels = find('.channels', panel)
  return (values: ReadonlyMap<string, number>) => {
    const amount = (key: string) => values.get('pad:' + key) ?? values.get('raw:' + key) ?? 0
    const x = amount('a0+') - amount('a0-')
    const y = amount('a1+') - amount('a1-')
    const position = 'X ' + x.toFixed(2) + '  Y ' + y.toFixed(2)
    const names = [...values.keys()].map(sourceLabel).join(' · ') || 'Idle'
    if (position !== text.textContent) {
      axis.setAttribute('cx', String(50 * x))
      axis.setAttribute('cy', String(50 * y))
      text.textContent = position
    }
    light.classList.toggle('on', amount('b0') >= 0.5)
    if (names !== labels.textContent) labels.textContent = names
    return Math.hypot(x, y)
  }
}

const physical = display('#physical')
const active = display('#active')
const stick = find<SVGSVGElement>('#physical svg')
const threshold = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
threshold.classList.add('threshold')
stick.insertBefore(threshold, find<SVGCircleElement>('.axis', stick))
function calibrate() {
  const amount = zone.value + '%'
  threshold.setAttribute('r', String(zone.valueAsNumber / 2))
  find('#percent').textContent = amount
  zone.setAttribute('aria-valuetext', amount)
  showVirtual()
  if (!apply.hidden) apply.disabled = apply.value === zone.value
}
zone.oninput = calibrate
calibrate()

function show(pads: readonly (PadSnapshot | null)[], message = '') {
  // Both columns use the SDK's stick normalization. Only the right column
  // suppresses drift and waits for held controls to return to neutral.
  unfiltered.sample(pads)
  const reading = sampler.sample(pads, { deadZone: zone.valueAsNumber / 100 })
  const radius = physical(unfiltered.physical)
  active(reading.levels)
  if (live) {
    // The SDK combines matching channels across controllers. Never treat
    // two pads or an unknown raw axis layout as one resting stick.
    const first = pads.find(pad => pad?.connected)
    const id =
      reading.names.length === 1 && first?.mapping === 'standard' && first.axes.length >= 2
        ? first.index + ':' + first.id
        : ''
    if (device !== id) resetDrift(id)
    measure(radius)
  }
  const name = message || reading.names.join(' · ') || 'Press a button on your gamepad to connect.'
  if (name !== status.textContent) status.textContent = name
}

function resetDrift(id = '') {
  device = id
  measurement = undefined
  apply.hidden = true
  drift.disabled = live && !device
  drift.textContent = live ? 'Measure drift' : 'Try 12% drift'
  hint.textContent = !live
    ? 'The dashed circle marks the area the app ignores.'
    : device
      ? 'Release the left stick before measuring.'
      : 'Connect one standard gamepad to measure drift.'
}
resetDrift()

function measure(radius: number) {
  if (!measurement) return
  measurement.peak = Math.max(measurement.peak, radius)
  if (performance.now() - measurement.start < 2000) return
  const peak = measurement.peak * 100
  resetDrift(device)
  if (peak > Number(zone.max)) {
    hint.textContent = 'Stick moved beyond the range. Release it and try again.'
    return
  }
  hint.textContent = 'Peak drift ' + peak.toFixed(1) + '% over 2 seconds.'
  apply.value = String(Math.ceil(peak))
  apply.textContent = 'Use ' + apply.value + '%'
  apply.disabled = apply.value === zone.value
  apply.hidden = false
}

drift.onclick = () => {
  if (live) {
    resetDrift(device)
    measurement = { start: performance.now(), peak: 0 }
    drift.disabled = true
    hint.textContent = 'Measuring for 2 seconds. Leave the stick at rest.'
  } else {
    const running = virtual?.source === 'drift'
    stop()
    if (running) return show([], 'Drift test stopped.')
    sampler.sample([pad(0, 0, false)])
    virtual = { source: 'drift', reading: pad(0.12, 0, false) }
    drift.textContent = 'Stop test'
    hint.textContent = 'Move the slider below 12% to let the drift through.'
    showVirtual()
  }
}
apply.onclick = () => {
  zone.value = apply.value
  calibrate()
  zone.focus()
}

function stop() {
  live = false
  if (pointer !== undefined && stick.hasPointerCapture(pointer)) stick.releasePointerCapture(pointer)
  pointer = undefined
  virtual = undefined
  resetDrift()
  cancelAnimationFrame(frame)
  sampler.reset()
  unfiltered.reset()
  keys.clear()
  step = 0
  connect.setAttribute('aria-pressed', 'false')
  connect.textContent = 'Use gamepad'
}

function poll() {
  try {
    show(navigator.getGamepads())
    frame = requestAnimationFrame(poll)
  } catch {
    stop()
    show([], 'Gamepad access unavailable. Try the demo or arrow keys.')
  }
}

connect.onclick = () => {
  if (live) {
    stop()
    show([], 'Gamepad polling stopped.')
  } else {
    stop()
    live = true
    resetDrift()
    connect.setAttribute('aria-pressed', 'true')
    connect.textContent = 'Stop gamepad'
    poll()
  }
}

function pad(x: number, y: number, pressed: boolean): PadSnapshot {
  return {
    id: 'Test pad',
    connected: true,
    index: 0,
    mapping: 'standard',
    buttons: [{ pressed, value: Number(pressed) }],
    axes: [x, y],
  }
}

// Mouse and touch follow the same connection path as the keyboard and demo.
function showVirtual() {
  if (virtual) show([virtual.reading], virtualMessages[virtual.source])
}

function drag(event: PointerEvent) {
  if (pointer !== event.pointerId) return
  const matrix = stick.getScreenCTM()
  if (!matrix) return
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
  const scale = Math.max(50, Math.hypot(point.x, point.y))
  virtual = { source: 'drag', reading: pad(point.x / scale, point.y / scale, false) }
  showVirtual()
}
stick.onpointerdown = event => {
  if (event.button !== 0 || pointer !== undefined) return
  stop()
  pointer = event.pointerId
  stick.setPointerCapture(pointer)
  sampler.sample([pad(0, 0, false)])
  drag(event)
}
stick.onpointermove = drag
function release(event: PointerEvent) {
  if (pointer !== event.pointerId) return
  pointer = undefined
  virtual = undefined
  show([pad(0, 0, false)], 'Virtual stick · Drag again or try the arrow keys.')
}
stick.onpointerup = stick.onpointercancel = stick.onlostpointercapture = release

const demo = [
  { pads: [pad(1, 0, true)], hint: 'Connected while held. The app waits for neutral.' },
  { pads: [pad(0, 0, false)], hint: 'Controls released. The next move will reach the app.' },
  { pads: [pad(1, -1, true)], hint: 'Moving diagonally. Stick travel is capped at full speed.' },
  { pads: [], hint: 'Unplugged. The app has released every control.' },
]
find('#step').onclick = () => {
  // When a previous keyboard or drag ended, its neutral pad may still be
  // connected. The demo must always start with a fresh connection.
  if (step === 0) stop()
  const reading = demo[step]
  if (reading) show(reading.pads, step + 1 + ' / 4 · ' + reading.hint)
  step = (step + 1) % demo.length
}

function keyboard(event: KeyboardEvent) {
  // Release the key we accepted even if a modifier changed while held.
  const source = event.type === 'keyup' ? 'key:' + event.key.toLowerCase() : keySource(event)
  if (live || !source || !(source.startsWith('key:arrow') || source === 'key: ')) return
  if (event.type === 'keydown') {
    const path = event.composedPath()
    if (path.includes(zone) || path.some(node => node instanceof HTMLDialogElement)) return
    if (source === 'key: ' && path[0] instanceof HTMLButtonElement) return
    if (event.repeat) {
      if (keys.has(source)) event.preventDefault()
      return
    }
    if (!keys.size) {
      stop()
      sampler.sample([pad(0, 0, false)])
    }
    keys.add(source)
  } else if (!keys.delete(source)) return
  event.preventDefault()
  const down = (direction: string) => Number(keys.has('key:arrow' + direction))
  show(
    [pad(down('right') - down('left'), down('down') - down('up'), keys.has('key: '))],
    'Keyboard · Arrow keys and Space',
  )
}
window.addEventListener('keydown', focusedKey(keyboard))
window.addEventListener('keyup', focusedKey(keyboard))
function pause() {
  stop()
  show([], 'Input paused. Choose a source to resume.')
}
window.addEventListener('blur', pause)
window.addEventListener('pagehide', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
physical(unfiltered.physical)
active(sampler.levels)

const calibration = () => ({
  deadZone: zone.valueAsNumber,
  live,
  measuring: !!measurement,
  suggestion: apply.hidden ? null : Number(apply.value),
})
const axis = { type: 'number', minimum: -1, maximum: 1 }
export const automation = appAutomation({
  prefix: 'pad',
  commands: [
    command(
      'calibration',
      'Read calibration',
      'Get dead zone percent, measurement state and suggested minimum without device names or physical input.',
      {},
      [],
      calibration,
      { readOnly: true },
    ),
    command(
      'dead_zone',
      'Set dead zone',
      'Ignore stick movement at or below this percentage.',
      { percent: { type: 'integer', minimum: 0, maximum: 60 } },
      ['percent'],
      ({ percent }) => {
        zone.value = String(percent)
        calibrate()
        return calibration()
      },
    ),
    command(
      'simulate',
      'Simulate a stick',
      'Send a virtual left stick and primary button through both samplers. Positive y points down. Stops live polling.',
      { x: axis, y: axis, pressed: { type: 'boolean' } },
      ['x', 'y'],
      ({ x, y, pressed }) => {
        stop()
        sampler.sample([pad(0, 0, false)])
        virtual = { source: 'script', reading: pad(Number(x), Number(y), pressed === true) }
        showVirtual()
        return { active: Object.fromEntries(sampler.levels) }
      },
    ),
    command('stop', 'Stop input', 'Stop polling or simulation and release held controls.', {}, [], () => {
      stop()
      show([], 'Stopped.')
      return calibration()
    }),
  ],
})
offerPage(automation)
find<HTMLButtonElement>('#script').onclick = scriptDialog(automation, 'calibration()')
