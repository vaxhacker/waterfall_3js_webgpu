import { readLane } from '@waterfallmusic/sdk/devices/riffle-state'
import { transform } from '@waterfallmusic/sdk/devices/riffle-tone'
import type { AudioFrame, Patch } from '@waterfallmusic/sdk/devices/types'

function pattern(p: Patch, side: 'left' | 'right') {
  const order = readLane(p, side)
  const direction = readLane(p, side === 'left' ? 'leftDir' : 'rightDir')
  const repeats = readLane(p, 'stutter')
  const gate = readLane(p, 'gate')
  const pitch = readLane(p, 'pitch')
  const shift = readLane(p, 'shift')
  const amp = readLane(p, 'amp')
  const pan = readLane(p, 'pan')
  const held = Math.min(order.length, p.freeze ?? 0) - 1
  return order.map((_, i) => {
    const slot = held >= 0 ? held : i
    const fx = p.freezeFx ? slot : i
    const position = p.panOn === 0 ? 0 : (pan[fx] ?? 0) / 100
    // Balance each side independently. Linking the grids never combines the signals.
    const balance = Math.sqrt(1 + (side === 'left' ? -position : position))
    return {
      source: (order[slot] ?? slot + 1) - 1,
      reverse: direction[slot] === 1,
      repeats: p.stutterOn === 0 ? 1 : (repeats[fx] ?? 1),
      gate: p.gateOn === 0 ? 1 : (gate[fx] ?? 100) / 100,
      pitch: p.pitchOn === 0 ? 0 : (pitch[fx] ?? 0),
      shift: p.shiftOn === 0 ? 0 : (shift[fx] ?? 0),
      level: direction[slot] === 2 ? 0 : balance * (p.ampOn === 0 ? 1 : (amp[fx] ?? 100) / 100),
    }
  })
}

type Slice = ReturnType<typeof pattern>[number]

/** A run through adjacent source slices needs no splices, even across a bar line. */
function continuous(a: Slice, b: Slice, advance: number) {
  return (
    a.level > 0 &&
    b.level > 0 &&
    a.gate === 1 &&
    b.gate > 0 &&
    !a.pitch &&
    !b.pitch &&
    !a.shift &&
    !b.shift &&
    a.repeats === 1 &&
    b.repeats === 1 &&
    a.reverse === b.reverse &&
    b.source + advance === a.source + (a.reverse ? -1 : 1)
  )
}

function ramp(samples: Float32Array, at: number, stride: number, count: number, from: number, to: number) {
  for (let i = 0; i < count; i++) {
    const u = i / count
    samples[at] = (samples[at] ?? 0) * (from + (to - from) * u * u * (3 - 2 * u))
    at += stride
  }
}

/** Read the same fragment for every repeat. Round each boundary separately so
 * fractional slices and fast rolls never move the next attack off the grid. */
function play(
  input: Float32Array,
  output: Float32Array,
  slice: Slice,
  tail: boolean,
  rate: number,
  smooth: number,
  entry: number,
  release: boolean,
) {
  const { repeats, reverse, level } = slice
  const open = Math.round(output.length * slice.gate)
  if (!level || !open || !input.length) {
    output.fill(0)
    return
  }

  const size = Math.max(1, Math.round(input.length / repeats))
  // The tail of a backwards slice is at the beginning of the input.
  const first = tail !== reverse ? input.length - size : 0
  const boundary = (r: number) => Math.round((output.length * r) / repeats)
  for (let r = 0; r < repeats; r++) {
    const a = boundary(r)
    const b = Math.min(open, boundary(r + 1))
    for (let i = a; i < b; i++) {
      const offset = Math.min(i - a, size - 1)
      output[i] = input[first + (reverse ? size - 1 - offset : offset)] ?? 0
    }
  }
  output.fill(0, open)
  if (slice.pitch || slice.shift) transform(output, 0, open, rate, slice.pitch, slice.shift)
  if (level !== 1) for (let i = 0; i < open; i++) output[i] = (output[i] ?? 0) * level

  if (!smooth) return
  for (let r = 0; r < repeats; r++) {
    const a = boundary(r)
    const b = Math.min(open, boundary(r + 1))
    if (a >= b) continue
    const fade = Math.min(smooth, Math.floor((b - a - 1) / 2))
    // Interpolate gain on an unbroken run. Fade to silence only at an actual cut.
    if (r || entry !== level) ramp(output, a, 1, fade, r ? 0 : entry / level, 1)
    if (r + 1 < repeats || open < output.length || release) ramp(output, b - 1, -1, fade, 0, 1)
  }
}

export function render(p: Patch, frame: AudioFrame) {
  const cycles = (frame.bars ?? 1) * (1 << (p.division ?? 0))
  const smooth = Math.round((frame.rate * 0.025 * (p.smooth ?? 5)) / 100)
  const gain = 10 ** ((p.gain ?? 0) / 20)
  const wet = (p.wet ?? 100) / 100
  for (const side of ['left', 'right'] as const) {
    const output = frame[side]
    const slices = pattern(p, side)
    const steps = slices.length
    if (
      !wet ||
      slices.every(
        (s, i) =>
          s.source === i &&
          !s.reverse &&
          s.repeats === 1 &&
          s.gate === 1 &&
          !s.pitch &&
          !s.shift &&
          s.level === 1,
      )
    ) {
      if (gain !== 1) for (let i = 0; i < output.length; i++) output[i] = (output[i] ?? 0) * gain
      continue
    }

    // Each bus and pass arrives separately. Read only its original samples,
    // even when an earlier destination has already overwritten the source.
    const input = output.slice()
    const edge = (i: number) => Math.round((i * input.length) / (cycles * steps))
    for (let cycle = 0; cycle < cycles; cycle++) {
      const previous = cycle ? cycle - 1 : frame.loop ? cycles - 1 : 0
      for (const [i, slice] of slices.entries()) {
        const before = slices[(i + steps - 1) % steps] ?? slice
        const after = slices[(i + 1) % steps] ?? slice
        const slot = cycle * steps + i
        // On a one-shot pass the final step cannot soften the first attack.
        const entry =
          !frame.loop && slot === 0
            ? slice.level
            : continuous(before, slice, i ? 0 : steps)
              ? before.level
              : 0
        const release =
          (frame.loop || slot + 1 < cycles * steps) && !continuous(slice, after, i + 1 === steps ? steps : 0)
        const tail = p.tail !== 0 && slice.repeats > 1
        const source = (tail ? previous : cycle) * steps + slice.source
        play(
          input.subarray(edge(source), edge(source + 1)),
          output.subarray(edge(slot), edge(slot + 1)),
          slice,
          tail,
          frame.rate,
          smooth,
          entry,
          release,
        )
      }
    }
    // A linear blend preserves unity wherever dry and shuffled audio coincide.
    if (wet !== 1 || gain !== 1)
      for (let i = 0; i < output.length; i++)
        output[i] = ((input[i] ?? 0) * (1 - wet) + (output[i] ?? 0) * wet) * gain
  }
}
