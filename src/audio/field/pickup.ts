/** Normalized placement and capsule response. Angles are in degrees,
 * height in metres, pan in [-1, 1] and position in [0, 1]. */
export interface PickupMic {
  single: boolean
  model: { pattern: string, focus: number, width: number }
  x: number
  depth: number
  height: number
  aim: number
  tilt: number
  pan: number
  width: number
}

// Also serialized into the worklet. Keep this kernel self-contained.
// Quad L/R rows occupy 0..7 and stereo L/R rows occupy 8..11.
export function channelWeights(t: Float64Array, mic: PickupMic, gain: number, shade = 0) {
  const { model: m, x, depth, height, aim, tilt, pan, width } = mic
  const rad = Math.PI / 180
  const limit = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
  const z = depth * 2 - 1
  const horizontal = (x - .5) * 2
  const widthScale = width * m.width
  // A stereo rig's left and right turn with its stand. Single capsules
  // keep the recording's stereo perspective when their pickup cone turns.
  const rotation = m.pattern === 'sphere' || m.pattern === 'pair' ? aim * rad : 0
  const forward = m.focus ? aim * rad : 0
  const sharpness = m.pattern === 'dish' ? 12 : m.pattern === 'beam' ? 6 : 1.35
  // A lone directional capsule already rejects the rear pair. Give it
  // stereo headroom on quad takes too, without normalizing away aim or tilt.
  const directional = m.pattern === 'heart' || m.pattern === 'dynamic' || m.pattern === 'beam' || m.pattern === 'dish'
  const quad = mic.single && directional ? .94 : .59
  const elevation = tilt * rad
  const h = Math.cos(elevation)
  for (const count of [2, 4]) {
    const o = count === 2 ? 8 : 0
    for (let j = 0; j < count; j++) {
      // Order the inputs front left, front right, rear left, rear right. Measure
      // bearing from the forward axis so a centred stand sees the front pair at ±45°.
      // Stereo uses just that pair.
      const side = j % 2 ? 1 : -1, front = j < 2 ? 1 : -1
      const dx = side - .56 * horizontal, dz = front - .55 * z
      const bearing = Math.atan2(dx, dz)
      const distanceToChannel = Math.hypot(dx, dz)
      // Horizontal units span 3.5 m each. With the mic centred, level and 1.85 m
      // high, the front channels arrive at ±45° with no elevation. Aim a figure
      // eight 45° right and the left channel lands at cos(90°) = 0. Turning the
      // mic 180° reverses polarity.
      const rise = Math.atan2((front > 0 ? 1.85 : .65) - height, 3.5 * distanceToChannel)
      const dot = limit(h * Math.cos(rise) * Math.cos(bearing - forward) + Math.sin(elevation) * Math.sin(rise), -1, 1)
      // Lateral sound loses treble gradually. A ribbon has two equal
      // faces. A single-ended capsule keeps the shading behind it.
      if (count === 4 && t.length >= 22) {
        const face = m.pattern === 'eight' ? Math.abs(dot) : Math.max(0, dot)
        t[18 + j] = 10 ** (-shade * (1 - face) ** 2 / 20) - 1
      }
      let polar = 1
      // The two lobes of a ribbon have opposite polarity and a side null.
      if (m.pattern === 'eight') polar = dot
      else if (m.focus) polar = 1 - m.focus + m.focus * ((1 + dot) * .5) ** sharpness
      // At ±45°, multiplying by sqrt(2) pans the two sources fully apart at unit width.
      // The square roots below split power between ears. Their squared gains sum to
      // scale² at every pan position.
      const u = Math.sin(bearing - rotation) * Math.SQRT2
      const stereo = limit(u * widthScale * (1 - Math.abs(pan)) + pan, -1, 1)
      const near = limit(1.37 / Math.max(.82, distanceToChannel), .56, 1.38)
      const scale = gain * polar * near * (count === 4 ? quad : .94)
      t[o + j] = scale * Math.sqrt((1 - stereo) * .5)
      t[o + count + j] = scale * Math.sqrt((1 + stereo) * .5)
    }
  }
}

// Preview the capsule at nominal trim, even when bypassed. Magnitude
// combines both ears so a pan change cannot masquerade as extra pickup.
export function pickupWeights(mic: PickupMic | null, channels: 2 | 4) {
  const rows = new Float64Array(12)
  if (mic) channelWeights(rows, mic, .86)
  const offset = channels === 2 ? 8 : 0
  return Array.from({ length: channels }, (_, i) =>
    Math.hypot(rows[offset + i] ?? 0, rows[offset + i + channels] ?? 0))
}
