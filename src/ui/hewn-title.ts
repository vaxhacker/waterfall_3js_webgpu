import { LitElement, html } from 'lit'
import styles from './styles/hewn-title.css'

type Ring = readonly (readonly [number, number])[]
// Width, then outlines. Only the letters of BOUNCER have been cut.
const letters: Readonly<Record<string, readonly [number, ...Ring[]]>> = {
  B: [82, [[0, 0], [60, 0], [76, 16], [76, 38], [66, 49], [80, 62], [80, 84], [64, 100], [0, 100]], [[28, 22], [28, 40], [44, 40], [49, 35], [49, 27], [44, 22]], [[28, 60], [28, 78], [46, 78], [52, 73], [52, 65], [46, 60]]],
  O: [84, [[18, 0], [66, 0], [84, 18], [84, 82], [66, 100], [18, 100], [0, 82], [0, 18]], [[34, 24], [28, 30], [28, 70], [34, 76], [50, 76], [56, 70], [56, 30], [50, 24]]],
  U: [84, [[0, 0], [28, 0], [28, 70], [34, 76], [50, 76], [56, 70], [56, 0], [84, 0], [84, 82], [66, 100], [18, 100], [0, 82]]],
  N: [86, [[0, 0], [30, 0], [58, 50], [58, 0], [86, 0], [86, 100], [57, 100], [28, 50], [28, 100], [0, 100]]],
  C: [80, [[18, 0], [64, 0], [80, 16], [80, 38], [52, 38], [52, 30], [46, 24], [34, 24], [28, 30], [28, 70], [34, 76], [46, 76], [52, 70], [52, 62], [80, 62], [80, 84], [64, 100], [18, 100], [0, 82], [0, 18]]],
  E: [72, [[0, 0], [72, 0], [72, 24], [28, 24], [28, 38], [62, 38], [62, 61], [28, 61], [28, 76], [72, 76], [72, 100], [0, 100]]],
  R: [84, [[0, 0], [62, 0], [80, 16], [80, 46], [66, 60], [84, 100], [54, 100], [40, 66], [28, 66], [28, 100], [0, 100]], [[28, 22], [28, 46], [48, 46], [54, 40], [54, 28], [48, 22]]],
}
const gap = 7, margin = 16
const word = [...'BOUNCER'].map(c => letters[c]!), wide = word.reduce((w, [a]) => w + a + gap, -gap) + 2 * margin, high = 100 + 2 * margin

/** BOUNCER, chiseled from yellow stone. */
export class HewnTitle extends LitElement {
  static override styles = styles
  protected override render() {
    return html`<canvas role="img" aria-label="Bouncer" width=${wide * 2} height=${high * 2}></canvas>`
  }
  protected override firstUpdated() {
    const c = this.renderRoot.querySelector('canvas')!.getContext('2d')
    if (!c) return
    let n = 77
    const random = () => {
      n = (Math.imul(1664525, n) + 1013904223) >>> 0
      return n / 4294967296
    }
    c.scale(2, 2)
    c.translate(margin, margin)
    c.lineJoin = 'round'
    let x = 0
    for (const [w, ...rings] of word) {
      const left = x, cut = rings.map(ring => ring.map(([a, b]) => [left + a + (random() - .5) * 3.2, b + (random() - .5) * 3.2] as const)), path = new Path2D()
      for (const ring of cut) {
        path.moveTo(...ring[0]!)
        for (const [a, b] of ring) path.lineTo(a, b)
        path.closePath()
      }
      // A deep black side, so it stands off the water.
      c.fillStyle = c.strokeStyle = '#0b0b08'
      c.shadowColor = '#000c'
      c.shadowBlur = 18
      c.shadowOffsetY = 10
      c.lineWidth = 5
      for (let i = 7; i >= 0; i--) {
        c.save()
        c.translate(i * .6, i * 1.15)
        c.stroke(path)
        c.fill(path, 'evenodd')
        c.restore()
        c.shadowColor = 'transparent'
      }
      const face = c.createLinearGradient(0, 0, 0, 100)
      face.addColorStop(0, '#ffe04a')
      face.addColorStop(.55, '#ffcf16')
      face.addColorStop(1, '#f3b204')
      c.fillStyle = face
      c.fill(path, 'evenodd')
      c.save()
      c.clip(path, 'evenodd')
      for (const ring of cut) bevel(c, ring)
      for (let i = 0; i < 46; i++) {
        const a = x + random() * w, b = random() * 100, q = 3 + random() * 9
        c.strokeStyle = random() > .45 ? '#7a4b0030' : '#fff6b055'
        c.lineWidth = .5 + random() * 1.1
        c.beginPath()
        c.moveTo(a, b)
        c.lineTo(a + q * .8, b - q)
        c.stroke()
      }
      c.restore()
      x += w + gap
    }
  }
}
/** Facets along an outline, lit from the top left. */
function bevel(c: CanvasRenderingContext2D, ring: Ring) {
  const n = ring.length
  const normal = (a: Ring[number], b: Ring[number]) => {
    const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y)
    return [-y / l, x / l] as const
  }
  const inset = ring.map((p, i) => {
    const u = normal(ring[(i + n - 1) % n]!, p), v = normal(p, ring[(i + 1) % n]!), m = [u[0] + v[0], u[1] + v[1]] as const
    const q = 7 / Math.max(.35, m[0] * u[0] + m[1] * u[1])
    return [p[0] + m[0] * q, p[1] + m[1] * q] as const
  })
  ring.forEach((a, i) => {
    const j = (i + 1) % n, b = ring[j]!, [x, y] = normal(a, b), lit = .5 * x + .86 * y
    c.fillStyle = lit > 0 ? `rgba(255,248,196,${.25 + .6 * lit})` : `rgba(92,52,0,${.16 - .62 * lit})`
    c.beginPath()
    for (const p of [a, b, inset[j]!, inset[i]!]) c.lineTo(p[0], p[1])
    c.fill()
  })
}
customElements.define('hewn-title', HewnTitle)
