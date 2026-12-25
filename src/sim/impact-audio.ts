import type { AudioDesign } from './audio-design'
import type { audioNodes } from './audio-nodes'
import { atEar, type Contact, WaterContacts, type WaterListener } from './water-listener'

/** A broad low pressure pulse under a shorter rush of fine droplets. Deep
 * pools leave a longer, darker wash. Stone shortens the pulse and throws
 * more of it into the upper band. Both layers feed the existing Falls strip. */
export function splashShape(frame: WaterListener, hit: Contact) {
  const { ear, depth, stone, flow, height } = frame
  const { pan, distance } = atEar(ear, hit.x, hit.z, hit.radius)
  const size = Math.min(1, hit.radius / .8)
  const hard = hit.surge ? stone : 0
  const force = hit.surge ? .66 + .21 * flow + .13 * height : .72
  const power = Math.sqrt(hit.strength) * force / (1 + .034 * distance)
  return {
    pan,
    power,
    body: (425 - 176 * depth + 112 * hard) * (1.3 - .5 * size),
    hiss: (2590 + 1310 * hard + 920 * height) / (1 + .014 * distance),
    seconds: (.17 + .26 * depth + .36 * size) * (1 - .27 * hard),
  }
}

export function splashVoices(nodes: ReturnType<typeof audioNodes>, noise: AudioBuffer, water: AudioNode) {
  const { ctx, gain, filter, pan } = nodes
  const reader = new WaterContacts()
  // Clock these limits in real seconds: rapid drags and accelerated physics
  // should neither build a queue nor drive the same pulse dozens of times.
  let nextSurge = 0, nextRing = 0
  const ends: number[] = []
  function update(s: AudioDesign, frame?: WaterListener) {
    if (!frame) return reader.reset()
    const now = ctx.currentTime
    reader.sample(frame.sim, hit => {
      if (now < (hit.surge ? nextSurge : nextRing)) return
      for (let i = ends.length - 1; i >= 0; i--) if (ends[i]! <= now) ends.splice(i, 1)
      if (ends.length >= 4) return
      const shape = splashShape(frame, hit)
      const power = shape.power * (s.audioResponse / 100) / Math.sqrt(1 + ends.length)
      if (!(power > .003)) return
      if (hit.surge) nextSurge = now + .11
      else nextRing = now + .065
      const start = now + .006
      ends.push(start + shape.seconds)
      const place = pan(shape.pan)
      place.connect(water)
      // Take different lengths from the existing noise. A deterministic
      // offset keeps clicks and splashes out of the score's random sequence.
      const offset = Math.abs(hit.time * .61 + hit.x * .13 + hit.z * .17) % 2
      function wash(bright: boolean, level: number) {
        if (!level) return
        const sound = nodes.track(ctx.createBufferSource())
        sound.buffer = noise
        sound.playbackRate.value = bright ? 1.26 : .77
        const at = start + (bright ? .011 : 0)
        const decay = shape.seconds * (bright ? .72 : 1)
        const amp = gain(0)
        amp.gain.setValueAtTime(0, at)
        amp.gain.linearRampToValueAtTime(level * power, at + (bright ? .015 : .006))
        amp.gain.exponentialRampToValueAtTime(.00001, at + decay)
        amp.gain.linearRampToValueAtTime(0, at + decay + .005)
        const low = filter('lowpass', Math.min(ctx.sampleRate * .45, bright ? shape.hiss : shape.body))
        low.Q.value = -3
        sound.connect(filter('highpass', bright ? 850 : 55)).connect(low).connect(amp).connect(place)
        sound.start(at, offset + (bright ? 1 : 0))
        sound.stop(at + decay + .006)
      }
      wash(false, .007 * s.audioRoar)
      wash(true, .012 * s.audioSpray)
    })
  }
  return { update, reset: () => reader.reset() }
}
