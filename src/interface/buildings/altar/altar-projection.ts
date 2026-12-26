import { altarMesh, type AltarVertex } from '../../../renderer/buildings/altar/altar'
import { inscriptions } from '../../../simulation/buildings/altar/altar-glyphs'
import type { AltarForm, AltarSettings, AltarStone } from '../../../simulation/buildings/altar/altar'

type RGB = [number, number, number]
export const stoneColors: Record<AltarStone, RGB> = {
  Basalt: [98, 96, 103], Alabaster: [237, 212, 177],
  Malachite: [31, 152, 122], Bronze: [178, 98, 56], Obsidian: [52, 49, 73],
}
export const width = 504
export const height = 456
const pitch = 0.205, sin = Math.sin(pitch), cos = Math.cos(pitch)
type Paint = CanvasRenderingContext2D

// Bake one small seamless mineral field only when the studio opens.
let minerals: Float32Array | undefined
function mineralField() {
  if (minerals) return minerals
  const map = new Float32Array(128*128)
  for (let i=0; i<map.length; i++) {
    const x = (i%128)*Math.PI/64, y = (i>>7)*Math.PI/64
    const grain = Math.imul(i^Math.imul(i>>7,13807), 45880033)/2147483648
    const vein = Math.sin(2*x+y+1.4*Math.sin(y+2*x)+0.13*Math.sin(12*x-8*y))
    map[i] = 0.96 + 0.17*grain + 0.19*vein**12
  }
  minerals = map
  return map
}

