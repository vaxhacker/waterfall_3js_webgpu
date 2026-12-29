import { InsertPad } from '@waterfallsim/studio/ui/insert-pad'
import { clamp } from '@waterfallsim/studio/ui/motion-pad'

const edge = (fraction: number) => Math.round(100 * 160 ** clamp(fraction, 0, 1))

/** One XY gesture with a keyboard equivalent and the same two native
 * parameters as the dials. The scope only reads a running insert. */
class FlightRadar extends InsertPad {
  static override properties = { ...super.properties, status: {}, indicate: { attribute: false } }
  declare status: string
  declare indicate: (step: number) => void
  protected label = 'Flight path'
  protected help = 'Move the plane right to open the cutoff or up for more echo. Use the arrow keys and hold Shift for fine steps.'
  protected override get interval() { return matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : 45 }

  protected drag(_x: number, _y: number, w: number, h: number) {
    const { audioFlightCutoff: cutoff, audioFlightEcho: echo } = this.keys
    return (x: number, y: number) => ({
      [cutoff]: edge((x - 16) / (w - 32)),
      [echo]: Math.round(100 * clamp(1 - (y - 32) / (h - 80), 0, 1)),
    })
  }
  protected nudge(dx: number, dy: number) {
    const { audioFlightCutoff: cutoff, audioFlightEcho: echo } = this.keys
    return {
      [cutoff]: clamp(this.settings[cutoff] + Math.sign(dx) *
        Math.max(1, Math.round(this.settings[cutoff] * Math.abs(2 ** (dx / 12) - 1))), 100, 16000),
      [echo]: clamp(this.settings[echo] + Math.sign(dy) * Math.max(1, Math.round(Math.abs(dy) * 5)), 0, 100),
    }
  }
  protected draw(c: CanvasRenderingContext2D, w: number, h: number) {
    const s = this.shown, keys = this.keys
    const hz = s[keys.audioFlightCutoff], echo = s[keys.audioFlightEcho]
    const data = this.values
    const live = data && data[5]! > 0
    const step = live ? Math.round(data[0]!) : -1
    this.indicate(step)
    const x = 16 + (w - 32) * Math.log(hz / 100) / Math.log(160)
    const y = 32 + (h - 80) * (1 - .01 * echo)
    const middle = (h - 16) / 2
    const glow = c.createRadialGradient(w * .5, middle, 0, w * .5, middle, w * .68)
    glow.addColorStop(0, '#16443d')
    glow.addColorStop(1, '#031714')
    c.fillStyle = glow
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#96ffc934'
    c.lineWidth = 1
    c.beginPath()
    for (let i = 0; i <= 8; i++) {
      const xx = 16 + (w - 32) * i / 8
      c.moveTo(xx, 24)
      c.lineTo(xx, h - 37)
      if (i % 2) continue
      const yy = 32 + (h - 80) * i / 8
      c.moveTo(9, yy)
      c.lineTo(w - 9, yy)
    }
    c.stroke()
    for (let i = 1; i < 4; i++) {
      c.beginPath()
      c.arc(w / 2, middle, (h - 70) * i / 6, 0, Math.PI * 2)
      c.stroke()
    }
    c.font = 'bold 10px ui-monospace, monospace'
    if (live) {
      const n = (data.length - 8) / 2
      const count = Math.min(n, data[5]!)
      for (let row = 0; row < 2; row++) {
        c.fillStyle = c.strokeStyle = row ? '#ffb865' : '#83efce'
        c.fillText(row ? 'OUT' : 'IN', row ? 42 : 12, 16)
        c.lineWidth = row ? 1.6 : 1.1
        c.beginPath()
        for (let i = 0; i < count; i++) {
          const sample = data[8 + row * n + (data[4]! + n - count + i) % n]!
          const tx = 12 + (w - 24) * (n - count + i) / (n - 1)
          const ty = middle - (h - 78) * .5 * clamp(sample * 2, -1, 1)
          c.lineTo(tx, ty)
        }
        c.stroke()
      }
      c.textAlign = 'right'
      c.fillStyle = '#c3eacc'
      const loss = data[7]! > .5 && w > 265 ? '   GR ' + data[3]!.toFixed(1) + ' dB' : ''
      c.fillText('STEP ' + String(step + 1).padStart(2, '0') + loss, w - 12, 16)
    } else {
      c.fillStyle = '#a3dabe'
      c.fillText('ECHO ↑', 10, 16)
      c.textAlign = 'right'
      c.fillText('CUTOFF →', w - 12, 16)
      c.textAlign = 'center'
      c.fillStyle = '#82c9af'
      c.fillText(this.status || 'Awaiting input', w / 2, h - 31)
    }
    c.save()
    c.strokeStyle = '#ffcf86ac'
    c.lineWidth = 1
    c.setLineDash([4, 3])
    c.beginPath()
    c.moveTo(8, y)
    c.lineTo(w - 8, y)
    c.moveTo(x, 20)
    c.lineTo(x, h - 30)
    c.stroke()
    c.restore()
    c.translate(x, y)
    c.rotate(Math.PI / 6)
    c.fillStyle = '#ffb34a'
    c.strokeStyle = '#482814'
    c.shadowColor = '#ffc76c'
    c.shadowBlur = 8
    c.beginPath()
    c.moveTo(0, -14)
    c.lineTo(2, -5)
    c.lineTo(14, 2)
    c.lineTo(14, 5)
    c.lineTo(2, 1)
    c.lineTo(1.5, 8)
    c.lineTo(5, 11)
    c.lineTo(5, 13)
    c.lineTo(0, 11)
    c.lineTo(-5, 13)
    c.lineTo(-5, 11)
    c.lineTo(-1.5, 8)
    c.lineTo(-2, 1)
    c.lineTo(-14, 5)
    c.lineTo(-14, 2)
    c.lineTo(-2, -5)
    c.closePath()
    c.fill()
    c.stroke()
    this.readout(Math.round(hz) + ' Hz  ·  ' + Math.round(echo) + '% echo')
  }
}
customElements.define('flight-radar', FlightRadar)
