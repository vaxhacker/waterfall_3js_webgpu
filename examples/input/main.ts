import { GamepadSampler, focusedKey, keySource, sourceLabel, type PadSnapshot } from '@waterfallsim/sdk/input'
import { requiredElements } from '@waterfallsim/sdk/dom'

const find = requiredElements(document)
const status = find('#status')
const connect = find('#connect')
const zone = find<HTMLInputElement>('#zone')
const unfiltered = new GamepadSampler()
const sampler = new GamepadSampler()
const keys = new Set<string>()
let live = false
let frame = 0
let step = 0
let pointer: number | undefined
let virtual: PadSnapshot | undefined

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
  if (virtual) show([virtual], 'Virtual stick · Release to return to center.')
}
zone.oninput = calibrate
calibrate()

function show(pads: readonly (PadSnapshot | null)[], message = '') {
  // Both columns use the SDK's stick normalization. Only the right column
  // suppresses drift and waits for held controls to return to neutral.
  unfiltered.sample(pads)
  const reading = sampler.sample(pads, { deadZone: zone.valueAsNumber / 100 })
  physical(unfiltered.physical)
  active(reading.levels)
  const name = message || reading.names.join(' · ') || 'Press a button on your gamepad to connect.'
  if (name !== status.textContent) status.textContent = name
}

function stop() {
  live = false
  pointer = undefined
  virtual = undefined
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
    connect.setAttribute('aria-pressed', 'true')
    connect.textContent = 'Stop gamepad'
    poll()
  }
}

function pad(x: number, y: number, pressed: boolean): PadSnapshot {
  return { id: 'Test pad', connected: true, index: 0, mapping: 'standard',
    buttons: [{ pressed, value: Number(pressed) }], axes: [x, y] }
}

// Mouse and touch follow the same connection path as the keyboard and demo.
function drag(event: PointerEvent) {
  if (pointer !== event.pointerId) return
  const matrix = stick.getScreenCTM()
  if (!matrix) return
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
  const scale = Math.max(50, Math.hypot(point.x, point.y))
  virtual = pad(point.x / scale, point.y / scale, false)
  show([virtual], 'Virtual stick · Release to return to center.')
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
  if (reading) show(reading.pads, (step + 1) + ' / 4 · ' + reading.hint)
  step = (step + 1) % demo.length
}

function keyboard(event: KeyboardEvent) {
  // Release the key we accepted even if a modifier changed while held.
  const source = event.type === 'keyup' ? 'key:' + event.key.toLowerCase() : keySource(event)
  if (live || !source || !(source.startsWith('key:arrow') || source === 'key: ')) return
  if (event.type === 'keydown') {
    if (event.repeat || event.target === zone || (source === 'key: ' && event.target instanceof HTMLButtonElement)) return
    if (!keys.size) {
      stop()
      sampler.sample([pad(0, 0, false)])
    }
    keys.add(source)
  } else if (!keys.delete(source)) return
  event.preventDefault()
  const down = (direction: string) => Number(keys.has('key:arrow' + direction))
  show([pad(down('right') - down('left'), down('down') - down('up'), keys.has('key: '))], 'Keyboard · Arrow keys and Space')
}
window.addEventListener('keydown', focusedKey(keyboard))
window.addEventListener('keyup', focusedKey(keyboard))
window.addEventListener('blur', () => {
  stop()
  show([], 'Input paused. Choose a source to resume.')
})
window.addEventListener('pagehide', stop)
physical(unfiltered.physical)
active(sampler.levels)
