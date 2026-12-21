import { atAudioTime } from './audio-nodes'
import type { ScriptureDesign } from './scripture-design'
import type { VoiceNodes } from './voice'

interface Phrase {
  at: number
  until: number
}

export function bloomShape(s: ScriptureDesign) {
  const attack = Math.max(.003, s.audioScriptureAttack / 1000)
  // Let the last consonant reach the slower tap, even at double speed.
  const hold = Math.max(attack, s.audioScriptureLeft / 1000, s.audioScriptureRight / 1000)
  return { floor: 1 - s.audioScriptureDuck / 100, attack, hold, release: s.audioScriptureRelease / 1000 }
}

export function bloomAt(shape: ReturnType<typeof bloomShape>, elapsed: number) {
  if (elapsed <= 0) return shape.floor
  if (elapsed < shape.attack) return shape.floor + (1 - shape.floor) * elapsed / shape.attack
  return Math.max(0, 1 - Math.max(0, elapsed - shape.hold) / shape.release)
}

// Two independent mono loops. Duplicate each tap into the opposite ear
// with the complementary gain, so changing width leaves (L+R)/2 intact.
function echoes(nodes: VoiceNodes, input: GainNode, output: GainNode) {
  const { ctx, gain, filter, initialize, set } = nodes
  const bass = filter('highpass', 94)
  bass.Q.value = -3
  const merge = ctx.createChannelMerger(2)
  const wet = gain(0)
  const envelope = gain(0)
  input.connect(bass)
  merge.connect(wet).connect(envelope).connect(output)
  const taps = [0, 1].map(side => {
    const delay = ctx.createDelay(1.8)
    const loop = gain(0)
    const tone = filter('lowpass', Math.min(5200, ctx.sampleRate * .42))
    tone.Q.value = -3
    bass.connect(delay)
    delay.connect(tone).connect(loop).connect(delay)
    const direct = gain(1)
    const cross = gain(0)
    delay.connect(direct).connect(merge, 0, side)
    delay.connect(cross).connect(merge, 0, 1 - side)
    return { side, delay, loop, direct, cross }
  })
  let initial = true
  function mix(s: ScriptureDesign) {
    const move = initial ? initialize : set
    const width = s.audioScriptureWidth / 100
    const feedback = s.audioScriptureFeedback / 100
    for (const tap of taps) {
      move(tap.delay.delayTime, (tap.side ? s.audioScriptureRight : s.audioScriptureLeft) / 1000)
      move(tap.loop.gain, feedback)
      move(tap.direct.gain, .5 * (1 + width))
      move(tap.cross.gain, .5 * (1 - width))
    }
    move(wet.gain, s.audioScriptureWet * .006 * (1 - .68 * feedback))
    initial = false
  }
  function disconnect() {
    input.disconnect(bass)
    bass.disconnect()
    for (const tap of taps) {
      tap.loop.disconnect()
      tap.delay.disconnect()
    }
    merge.disconnect()
    envelope.disconnect()
  }
  return { mix, disconnect, gain: envelope.gain }
}

export function hold(param: AudioParam, now: number) {
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now)
  else {
    const value = param.value
    param.cancelScheduledValues(now)
    param.setValueAtTime(value, now)
  }
}

// No echo nodes remain connected throughout a long pause. A seek fades
// the previous pair out on the audio clock and starts with clean memory.
export function scriptureDelay(nodes: VoiceNodes, output: GainNode) {
  const { ctx } = nodes
  const input = nodes.gain(1)
  let pair: ReturnType<typeof echoes> | undefined
  const fading = new Set<() => void>()
  let shape: ReturnType<typeof bloomShape>
  let retire: (() => void) | undefined
  let end = 0
  let wet = 0
  let duck = 0
  let attack = 0
  let release = 0
  let slow = 0
  let left = 0
  let right = 0
  let feedback = 0
  let width = 0
  function retireAtEnd() {
    retire = undefined
    if (ctx.currentTime < end) {
      retire = atAudioTime(ctx, end, retireAtEnd)
      return
    }
    pair?.disconnect()
    pair = undefined
  }

  function clear(immediate = false) {
    if (immediate) for (const finish of fading) finish()
    if (!pair) return
    retire?.()
    retire = undefined
    const old = pair
    pair = undefined
    if (immediate) return old.disconnect()
    const now = ctx.currentTime
    hold(old.gain, now)
    old.gain.linearRampToValueAtTime(0, now + .015)
    const cancel = atAudioTime(ctx, now + .02, finish)
    function finish() {
      cancel()
      fading.delete(finish)
      old.disconnect()
    }
    fading.add(finish)
  }

  function update(s: ScriptureDesign, active?: Phrase, queued?: Phrase, changed = false) {
    const now = ctx.currentTime
    if (!active || !s.audioScriptureWet) return clear()
    const longest = Math.max(s.audioScriptureLeft, s.audioScriptureRight)
    if (!pair && (queued ?? active).until + (Math.max(s.audioScriptureAttack, longest) +
      s.audioScriptureRelease) / 1000 <= now) return
    const revise = changed || !pair || duck !== s.audioScriptureDuck || attack !== s.audioScriptureAttack
      || release !== s.audioScriptureRelease || slow !== longest
    if (!revise && wet === s.audioScriptureWet && left === s.audioScriptureLeft && right === s.audioScriptureRight
      && width === s.audioScriptureWidth && feedback === s.audioScriptureFeedback) return
    wet = s.audioScriptureWet
    left = s.audioScriptureLeft
    right = s.audioScriptureRight
    feedback = s.audioScriptureFeedback
    width = s.audioScriptureWidth
    if (!revise) return pair?.mix(s)
    duck = s.audioScriptureDuck
    attack = s.audioScriptureAttack
    release = s.audioScriptureRelease
    slow = longest
    shape = bloomShape(s)
    end = (queued ?? active).until + shape.hold + shape.release
    if (end <= now) return clear()
    pair ??= echoes(nodes, input, output)
    pair.mix(s)
    const gain = pair.gain
    hold(gain, now)
    const ramp = (value: number, at: number) => {
      if (at > now) gain.linearRampToValueAtTime(value, at)
    }
    function schedule(run: Phrase, limit: number) {
      const t = run.until
      const next = Math.min(now + .012, limit)
      ramp(bloomAt(shape, next - t), next)
      if (t > next && t <= limit) ramp(shape.floor, t)
      if (t + shape.attack > next && t + shape.attack <= limit) ramp(1, t + shape.attack)
      if (t + shape.hold > next && t + shape.hold <= limit) ramp(1, t + shape.hold)
      if (limit > next) ramp(bloomAt(shape, limit - t), limit)
    }
    if (queued) {
      schedule(active, Math.min(active.until + shape.hold + shape.release, queued.at - .022))
      // Stay quiet through a long gap, then open at the ducked level.
      const pre = queued.at - .022
      ramp(bloomAt(shape, pre - active.until), pre)
      ramp(shape.floor, queued.at)
      ramp(shape.floor, queued.until)
      ramp(1, queued.until + shape.attack)
      ramp(1, queued.until + shape.hold)
      ramp(0, end)
    } else schedule(active, end)
    retire ??= atAudioTime(ctx, end, retireAtEnd)
  }

  function bloom(phrase: Phrase | undefined, now: number) {
    if (!pair || !phrase || now < phrase.at) return 0
    return wet * .01 * bloomAt(shape, now - phrase.until)
  }
  return { input, clear, update, bloom }
}
