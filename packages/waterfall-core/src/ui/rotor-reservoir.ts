import { InsertPad } from '@waterfallsim/studio/ui/insert-pad'
import { clamp } from '@waterfallsim/studio/ui/motion-pad'

// A small two-colour forest print. Keep the grain fixed to the print while
// the sun moves. The same control can open on two strips at different sizes.
function landscape(c: CanvasRenderingContext2D, w: number, h: number, sun: number, height: number) {
  let seed = 79
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const sky = c.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#78a9a2')
  sky.addColorStop(.48, '#dfd9ac')
  sky.addColorStop(.7, '#eab586')
  sky.addColorStop(1, '#548786')
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  const r = Math.min(w * .105, h * .155)
  for (const [scale, ink] of [[1.7, '#fff6b720'], [1.35, '#ffe09840'], [1, '#d25d37']] as const) {
    c.fillStyle = ink
    c.beginPath()
    c.arc(sun, height, r * scale, 0, Math.PI * 2)
    c.fill()
  }
  for (let i = 0; i < 56; i++) {
    c.fillStyle = i % 3 ? '#fff2be24' : '#fff2be50'
    c.fillRect(random() * w, random() * h * .51, random() * w * .3, 1 + random() * 2)
  }
  // Successive bands of mist, with irregular contours and reflected light.
  const water = h * .69
  for (const [j, ink] of ['#afad86', '#839b84', '#51817a', '#315e59'].entries()) {
    c.fillStyle = ink
    c.beginPath()
    c.moveTo(0, water)
    let rock = 0
    for (let x = 0; x <= w + 1; x++) {
      const t = x / w
      rock = .85 * rock + random() * 1.6 - .8
      const y = .49 + j * .05 + .044 * Math.sin(t * 9 + j * 2) + .019 * Math.cos(t * 21 + j)
      c.lineTo(x, h * y + rock)
    }
    c.lineTo(w + 1, water)
    c.fill()
  }
  for (let i = 0; i < w; i++) {
    const y = water + random() * (h - water)
    const x = random() * w
    c.fillStyle = Math.abs(x - sun) < r * random() ? '#ffdd95' : i % 2 ? '#3366695e' : '#f3e2a851'
    c.fillRect(x, y, 1 + random() * 21, 1)
  }
  // Two banks of spruce leave open water through the middle.
  for (let i = 0; i < w * .7; i++) {
    const t = random(), x = t * w
    const rise = Math.max(0, .43 - t, t - .72)
    const foot = h * (.99 - rise * .54)
    const size = h * (.02 + random() * rise * 1.45)
    c.fillStyle = i < w * .26 ? '#2c5e54' : '#163937'
    c.fillRect(x - size * .095, foot - 3, size * .21, h - foot + 4)
    for (let k = 0; k < 6; k++) {
      const y = foot - size + k * size * .13, a = size * (.045 + .014 * k)
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x - a, y + size * .31)
      c.lineTo(x + a, y + size * .29)
      c.fill()
    }
  }
  for (let i = 0; i < w * h / 7; i++) {
    c.fillStyle = i % 2 ? '#fff8db24' : '#1b24272a'
    c.fillRect(random() * w, random() * h, 1.2, 1.2)
  }
  // Registration marks follow the movable centre even against the hills.
  c.strokeStyle = '#fff8da'
  c.lineWidth = 1.5
  c.beginPath()
  c.arc(sun, height, r + 3, 0, Math.PI * 2)
  c.moveTo(sun - 5, height)
  c.lineTo(sun + 5, height)
  c.moveTo(sun, height - 5)
  c.lineTo(sun, height + 5)
  c.stroke()
}

class RotorReservoir extends InsertPad {
  protected label = 'Reservoir sun'
  protected help = 'Move the sun right for wider microphones and up for more tape drift. Use the arrow keys or hold Shift for fine steps.'
  // The pad responds to parameter changes, never to a meter clock.
  protected override watch() { return false }
  protected drag(_x: number, _y: number, w: number, h: number) {
    const keys = this.keys
    return (x: number, y: number) => ({
      [keys.audioRotorSpread]: Math.round(100 * clamp((x / w - .14) / .72, 0, 1)),
      [keys.audioRotorDrift]: Math.round(100 * clamp((.43 - y / (h - 27)) / .25, 0, 1)),
    })
  }
  protected nudge(dx: number, dy: number) {
    const { audioRotorSpread: spread, audioRotorDrift: drift } = this.keys
    const step = (d: number) => Math.sign(d) * Math.max(1, Math.round(Math.abs(d) * 5))
    return {
      [spread]: clamp(this.settings[spread] + step(dx), 0, 100),
      [drift]: clamp(this.settings[drift] + step(dy), 0, 100),
    }
  }
  protected draw(c: CanvasRenderingContext2D, w: number, h: number) {
    const k = this.keys, s = this.shown
    const spread = s[k.audioRotorSpread], drift = s[k.audioRotorDrift]
    landscape(c, w, h - 27, w * (.14 + .0072 * spread), (h - 27) * (.43 - .0025 * drift))
    this.readout(`↔ Mic spread ${Math.round(spread)}%  ·  ↕ Drift ${Math.round(drift)}%`)
  }
}
customElements.define('rotor-reservoir', RotorReservoir)
