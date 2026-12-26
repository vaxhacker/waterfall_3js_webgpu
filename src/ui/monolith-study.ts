import type { Slab } from '../sim/monolith'

// Orthographic turntable. The four faces use local metres, so the bands and
// narrow vertical lights meet at exactly the same height on either side.
export function drawSlab(ctx: CanvasRenderingContext2D, s: Slab, angle: number, zoom: boolean, time: number) {
  const { width, height } = ctx.canvas
  ctx.resetTransform()
  ctx.clearRect(0,0,width,height)
  const a = (angle + s.slabYaw) * Math.PI / 180
  const w = s.slabWidth, d = s.slabDepth, h = s.slabHeight
  const scale = Math.min(width*.83 / Math.hypot(w,d), height*.83 / (h+.17*d+s.slabLift)) * (zoom ? 1.8 : 1)
  const base = zoom ? height/2 + scale*h/2 : height*.91 - scale*s.slabLift
  const pulse = 1 - .005*s.slabBeat*(1-Math.cos(time*s.slabRate*2*Math.PI))
  const light = (level: number) => `hsl(${s.slabHue} 98% 67% / ${Math.min(1,pulse*level)})`
  const tone = (value: number) => `hsl(${s.slabTint} ${s.slabChroma}% ${value}%)`
  const brightness = 1 + .78*s.slabValue
  const polish = s.slabPolish/100
  const half = (n: number) => n*.5
  const corners = [[-w,-d],[-w,d],[w,d],[w,-d]].map(([x=0,z=0]) => {
    const depth = half(x*Math.sin(a)+z*Math.cos(a))
    return [width*.5+scale*half(x*Math.cos(a)-z*Math.sin(a)),base+scale*(.17*depth-h)] as const
  })
  ctx.beginPath()
  for (const [x,y] of corners) ctx.lineTo(x,y)
  ctx.closePath()
  ctx.fillStyle=tone(6+brightness)
  ctx.fill()
  for (let i=0;i<4;i++) {
    const theta = a+(1-i)*Math.PI/2
    if (Math.cos(theta)<.001) continue
    const front = i%2===1, span = front ? w : d
    const start = corners[i], end = corners[(i+1)%4]
    if (!start || !end) continue
    const [x,y] = start, [u,v] = end
    ctx.save()
    ctx.setTransform((u-x)/span,(v-y)/span,0,scale,x,y)
    ctx.beginPath()
    ctx.rect(0,0,span,h)
    ctx.clip()
    const grad = ctx.createLinearGradient(0,0,span,.08*h)
    const diffuse=brightness*(.5+.42*Math.cos(theta))+.032*s.slabMetal
    grad.addColorStop(0,tone(diffuse))
    grad.addColorStop(.5+.38*Math.sin(theta),tone(diffuse+polish*(9+.17*s.slabMetal)))
    grad.addColorStop(1,tone(diffuse*.64))
    ctx.fillStyle=grad
    ctx.fillRect(0,0,span,h)
    if(s.slabGrain) {
      ctx.fillStyle=`rgb(255 247 222 / ${s.slabGrain*.0018})`
      for(let j=0;j<1800;j++) ctx.fillRect((j*.618034%1)*span,(j*.273241%1)*h,.009,.009)
    }
    ctx.strokeStyle=tone(diffuse+13+10*polish)
    ctx.lineWidth=2*s.slabBevel
    ctx.strokeRect(0,0,span,h)
    ctx.globalCompositeOperation='lighter'
    ctx.shadowColor=light(1)
    ctx.shadowBlur=scale*.035
    ctx.strokeStyle=light(s.slabEdge)
    ctx.lineWidth=s.slabReach*.002
    if(s.slabEdge) ctx.strokeRect(0,0,span,h)
    ctx.fillStyle=light(s.slabSlit)
    if(front && s.slabSlit) for(let j=0;j<s.slabLines;j++)
      ctx.fillRect((j+.5)*span/s.slabLines-s.slabCut*.0005,0,s.slabCut*.001,h)
    const phase=time*s.slabSpeed
    if(s.slabSweep) for(let j=-1;j<=s.slabBands;j++) {
      const at=h*(1-(j+.5+phase-Math.floor(phase))/s.slabBands)
      const spread=s.slabSoft*.02*h/s.slabBands
      const band=ctx.createLinearGradient(0,at-spread,0,at+spread)
      band.addColorStop(0,light(0))
      band.addColorStop(.5,light(s.slabSweep))
      band.addColorStop(1,light(0))
      ctx.fillStyle=band
      ctx.fillRect(0,at-spread,span,spread*2)
    }
    ctx.restore()
  }
}
