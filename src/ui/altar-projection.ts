import { offeringColors } from '../sim/altar-finishes'
import { altarMesh, type AltarVertex } from '../gpu/altar'
import { inscriptions } from '../sim/altar-glyphs'
import type { AltarForm, AltarSettings } from '../sim/altar'
import { mineral } from './altar-material'

export { stoneColors } from './altar-material'

export const width = 504
export const height = 456
const pitch = 0.205, sin = Math.sin(pitch), cos = Math.cos(pitch)
type Paint = CanvasRenderingContext2D

// An orthographic study of the actual scene mesh. In the detail view the
// centre of rotation moves to the face, so even a small seal stays in frame.
export function projection(form: AltarForm, degrees: number, detail: 'whole' | 'seal' | 'sculpture' = 'whole', ratio = 1) {
  const angle = degrees * Math.PI / 180
  const left = Math.sin(angle), front = Math.cos(angle)
  const cols = width*ratio, rows = height*ratio
  const close = detail === 'sculpture', seal = detail === 'seal'
  const scale = (close ? 171 : seal ? 272 : form === 'Stepped' ? 131 : 115)*ratio
  const floor = close ? rows/2 + scale*cos*2.29 : seal ? rows/2 + scale*(cos*0.88 - sin*front*0.6) : (form === 'Stepped' ? 370 : 402)*ratio
  const centre = cols/2 + (seal ? scale*left*0.6 : 0)
  const at = (x: number, y: number, z: number): AltarVertex => {
    const depth = left*x + front*z
    return [centre + scale*(front*x - left*z), floor - scale*(cos*y - sin*depth), sin*y + cos*depth]
  }
  const project = ([x,y,z]: AltarVertex) => at(x + 0.52, y, z - 3.14)
  const bands = new Uint8ClampedArray(cols*rows)
  let trim: ImageData | undefined
  let power = 0

  function solid(c: Paint, leaf: Paint, s: AltarSettings, embers?: Paint | null) {
    // Only the nearest visible flames contribute. Build a tiny emissive
    // mask once per pose and soften its two lobes separately from the seal.
    const fire = embers?.createImageData(cols, rows)
    const map = mineral(s.altarStone)
    const buffer = c.createImageData(cols, rows)
    const gilt = leaf.createImageData(cols, rows)
    const rgb = buffer.data
    const foil = gilt.data
    const depth = new Float32Array(cols * rows).fill(-10)
    const metal = s.altarStone === 'Bronze'
    const glass = s.altarStone === 'Obsidian'
    const polish = glass ? 1.5 : metal ? 1.13 : s.altarStone === 'Basalt' ? 0.54 : 0.76

    altarMesh({altarForm: form, depth: 0}, (a,b,d,_,shade) => {
      const [x,y,z] = project(a)
      const [u,v,w] = project(b)
      const [p,q,r] = project(d)
      const area = (u-x)*(q-y) - (v-y)*(p-x)
      if (area > -0.001) return
      const x0 = Math.max(0, Math.ceil(Math.min(x,u,p))), x1 = Math.min(cols - 1, Math.max(x,u,p))
      const y0 = Math.max(0, Math.ceil(Math.min(y,v,q))), y1 = Math.min(rows - 1, Math.max(y,v,q))
      const nx = scale * ((v-y)*(r-z) - (w-z)*(q-y)) / area
      const ny = scale * ((w-z)*(p-x) - (u-x)*(r-z)) / area
      const nz = 1 / Math.hypot(nx,ny,1)
      const key = Math.max(0, (0.56 - 0.59*nx - 0.58*ny)*nz)
      const rim = Math.max(0, (0.08 + 0.73*nx - 0.67*ny)*nz)
      const warm = 112 * key**7 + 45 * Math.max(0, (0.86 - 0.4*nx - 0.32*ny)*nz)**10
      const cool = 99 * rim**4 + 34*(1-nz)**2
      const finish = Math.floor(shade)
      const paint = offeringColors[finish]
      const level = paint ? shade-finish : shade
      const diffuse = level * (0.30 + 0.92*key + 0.31*rim)
      const wall = Math.abs((sin - ny*cos)*nz) < 0.1
      const facade = Math.abs((front*(cos + ny*sin) - nx*left)*nz) > 0.5
      const step = (q-y)/area, stepH = (y-v)/area
      for (let j = y0; j <= y1; j++) {
        let t = ((x0-x)*(q-y)-(j-y)*(p-x)) / area
        let h = ((j-y)*(u-x)-(x0-x)*(v-y)) / area
        for (let i = x0; i <= x1; i++, t += step, h += stepH) {
          if (t < -0.00001 || h < -0.00001 || t+h > 1.00001) continue
          const here = z + t*(w-z) + h*(r-z)
          const k = i+j*cols
          if ((depth[k] ?? -10) >= here) continue
          const elevation = a[1]+t*(b[1]-a[1])+h*(d[1]-a[1])
          if (elevation < 0) continue
          depth[k] = here
          if (fire) fire.data[k*4+3] = finish === 4 ? 255 : 0
          const span = a[0]+t*(b[0]-a[0])+h*(d[0]-a[0])
          const back = a[2]+t*(b[2]-a[2])+h*(d[2]-a[2])
          const xi = Math.floor((span+0.61*back+shade)*123)&255
          const yi = Math.floor((elevation-0.86*back+shade)*123)&255
          const texel = (xi+yi*256)*4
          const grain = (map[texel+3] ?? 180)/180
          // Broad panels across the polished surfaces and a much sharper
          // glint along the gilded edges. Their reflections slide as we turn.
          const sx = (i - cols/2)/scale
          const line = sx + 0.31*elevation + 0.84*nx*nz
          const highlight = 1/(1+line*line*9)
          const sheen = grain*(0.55 + 0.94*highlight)
          const hot = warm*sheen
          const cold = cool*(1.29 - sheen*0.43)
          // Match the linked diamond cuts in the scene's coping and foot.
          const belt = Math.min(Math.abs(elevation-1.465), Math.abs(elevation-0.183))
          let lip = 0, cut = 0
          if (!paint && wall && belt < 0.054) {
            const run = 6*(facade ? span+0.52 : back-3.14)
            const edge = Math.abs(belt + 0.076*Math.abs(run - Math.round(run)) - 0.038)
            lip = Math.min(1, Math.max(0, (0.016-edge)*125))
            cut = Math.min(1, Math.max(0, (0.010-edge)*143))
          }
          const relief = 1 + 0.44*lip - 0.99*cut
          const light = diffuse*(0.91 + key*0.27*(0.42-sx) + 0.26*highlight)*relief
          const offset = k*4
          rgb[offset] = (map[texel] ?? 0)*light + polish*(hot+0.37*cold)
          rgb[offset+1] = (map[texel+1] ?? 0)*light + polish*(0.84*hot+0.72*cold) + 4
          rgb[offset+2] = (map[texel+2] ?? 0)*light + polish*(0.68*hot+cold) + 11
          rgb[offset+3] = 255
          if (paint) {
            const oak = finish === 7
            const pores = .74 + .26*grain + (oak ? .14*Math.sin(74*span+18*back+grain*7+elevation*4) : 0)
            const strength = (light*.98+.11)*pores
            const gloss = oak || finish === 8 ? .18 : finish === 2 ? 1.46 : .83
            rgb[offset] = paint[0]*strength + gloss*(hot+.43*cold)
            rgb[offset+1] = paint[1]*strength + gloss*(.83*hot+.68*cold)
            rgb[offset+2] = paint[2]*strength + gloss*(.64*hot+cold)
            if (finish === 4) {
              rgb[offset] = 255
              rgb[offset+1] = 138+115*level
              rgb[offset+2] = 119*level
            }
            foil[offset+3] = 0
            bands[k] = 0
            continue
          }
          const edge = shade >= 0.845 || Math.min(Math.abs(elevation-1.372),Math.abs(elevation-0.393)) < 0.03
          foil[offset+3] = edge ? 255 : 255*lip
          if (edge || lip) {
            const shine = grain*(0.12*relief + 0.73*light + 0.23*highlight)
            foil[offset] = 246*shine + hot + cold*0.51
            foil[offset+1] = 158*shine + 0.93*hot + cold*0.69
            foil[offset+2] = 54*shine + 0.87*hot + cold*0.82
          }
          // Store the actual visible courses, including corner returns. Live
          // light edits can recolour them without touching any triangles.
          const dy = Math.min(Math.abs(elevation-1.424), Math.abs(elevation-0.35))
          bands[k] = (dy < 0.10 ? (elevation > 1 ? 255 : 180)/(1+dy*dy*4000) : 0) + 39*cut
        }
      }
    })

    // Opposed depth samples cancel the slope of a flat wall. Only a
    // recess or a projecting neighbour takes light away from the surface.
    const near = Math.round(scale*0.019), far = Math.round(scale*0.071)
    const recess = (i: number, step: number, z: number) =>
      Math.min(1, Math.max(0, ((depth[i-step] ?? -10) + (depth[i+step] ?? -10) - 2*z)*13))
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = i + j*cols
        const z = depth[k] ?? -10
        if (z < -5) continue
        const height = cos*(floor-j)/scale + sin*z
        const contact = Math.min(1, 0.38 + height*3)
        const shadow = contact*(1 - 0.23*recess(k,near*cols,z) - 0.15*recess(k,near,z)
          - 0.19*recess(k,far*cols,z) - 0.09*recess(k,far,z))
        if (shadow >= 0.999) continue
        for (let n = k*4; n < k*4+3; n++) {
          rgb[n] = (rgb[n] ?? 0)*shadow
          if (foil[4*k+3]) foil[n] = (foil[n] ?? 0)*shadow
        }
      }
    }
    if (detail === 'whole') water(rgb,foil)
    c.putImageData(buffer,0,0)
    leaf.putImageData(gilt,0,0)
    if (embers && fire) {
      embers.putImageData(fire,0,0)
      embers.save()
      embers.globalCompositeOperation = 'source-in'
      embers.fillStyle = '#ff8a24'
      embers.fillRect(0,0,cols,rows)
      embers.globalCompositeOperation = 'lighter'
      for (const radius of [.033,.11]) {
        embers.filter = `blur(${radius*scale}px)`
        embers.drawImage(embers.canvas,0,0)
      }
      embers.restore()
    }
  }

  // Mirror the foot of each column from its own waterline. Small coherent
  // horizontal ripples break up the reflection as it fades into the pool.
  function water(rgb: Uint8ClampedArray, foil: Uint8ClampedArray) {
    for (let i = 0; i < cols; i++) {
      let y = rows-1
      while (y > floor-0.4*scale && !rgb[(i+y*cols)*4+3]) y--
      if (y <= floor-0.4*scale) continue
      for (let j = y+1; j < rows; j++) {
        const t = (j-y)/scale
        const ripple = Math.sin(j*1.87 + Math.sin(j*0.83 + i*0.02))
        const x = Math.round(i + ripple*t*scale*0.34)
        const source = x + Math.round(y - scale*t*(1.23 + 0.19*ripple))*cols
        const k = i+j*cols
        const fade = Math.max(0, 1-2.2*t)*(0.59+0.19*ripple)
        for (let n = 0; n < 4; n++) {
          const factor = n === 3 ? fade : 0.72
          rgb[k*4+n] = (rgb[source*4+n] ?? 0)*factor
          foil[k*4+n] = (foil[source*4+n] ?? 0)*factor
        }
        bands[k] = (bands[source] ?? 0)*fade
      }
    }
  }

  function face(c: Paint, s: AltarSettings) {
    c.lineCap = c.lineJoin = 'round'
    const [x,y] = at(0,0.88,0.6)
    const factor = scale*s.altarScale
    c.setTransform(factor*front, factor*left*sin, 0, -factor*cos, x, y)
  }

  function clipTablet(c: Paint, s: AltarSettings) {
    const unit = 1/s.altarScale
    c.beginPath()
    c.rect(-0.51*unit,-0.47*unit,1.02*unit,0.92*unit)
    c.clip()
  }

  function markPath(s: AltarSettings) {
    const path = new Path2D()
    const { rings, lines } = inscriptions[s.altarMark]
    for (const [x,y,r] of rings) {
      path.moveTo(x+r,y)
      path.arc(x,y,r,0,2*Math.PI)
    }
    for (const [a,b] of lines) {
      path.moveTo(...a)
      path.lineTo(...b)
    }
    return path
  }

  function engrave(c: Paint, s: AltarSettings) {
    c.clearRect(0,0,cols,rows)
    c.save()
    face(c,s)
    clipTablet(c,s)
    const mark = markPath(s)
    const channel = 0.041*s.altarStroke
    // A bevel at the lower edge catches the key light. The upper edge
    // remains in shadow even when the seal itself is switched off.
    const shift = 0.005/s.altarScale
    c.translate(shift,-shift)
    c.strokeStyle = '#ffefd886'
    c.lineWidth = (channel+0.016)/s.altarScale
    c.stroke(mark)
    c.translate(-shift,shift)
    c.strokeStyle = '#090615c7'
    c.lineWidth = (channel+0.006)/s.altarScale
    c.stroke(mark)
    c.restore()
  }

  function lamp(c: Paint, s: AltarSettings) {
    c.clearRect(0,0,cols,rows)
    if (s.sigil <= 0) return
    const color = (brightness: number, alpha: number) => `hsl(${s.altarHue} 100% ${brightness}% / ${alpha})`
    const level = Math.sqrt(s.sigil)
    c.save()
    if (s.altarTrim > 0) {
      trim ??= c.createImageData(cols,rows)
      if (power !== s.altarTrim*level*0.87) {
        power = s.altarTrim*level*0.87
        for (let k = 0; k < bands.length; k++) {
          if (bands[k]) trim.data[k*4+3] = (bands[k] ?? 0)*power
        }
      }
      c.putImageData(trim,0,0)
      c.globalCompositeOperation = 'source-in'
      c.fillStyle = color(Math.min(82,54+power*8),1)
      c.fillRect(0,0,cols,rows)
      c.globalCompositeOperation = 'source-over'
    }
    face(c,s)
    const glow = c.createRadialGradient(0,0,0.12,0,0,0.78)
    glow.addColorStop(0,color(46,level*0.26))
    glow.addColorStop(0.45,color(50,level*0.31))
    glow.addColorStop(1,color(34,0))
    c.fillStyle = glow
    c.fillRect(-1,-1,2,2)
    clipTablet(c,s)
    const mark = markPath(s)
    const stroke = 0.032*s.altarStroke/s.altarScale
    c.shadowColor = color(50, 0.94)
    c.shadowBlur = Math.min(0.28, 0.11*level)*scale
    c.strokeStyle = color(49, Math.min(1,level))
    c.lineWidth = stroke
    c.stroke(mark)
    c.shadowBlur = scale*0.039
    c.strokeStyle = color(55+Math.min(43,level*27), Math.min(1,level*1.4))
    c.lineWidth = stroke*0.48
    c.stroke(mark)
    c.restore()
  }
  return { solid, engrave, lamp }
}