// A shallow orthographic view of the actual solid mesh. Resolve overlap
// here so the pierced arch, pillars and individual bevels survive a turn.
// The fitting and lamp have separate layers and lifetimes.
export function projection(form: AltarForm, degrees: number) {
  const angle = degrees * Math.PI / 180
  const left = Math.sin(angle), front = Math.cos(angle)
  const scale = form === 'Stepped' ? 131 : 115
  const floor = form === 'Stepped' ? 370 : 402
  const at = (x: number, y: number, z: number): AltarVertex => {
    const depth = left*x + front*z
    return [width/2 + scale*(front*x - left*z), floor - scale*(cos*y - sin*depth), sin*y + cos*depth]
  }
  const project = ([x,y,z]: AltarVertex) => at(x + 0.52, y, z - 3.14)

  function solid(c: Paint, leaf: Paint, s: AltarSettings) {
    const map = mineralField()
    const buffer = c.createImageData(width, height)
    const gilt = leaf.createImageData(width, height)
    const rgb = buffer.data
    const foil = gilt.data
    const depth = new Float32Array(width * height).fill(-10)
    const [red, green, blue] = stoneColors[s.altarStone]
    const polish = s.altarStone === 'Obsidian' ? 1.9 : 1
    altarMesh({altarForm: form, depth: 0}, (a,b,d,_,shade) => {
      const [x,y,z] = project(a)
      const [u,v,w] = project(b)
      const [p,q,r] = project(d)
      const area = (u-x)*(q-y) - (v-y)*(p-x)
      if (area > -0.001) return
      const x0 = Math.max(0, Math.ceil(Math.min(x,u,p))), x1 = Math.min(width - 1, Math.max(x,u,p))
      const y0 = Math.max(0, Math.ceil(Math.min(y,v,q))), y1 = Math.min(height - 1, Math.max(y,v,q))
      const nx = scale * ((v-y)*(r-z) - (w-z)*(q-y)) / area
      const ny = scale * ((w-z)*(p-x) - (u-x)*(r-z)) / area
      const nz = 1 / Math.hypot(nx,ny,1)
      const key = Math.max(0, (0.47 - 0.63*nx - 0.62*ny)*nz)
      const rim = Math.max(0, (0.21 + 0.66*nx - 0.72*ny)*nz)
      const warm = 138 * key**9 * polish
      const cool = 109 * rim**4 * polish
      const diffuse = shade * (0.27 + 0.92*key + 0.29*rim)
      const step = (q-y)/area, stepH = (y-v)/area
      const gleamR = warm + cool*0.34
      const gleamG = warm*0.76 + cool*0.67 + 5
      const gleamB = warm*0.52 + cool + 10
      for (let j = y0; j <= y1; j++) {
        let t = ((x0-x)*(q-y)-(j-y)*(p-x)) / area
        let h = ((j-y)*(u-x)-(x0-x)*(v-y)) / area
        for (let i = x0; i <= x1; i++, t += step, h += stepH) {
          if (t < -0.00001 || h < -0.00001 || t+h > 1.00001) continue
          const here = z + t*(w-z) + h*(r-z)
          const k = i+j*width
          if ((depth[k] ?? -10) >= here) continue
          depth[k] = here
          const elevation = a[1]+t*(b[1]-a[1])+h*(d[1]-a[1])
          const span = a[0]+t*(b[0]-a[0])+h*(d[0]-a[0])
          const back = a[2]+t*(b[2]-a[2])+h*(d[2]-a[2])
          const xi = Math.floor((span+0.52*back)*131)&127
          const yi = Math.floor((elevation+0.72*back)*131)&127
          const mineral = map[xi+yi*128] ?? 1
          const edge = shade > 0.845 || Math.min(Math.abs(elevation-1.372),Math.abs(elevation-0.393)) < 0.03
          const bevel = elevation < 1.33 ? Math.max(0,1-(1.33-elevation)*6) : 0
          const occlusion = Math.min(1,0.48+Math.max(0,elevation)*2)*(1-0.75*bevel**3)
          const light = mineral * diffuse
          const offset = k*4
          rgb[offset] = (red*light+gleamR)*occlusion
          rgb[offset+1] = (green*light+gleamG)*occlusion
          rgb[offset+2] = (blue*light+gleamB)*occlusion
          rgb[offset+3] = 255
          foil[offset+3] = edge ? 255 : 0
          if (edge) {
            const shine = mineral*(diffuse+0.13)
            foil[offset] = (242*shine+gleamR)*occlusion
            foil[offset+1] = (155*shine+gleamG)*occlusion
            foil[offset+2] = (54*shine+gleamB)*occlusion
          }
        }
      }
    })
    c.putImageData(buffer,0,0)
    leaf.putImageData(gilt,0,0)
  }

  function lamp(c: Paint, s: AltarSettings) {
    c.clearRect(0,0,width,height)
    if (s.sigil <= 0) return
    const color = (brightness: number, alpha: number) => `hsl(${s.altarHue} 100% ${brightness}% / ${alpha})`
    const level = Math.sqrt(s.sigil)
    const stroke = (line: Path2D, size: number, power: number) => {
      if (power <= 0) return
      c.strokeStyle = color(51, Math.min(1,power))
      c.lineWidth = size
      c.shadowColor = color(50, 0.93)
      c.shadowBlur = Math.min(37, 16*power)
      c.stroke(line)
      c.shadowBlur = 4
      c.strokeStyle = color(54+Math.min(43, power*25), Math.min(1,power*1.4))
      c.lineWidth = size * 0.45
      c.stroke(line)
    }
    c.save()
    c.lineCap = c.lineJoin = 'round'
    const trim = new Path2D()
    for (const [y,half,z] of [[1.424, 1.22, 0.74], [0.35, 1.21, 0.81]] as const) {
      const sign = angle < 0 ? -1 : 1
      const corners = [[-sign*(half-0.12),z], [sign*(half-0.12),z], [sign*half,z-0.12], [sign*half,-z+0.12]] as const
      for (const [i, [x,depth]] of corners.entries()) {
        const [u,v] = at(x, y, depth)
        if (!i) trim.moveTo(u,v)
        else trim.lineTo(u,v)
      }
    }
    stroke(trim,3.2,s.altarTrim*level*0.55)
    const [x,y] = at(0,0.88,0.6)
    const factor = scale*s.altarScale
    c.setTransform(factor*front, factor*left*sin, 0, -factor*cos, x, y)
    const glow = c.createRadialGradient(0,0,0.16,0,0,0.92)
    glow.addColorStop(0,color(48,level*0.29))
    glow.addColorStop(1,color(34,0))
    c.fillStyle = glow
    c.fillRect(-1,-1,2,2)
    const mark = new Path2D()
    const { rings, lines } = inscriptions[s.altarMark]
    for (const [x,y,r] of rings) {
      mark.moveTo(x+r,y)
      mark.arc(x,y,r,0,2*Math.PI)
    }
    for (const [a,b] of lines) {
      mark.moveTo(...a)
      mark.lineTo(...b)
    }
    stroke(mark, 0.032*s.altarStroke/s.altarScale, level)
    c.restore()
  }
  return { solid, lamp }
}
