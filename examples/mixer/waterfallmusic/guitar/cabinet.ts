import { fieldCapture, type RigFrame } from '@waterfallmusic/sdk/guitar/design'
import { captures } from '@waterfallmusic/sdk/guitar/captures'
import { capturedCabinet } from '@waterfallmusic/sdk/guitar/convolution'
import { speakerMotion } from '@waterfallmusic/sdk/guitar/cone'
import type { RigFilter } from '@waterfallmusic/sdk/guitar/filter'

// Pair microphones from the same enclosure. The first three captures use
// different drivers in a mixed 4×12. The studio pair shares one driver.
export const companion = [2, 2, 0, 4, 3] as const
export function cabinetStage(rate: number, f: RigFilter, patch: RigFrame) {
  const capture = patch.audioCabCapture - 1
  const primary = captures[capture]
  const ir = primary ? capturedCabinet(rate, primary) : undefined
  const other =
    primary && patch.audioCabBlend
      ? capturedCabinet(
          rate,
          captures[patch.audioCabSecond ? patch.audioCabSecond - 1 : companion[capture]!]!,
        )
      : undefined
  const motion = speakerMotion(rate, patch.audioCabSpeaker, patch.audioCabMotion / 100)
  const { smooth, section, db } = f
  const floor = section('high'),
    body = section('peak'),
    breakUp = section('peak')
  const notch = section('peak'),
    roll = section('low'),
    air = section('low')
  const room = smooth(),
    blend = smooth(),
    delay = smooth()
  function mic() {
    const angle = section('low'),
      presence = section('peak'),
      near = section('bass')
    function set(dynamic: boolean, pos: number) {
      angle.set((pos === 1 ? 3550 : pos === 2 ? 5100 : 11500) * (dynamic ? 0.87 : 1.12))
      presence.set(dynamic ? 2550 : 3800, 1.6, db((dynamic ? 2.6 : 1) - (pos === 1 ? 2 : 0)))
      near.set(180, 0.71, db(pos === 2 ? -1 : dynamic ? 2 : 0.4))
    }
    return { set, tick: (x: number) => near.tick(presence.tick(angle.tick(x))) }
  }
  const first = mic(),
    second = mic()
  const size = Math.ceil(0.02 * rate) + 2
  const a = new Float64Array(size),
    b = new Float64Array(size)
  let write = 0
  function read(line: Float64Array, samples: number) {
    const n = Math.floor(samples),
      i = (write - n + size) % size
    return line[i]! + (samples - n) * (line[(i || size) - 1]! - line[i]!)
  }
  function update(s: RigFrame) {
    const i = Math.round(s.audioCabSpeaker),
      pos = ir ? 0 : Math.round(s.audioCabPosition)
    const dynamic = s.audioCabMic < 0.5
    floor.set([118, 94, 86, 102, 54][i]!, [0.88, 1.1, 1, 1.42, 1.23][i]!)
    body.set([580, 480, 360, 430, 240][i]!, 1.45, db([-4, -3, -2, -5, 2][i]!))
    breakUp.set([2650, 2150, 1820, 1700, 1230][i]!, 1.65, db(i === 4 ? 2 : 4))
    notch.set([4100, 3450, 3010, 2850, 2080][i]!, 3, db(-5))
    roll.set([5500, 4850, 4550, 4150, 3400][i]!, 0.8)
    air.set(6200)
    first.set(dynamic, pos)
    second.set(!dynamic, pos === 0 ? 1 : 0)
    room.set((pos === 2 ? 0.13 : 0) + s.audioCabRoom * (pos === 2 ? 0.005 : 0.003))
    blend.set(s.audioCabBlend * 0.01)
    delay.set((s.audioCabDelay * rate) / 1000)
  }
  update(patch)
  function tick(input: number) {
    const x = motion.tick(input)
    let direct: number
    if (ir) {
      direct = ir.tick(x)
      b[write] = other?.tick(x) ?? 0
    } else {
      const cone = air.tick(roll.tick(notch.tick(breakUp.tick(body.tick(floor.tick(x))))))
      // The stereo Field Recorder desk follows the two bare speakers.
      if (patch.audioCabCapture === fieldCapture) return cone
      direct = first.tick(cone)
      b[write] = second.tick(cone)
    }
    const combined = direct + blend.tick() * (read(b, delay.tick()) - direct)
    a[write] = combined
    const wet =
      combined +
      room.tick() * (read(a, 0.0043 * rate) - 0.56 * read(a, 0.0097 * rate) + 0.28 * read(a, 0.0161 * rate))
    write = (write + 1) % size
    return wet
  }
  return { tick }
}
