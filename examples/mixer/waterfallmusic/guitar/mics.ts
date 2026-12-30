import { channelWeights } from '@waterfallsim/studio/audio/field/pickup'
import { fieldFrame } from '@waterfallsim/studio/scene/field-mic-design'
import { deskMix, type RigFrame } from '@waterfallmusic/sdk/guitar/design'

// Offline stereo input from the two speaker paths. Field Recorder owns
// placement, solo, mute, pattern, rotation and panning. Reproduce its
// static colour and head-shadow filters here without loading a worklet.
// Keep the Cabinet's short wall reflections instead of a scene reverb.
export function micDesk(rate: number, patch: RigFrame) {
  const { mics } = fieldFrame(deskMix(patch))
  const db = (v: number) => 10 ** (0.05 * v)
  const ease = (hz: number) => -Math.expm1(-2 * Math.PI * Math.min(0.43, hz / rate))
  const low = ease(270),
    high = ease(3700),
    shadow = ease(850)
  const lag = Math.max(1, Math.round(0.00018 * rate))
  const energy = mics.reduce((total, m) => total + (m ? Math.min(1, db(m.level) ** 2) : 0), 0)
  const headroom = 0.86 / Math.sqrt(Math.max(1, energy))
  const voices = mics
    .filter(m => m !== null)
    .map(mic => {
      const { model, x, depth, height } = mic
      const distance = Math.min(1, Math.hypot((x - 0.5) * 1.25, depth - 0.89, (height - 1.5) / 10))
      const w = new Float64Array(12)
      channelWeights(w, mic, headroom * db(mic.level))
      const body = db(model.body + (model.focus ? 1.8 * (1 - distance) : 0)) - 1
      const air = db(model.air - 4.7 * distance + 0.3 * (height - 1.5)) - 1
      const top = ease(model.top * (1 - 0.43 * distance)),
        cut = ease(model.cut)
      const cross =
        model.group === 'Spatial' && model.pattern === 'pair'
          ? 0.2 * Math.min(1, mic.width) * (1 - Math.abs(mic.pan))
          : 0
      function colour() {
        let dc = 0,
          bass = 0,
          treble = 0,
          lp = 0
        return (v: number) => {
          dc += cut * (v - dc)
          const y = v - dc
          bass += low * (y - bass)
          treble += high * (y - treble)
          lp += top * (y + body * bass + air * (y - treble) - lp)
          return lp
        }
      }
      return {
        w,
        cross,
        side: new Float32Array(lag),
        at: 0,
        dark: 0,
        l: colour(),
        r: colour(),
        direct: 1 - 0.46 * distance,
        send: mic.send * (0.45 + 1.3 * distance),
      }
    })
  const size = Math.ceil(rate * 0.02) + 2
  const wet = patch.audioCabRoom * 0.003
  function room() {
    const line = new Float64Array(size)
    let at = 0
    function read(t: number) {
      const n = t * rate,
        j = Math.floor(n),
        i = (at + size - j) % size
      return line[i]! + (n - j) * (line[(i || size) - 1]! - line[i]!)
    }
    return (x: number) => {
      line[at] = x
      const y = read(0.0043) - 0.56 * read(0.0097) + 0.28 * read(0.0161)
      at = (at + 1) % size
      return wet * y
    }
  }
  const roomL = room(),
    roomR = room()
  const out = { left: 0, right: 0, tick }
  function tick(l: number, r: number) {
    let left = 0,
      right = 0,
      sendL = 0,
      sendR = 0
    for (const v of voices) {
      const w = v.w
      let a = v.l(w[8]! * l + w[9]! * r),
        b = v.r(w[10]! * l + w[11]! * r)
      if (v.cross) {
        const offset = v.cross * v.side[v.at]!
        v.dark += shadow * (a - b - v.dark)
        v.side[v.at] = v.dark
        v.at = (v.at + 1) % lag
        a -= offset
        b += offset
      }
      left += v.direct * a
      right += v.direct * b
      sendL += v.send * a
      sendR += v.send * b
    }
    out.left = left + roomL(sendL)
    out.right = right + roomR(sendR)
  }
  return out
}
