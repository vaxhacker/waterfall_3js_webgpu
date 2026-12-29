import { hold } from '@waterfallsim/sdk/audio/envelope'

/** Add a single mono signal to the left and subtract it from the right.
 * Changing its level moves the image without moving the center, even
 * halfway through a ramp. The original stereo pair stays on one wire. */
function sideReturn(output: AudioNode) {
  const ctx = output.context
  const side = ctx.createGain(), invert = ctx.createGain()
  side.channelCountMode = 'explicit'
  side.channelCount = 1
  invert.gain.value = -1
  const pair = ctx.createChannelMerger(2)
  side.connect(pair, 0, 0)
  side.connect(invert).connect(pair, 0, 1)
  pair.connect(output)
  return { side, close() { side.disconnect(); invert.disconnect(); pair.disconnect() } }
}

/** The original Side is already in the dry pair. Send just (width − 1)
 * times (L − R)/2 back to it. At unity this entire path can disappear. */
function difference(source: AudioNode, output: AudioNode) {
  const ctx = source.context
  const input = ctx.createGain(), split = ctx.createChannelSplitter(2)
  // Speakers upmix a single input to two identical ears before the split.
  input.channelCountMode = 'explicit'
  input.channelCount = 2
  source.connect(input).connect(split)
  const right = ctx.createGain(), level = ctx.createGain()
  right.gain.value = -1
  split.connect(level, 0)
  split.connect(right, 1).connect(level)
  level.connect(output)
  return { level, close() {
    source.disconnect(input)
    input.disconnect()
    split.disconnect()
    right.disconnect()
    level.disconnect()
  } }
}

/** Two early reflections of Mid. Keep low bass out of these reflections
 * alone. The dry pair, including any bass already in Side, is untouched. */
function reflections(source: AudioNode, output: AudioNode) {
  const ctx = source.context
  const mid = ctx.createGain()
  mid.channelCountMode = 'explicit'
  mid.channelCount = 1
  source.connect(mid)
  const highpass = () => {
    const cut = ctx.createBiquadFilter()
    cut.type = 'highpass'
    cut.frequency.value = 180
    cut.Q.value = 20 * Math.log10(Math.SQRT1_2)
    return cut
  }
  const first = highpass(), second = highpass()
  mid.connect(first).connect(second)
  const tap = (seconds: number) => {
    const delay = ctx.createDelay(.02)
    delay.delayTime.value = Math.round(seconds * ctx.sampleRate) / ctx.sampleRate
    return second.connect(delay)
  }
  const near = tap(.0073), far = tap(.0119), invert = ctx.createGain(), level = ctx.createGain()
  invert.gain.value = -1
  near.connect(level)
  far.connect(invert).connect(level)
  level.connect(output)
  return { level, close() {
    source.disconnect(mid)
    for (const node of [mid, first, second, near, far, invert, level]) node.disconnect()
  } }
}

type Schedule = (at: number, run: () => void) => () => void
const ramp = .01

/** Width and creation are ratios, trim is linear gain. No scene, device
 * or timer ownership here. The host schedules retirement on its audio clock. */
export function stereoImage(source: AudioNode, schedule: Schedule) {
  const ctx = source.context
  const output = ctx.createGain()
  source.connect(output)
  let returns: ReturnType<typeof sideReturn> | undefined
  let initial = true
  function move(param: AudioParam, target: number) {
    const now = ctx.currentTime
    if (initial) {
      param.value = target
      return
    }
    // A completed ramp can leave its last point far in the past. Anchor
    // the new slope at this block or the browser skips most of the fade.
    const value = param.value
    hold(param, now)
    param.setValueAtTime(value, now)
    param.linearRampToValueAtTime(target, now + ramp)
  }

  // Each branch owns its fade. Moving away from zero again before the
  // fade ends keeps the same filter history and cancels the pending close.
  function branch(make: typeof difference) {
    let path: ReturnType<typeof make> | undefined
    let cancel: (() => void) | undefined
    let last = 0
    function clear() {
      cancel?.()
      cancel = undefined
      path?.close()
      path = undefined
      last = 0
    }
    function set(value: number) {
      if (value === last) return
      last = value
      cancel?.()
      cancel = undefined
      if (!path) {
        returns ??= sideReturn(output)
        path = make(source, returns.side)
        path.level.gain.value = 0
      }
      move(path.level.gain, value)
      if (!value) cancel = schedule(ctx.currentTime + ramp, () => {
        cancel = undefined
        clear()
        release()
      })
    }
    return { set, clear, get active() { return !!path } }
  }
  const side = branch(difference), extra = branch(reflections)
  function release() {
    if (side.active || extra.active) return
    returns?.close()
    returns = undefined
  }
  let gain = 1
  function update(width: number, create: number, trim: number) {
    side.set((width - 1) / 2)
    extra.set(.35 * width * create / 2)
    if (gain !== trim) move(output.gain, trim)
    gain = trim
    initial = false
  }
  function clear() {
    extra.clear()
    release()
  }
  // A retired mixer can be reused. Forget both automations so a new
  // scene starts at its own width and trim on the very first sample.
  function retire() {
    side.clear()
    clear()
    output.gain.cancelScheduledValues(ctx.currentTime)
    output.gain.value = 1
    gain = 1
    initial = true
  }
  let closed = false
  function close() {
    if (closed) return
    closed = true
    retire()
    source.disconnect(output)
    output.disconnect()
  }
  return { output, update, clear, retire, close }
}
