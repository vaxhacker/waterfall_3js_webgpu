import { markers, sectionHeight, sectionWidth, type Formation } from '@waterfallsim/studio/ui/cliffz-section'

/** An illustrated cross section. Keep it independent of the scene's WebGPU
 * context so the Apps preview can paint the whole panel in its first frame. */
export function drawSection(canvas: HTMLCanvasElement, s: Formation) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const c = ctx, w = sectionWidth, h = sectionHeight
  const line = markers(s), crest = line.rockHeight.y, inner = line.rockWidth.x
  const high = line.rockTilt.y, summit = line.rockTilt.x
  let seed = (Math.round(s.terrainSeed) + 1) * 16807
  const roll = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function path(points: number[]) {
    c.beginPath()
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!)
  }
  function fill(ink: string | CanvasGradient, ...points: number[]) {
    path(points)
    c.fillStyle = ink
    c.fill()
  }
  function stroke(ink: string, size: number, ...points: number[]) {
    path(points)
    c.strokeStyle = ink
    c.lineWidth = size
    c.stroke()
  }
  function gradient(y: number, bottom: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, y, 0, bottom)
    for (const [i, color] of colors.entries()) g.addColorStop(i / (colors.length - 1), color)
    return g
  }
  function pine(x: number, y: number, height: number, ink: string) {
    const k = height / 10
    fill(ink, x - .2*k,y+1, x-.2*k,y-2*k, x-2*k,y-k, x-k,y-4*k, x-1.55*k,y-3*k,
      x-.55*k,y-6*k, x-k,y-5.5*k, x,y-height, x+k,y-5.5*k, x+.5*k,y-6*k,
      x+1.6*k,y-3*k, x+.85*k,y-4*k, x+2*k,y-k, x+.2*k,y-2*k, x+.2*k,y+1)
  }
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  c.fillStyle = gradient(0, 160, '#114554', '#528f95', '#ffd294')
  c.fillRect(0, 0, w, h)
  c.beginPath()
  c.arc(425, 88, 48, 0, 2*Math.PI)
  c.fillStyle = '#ffdb91'
  c.fill()
  for (const [x, y, width] of [[278, 69, 94], [430, 101, 108], [324, 80, 51], [494, 45, 58]] as const)
    fill('#f6e2b69c', x,y, x+width*.38,y-2, x+width*.68,y-2, x+width,y, x+width*.22,y+1)
  // Distant ridges remain visible as the nearer rocks move.
  for (const [i, ink] of ['#749091', '#416d73', '#234953'].entries()) {
    const points = [0, 275]
    for (let x = 0; x <= w; x += 20) {
      const y = 107 + i*30 + 18*Math.sin(.024*x + i*3) + 18*roll()
      points.push(x,y)
      if (i === 2) for (let j = 0; j < 7; j++) pine(x+j*3,y+6,6+17*roll(),ink)
    }
    fill(ink,...points,w,275)
  }
  for (const [x,y,k] of [[299, 48, 1], [320, 39, .7], [335, 52, .55]] as const)
    stroke('#143847',1.7,x-8*k,y-k,x-3*k,y,x,y+3*k,x+3*k,y-k,x+8*k,y-3*k)
  fill('#152e3c', 0,253, 226,167, 332,157, 443,158, 669,191, 720,271, 720,293, 0,289)
  // The lip, falling water, and the fan of spray at the foot.
  fill('#619da8', 299,158, 337,153, 416,154, 441,159, 398,161, 378,242, 318,253, 337,160)
  const water = gradient(154, 270, '#fffae1', '#a1d7d1', '#558b98')
  for (let i = 0; i < 22; i++) {
    const x = 340 + i * 2.4, width = 1.2 + roll()*5, edge = x + (x-365)*.5
    fill(i%4 ? water : '#72adba', x,155, x+width,155, x+width+1,169,
      edge+width+roll()*5,268, edge-3,267, x,171)
  }
  for (let i = 0; i < 88; i++) {
    const x = 276 + roll()*176, y = 266 + Math.abs(x-365)*.17 - roll()*28
    c.beginPath()
    c.arc(x, y, 2+roll()*15, 0, Math.PI*2)
    c.fillStyle = '#d6e7d949'
    c.fill()
  }
  c.fillStyle = gradient(268, h, '#62bac3', '#15596a', '#103946')
  c.fillRect(0, 268, w, h-268)
  for (let i = 0; i < 78; i++) {
    const y = 268 + roll()*52, x = 360 + (roll()-.5)*(y-220)*3.3
    stroke(i%4 ? '#cbe7d194' : '#418791', 1+roll()*2.6, x,y, x+5+roll()*36,y)
  }

  /** One fractured face. Slow tilting shifts the top, while the frequency
   * changes the bedding planes across the face. The tide line stays level. */
  function face(points: number[], shade: string, sun: string, x: number, y: number, dx: number) {
    // Keep trees and adjacent faces fixed as the number of layers changes.
    const next = seed
    c.save()
    path(points)
    c.clip()
    c.fillStyle = gradient(y, 282, sun, shade)
    c.fillRect(0,0,w,h)
    const gap = 23 / s.strata
    for (let base = y-50; base < 338; base += gap) {
      const level = base + roll()*gap*.4
      const far = level + 13*s.rockTilt + roll()*4
      fill('#271d2d56', x,level, x+dx*.54,level-2, x+dx,far, x+dx,far+gap*.3, x,level+2)
      stroke('#ffdb9e73',.8,x,level-1,x+dx*.54,level-3,x+dx,far-1)
    }
    for (let i = 0; i < 18; i++) {
      const a = x + roll()*dx, b = y + roll()*(279-y), len = 10+roll()*100, r = (roll()-.5)*dx*.16
      fill(i%4 ? '#151e2d49' : '#ffe6a435', a,b, a+r,b+2, a+r*.42,b+len*.7,a-3,b+len)
    }
    if (s.efflorescence && s.mineralHeight) {
      const tide = line.mineralHeight.y
      c.globalAlpha = Math.sqrt(s.efflorescence)
      c.fillStyle = gradient(tide, 280, '#fcebb72a','#a0ddd1c9')
      c.fillRect(0, tide, w, 285-tide)
      for (let i = 0; i < 54; i++) {
        const a = x + dx*roll(), b = tide + (270-tide)*roll(), k = 1.2 + 1.3*s.crystalScale*roll()
        fill('#ffeecaa6',a,b,a+k*.5,b+k,a-k*.1,b+3*k,a-k,b+k)
        if (i%4 === 0 && s.mineralGlint) {
          const r = k*s.mineralGlint
          stroke('#fffbd5',1,a-r,b+r,a+r,b+r,a,b+r,a,b-r,a,b+3*r)
        }
      }
      c.globalAlpha = 1
    }
    c.restore()
    seed = next
    roll()
    stroke('#e9aa74',2,...points.slice(0,8))
  }

  const left = w - inner, tilt = s.rockTilt*32
  face([0,crest+25, 71,crest-3, line.rockHeight.x,crest, left-42-tilt,crest+11, left-29,194, left-7,229, left+7,281, 0,300],
    '#302638','#ea9354',0,crest-3,330)
  face([0,crest+25, 55,crest+7, 80,crest-3, 126,crest+3, 99+tilt,201, 137,281, 0,299],
    '#1e303c','#9e4742',0,crest,159)
  face([inner-25, high+54, summit-22,high+4, summit,high, w,high+10, w,295, inner-1,280, inner,205],
    '#242233','#bd5d42',inner-50,high,255)
  face([inner+9,high+72, summit-22,high+4, summit,high, summit+22,high+4, 611,218, 596,282, inner+9,275, inner,204],
    '#402c3c','#ef995e',inner-5,high,190)
  // Lower shelves rise from the pool on both banks.
  for (const mirror of [false, true]) {
    c.save()
    if (mirror) { c.translate(w,0); c.scale(-1,1) }
    const ledge = left+36, top = (mirror ? 191 : 185) - 10*s.rockHeight, bend = mirror ? -tilt : tilt
    face([0,top+8, 83,top-12, ledge-63-bend,top+4, ledge-11,top+33, ledge+8,276, ledge-38,295, 0,309],
      '#1d3036',mirror ? '#633543' : '#a85240',0,top-10,360)
    face([ledge-132,top+48, ledge-77,top+35, ledge-32,top+48, ledge-22,top+54,
      ledge+5,278, ledge-96,289], '#202d33', '#d16b48',ledge-132,top+35,140)
    for (let i = 0; i < 25; i++) {
      const x = roll()*(ledge-88)
      pine(x, top+10, 15+roll()*42, '#172f33')
    }
    fill('#0c2931', 0,228, ledge-113,244, ledge-92,287, ledge-44,293, ledge-24,304, ledge+34,320, 0,320)
    for (let i = 0; i < 21; i++) {
      const x = (ledge-82)*roll()
      pine(x,256+x*.18, 37+roll()*93, '#0c2931')
    }
    c.restore()
  }
}
