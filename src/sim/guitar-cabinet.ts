import type { RigFrame } from '@waterfallsim/studio/scene/guitar-design'
import type { RigFilter } from '@waterfallsim/studio/scene/guitar-filter'

// Synthetic speaker-to-mic responses. Shared path up to the split, then
// independent mic coloration and arrival time. No microphone changes load.
export function cabinetStage(rate: number, f: RigFilter) {
  const { smooth, section, db } = f
  const floor = section('high'), body = section('peak'), breakUp = section('peak')
  const notch = section('peak'), roll = section('low'), air = section('low')
  const room = smooth(), blend = smooth(), delay = smooth()
  function mic() {
    const angle = section('low'), presence = section('peak'), near = section('bass')
    function set(dynamic: boolean, pos: number) {
      angle.set((pos === 1 ? 3550 : pos === 2 ? 5100 : 11500) * (dynamic ? .87 : 1.12))
      presence.set(dynamic ? 2550 : 3800, 1.6, db((dynamic ? 2.6 : 1) - (pos === 1 ? 2 : 0)))
      near.set(180, .71, db(pos === 2 ? -1 : dynamic ? 2 : .4))
    }
    return { set, tick: (x: number) => near.tick(presence.tick(angle.tick(x))) }
  }
  const first = mic(), second = mic()
  const size = Math.ceil(.02 * rate) + 2
  const a = new Float64Array(size), b = new Float64Array(size)
  let write = 0
  function read(line: Float64Array, samples: number) {
    const n = Math.floor(samples), i = (write - n + size) % size
    return line[i]! + (samples - n) * (line[(i || size) - 1]! - line[i]!)
  }
  function update(s: RigFrame) {
    const i = Math.round(s.audioCabSpeaker), pos = Math.round(s.audioCabPosition)
    const dynamic = s.audioCabMic < .5
    floor.set([118, 94, 86, 102, 54][i]!, [.88, 1.1, 1, 1.42, 1.23][i]!)
    body.set([580, 480, 360, 430, 240][i]!, 1.45, db([-4, -3, -2, -5, 2][i]!))
    breakUp.set([2650, 2150, 1820, 1700, 1230][i]!, 1.65, db(i === 4 ? 2 : 4))
    notch.set([4100, 3450, 3010, 2850, 2080][i]!, 3, db(-5))
    roll.set([5500, 4850, 4550, 4150, 3400][i]!, .8)
    air.set(6200)
    first.set(dynamic, pos)
    second.set(!dynamic, pos === 0 ? 1 : 0)
    room.set((pos === 2 ? .13 : 0) + s.audioCabRoom * (pos === 2 ? .005 : .003))
    blend.set(s.audioCabBlend * .01)
    delay.set(s.audioCabDelay * rate / 1000)
  }
  function tick(x: number) {
    const cone = air.tick(roll.tick(notch.tick(breakUp.tick(body.tick(floor.tick(x))))))
    const direct = first.tick(cone)
    b[write] = second.tick(cone)
    const combined = direct + blend.tick() * (read(b, delay.tick()) - direct)
    a[write] = combined
    const wet = combined + room.tick() * (read(a, .0043 * rate) - .56 * read(a, .0097 * rate) + .28 * read(a, .0161 * rate))
    write = (write + 1) % size
    return wet
  }
  return { update, tick }
}
