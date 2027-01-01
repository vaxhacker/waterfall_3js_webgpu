import { splitHigh, studioVoice, tuneBell } from '@waterfallmusic/sdk/guitar/voicing'
import { channelWeights } from '@waterfallmusic/sdk/guitar/pickup'
import { fieldFrame } from '@waterfallmusic/sdk/guitar/field-mic-design'
import { deskMix, type RigFrame } from '@waterfallmusic/sdk/guitar/design'

// Both speaker paths feed the Cabinet’s own eight stands. Match the
// Field Recorder geometry, solo, mute, pickup, rotation, pan and its
// static colour and head-shadow filters here without loading a worklet.
// Keep the Cabinet's short wall reflections instead of a scene reverb.
export function micDesk(rate: number, patch: RigFrame) {
  const { mics } = fieldFrame(deskMix(patch))
  // Cabinet builds a new desk for a patch. Skip all optional filter
  // state when an older song uses the original response.
  const split = patch.audioCabResponse >= 0.5 ? splitHigh(rate) : undefined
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
      const w = new Float64Array(28)
      const { studio, voice } = mic
      const trim = headroom * db(mic.level)
      channelWeights(w, mic, trim, studio ? voice.shade : 0)
      tuneBell(w, rate, voice, studio, trim)
      let body = db(model.body + (model.focus ? 1.8 * (1 - distance) : 0)) - 1
      let air = db(model.air - 4.7 * distance + 0.3 * (height - 1.5)) - 1
      if (studio) {
        body = (1 + body) * db(voice.proximity * (1 - distance) ** 3) - 1
        air = (1 + air) * db(voice.sheen) - 1
      }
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
        response: studio ? studioVoice(rate) : undefined,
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
    const hl = split ? split(0, l) : 0,
      hr = split ? split(1, r) : 0
    for (const v of voices) {
      const w = v.w
      let x = w[8]! * l + w[9]! * r,
        y = w[10]! * l + w[11]! * r
      if (v.response) {
        x += w[18]! * (w[8]! * hl) + w[19]! * (w[9]! * hr)
        y += w[18]! * (w[10]! * hl) + w[19]! * (w[11]! * hr)
      }
      let a = v.l(x),
        b = v.r(y)
      if (v.response) {
        v.response.tick(a, b, w)
        a = v.response.left
        b = v.response.right
      }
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
