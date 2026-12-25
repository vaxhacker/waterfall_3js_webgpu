import { metalCenter, type metalDials } from '../../../simulation/instruments/metal/metal-design'

// A three-second model of the filter centre, before ring modulation. Give
// the cross-section more weight at low Q. Only the centre line is to scale.
export function drawRibbon(canvas: HTMLCanvasElement, tone: typeof metalDials.defaults) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width, height } = canvas
  const { audioMetalDepth: depth, audioMetalRate: rate, audioMetalFocus: q } = tone
  const omega = depth ? 6 * Math.PI * rate / width : 0
  const radius = height * (.043 + .125 / Math.sqrt(q))
  const amplitude = depth * height * .32 / metalCenter
  const center = (x: number) => height / 2 - amplitude * Math.sin(omega * x)

  ctx.clearRect(0, 0, width, height)
  // A stack of polished discs forms the band. The reflections move across
  // the machined rims as their angle to the light changes.
  const rim = ctx.createLinearGradient(0, -1, 0, 1)
  for (const [at, color] of [
    [0, '#f8ffff'], [.04, '#9cbedf'], [.13, '#3e4969'], [.21, '#293653'],
    [.28, '#829dc3'], [.34, '#eafcff'], [.38, '#ffffff'], [.43, '#bfd9e6'],
    [.53, '#657ba1'], [.55, '#17233b'], [.63, '#121d33'], [.69, '#626c83'],
    [.76, '#dbbca0'], [.79, '#fffbd6'], [.82, '#ff8947'], [.85, '#723120'],
    [.91, '#101c32'], [.98, '#526277'], [1, '#cfdef3'],
  ] as const) rim.addColorStop(at, color)
  const disc = new Path2D()
  disc.ellipse(0, 0, .38, 1, -.18, 0, Math.PI * 2)
  for (let x = -60; x <= width + 60;) {
    const phase = omega * x
    const y = center(x)
    const size = radius * (1 - .21 * Math.cos(phase + .2))
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(.3 * Math.sin(phase + .4))
    ctx.scale(size, size)
    ctx.fillStyle = '#12182a'
    ctx.fill(disc)
    ctx.strokeStyle = rim
    ctx.lineWidth = 6.5 / size
    ctx.stroke(disc)
    ctx.strokeStyle = 'rgba(244,249,255,.66)'
    ctx.lineWidth = 1 / size
    ctx.stroke(disc)
    ctx.restore()
    // Keep the rims touching on the steepest part of a fast sweep.
    const slope = Math.abs(amplitude * omega * Math.cos(phase))
    x += 8 / Math.max(1, slope / 1.75)
  }

  // A narrow copper wire marks the actual sweep, independent of focus.
  ctx.beginPath()
  for (let x = 0; x <= width; x += 2) ctx.lineTo(x, center(x))
  for (const [lineWidth, color] of [
    [16, '#1a0b0788'], [10, '#ff611f99'], [5, '#ff782a'], [2, '#fff7b3'],
  ] as const) {
    ctx.strokeStyle = color
    ctx.lineWidth = lineWidth
    ctx.stroke()
  }
}
