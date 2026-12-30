import { SHAPES, type ShapeInfo } from '@waterfallsim/donut/math'
import { deformXYZ, localMix, mapUV, type MorphStyle } from '@waterfallsim/donut/math/deform'
import type { Deck, transition } from '@waterfallsim/donut/scene'
import { sumPatterns, sumRings, makeScratch, makeRingScratch } from '@waterfallsim/donut/surface/grid'
import { RELIEF_LIMIT, reliefValue, reliefHeld, reliefPushFast } from '@waterfallsim/donut/surface/relief'
import { paintInto } from '@waterfallsim/donut/surface/paint'

export type MovingSurface = NonNullable<ReturnType<typeof transition>>
type Match = MorphStyle['match']

/** Sample each deck once in its native chart. A permutation, even a transpose
 * on a rectangular grid, is applied to both the field and the coordinates. */
function endpoint(deck:Deck,nu:number,nv:number,match:Match) {
  const {shapeId:id,terms,spread,relief,reliefSize} = deck
  const sh = SHAPES[id]
  const [nx,ny] = match==='Swap axes'?[nv,nu]:[nu,nv]
  const axis = (c:ShapeInfo['u'],n:number) => Float64Array.from({length:n+1},(_,i)=>c.min+(c.max-c.min)*i/n)
  const us = axis(sh.u,nx), vs = axis(sh.v,ny)
  const count = (nu+1)*(nv+1)
  const x = new Float32Array(count), y = new Float32Array(count), xyz = new Float32Array(3*count)
  if (spread==='stripes') sumPatterns(id,terms,us,vs,x,y,makeScratch())
  else sumRings(id,terms,us,vs,deck.pin,x,y,makeRingScratch(),spread)
  const index = new Uint32Array(count)
  for (let j=0,k=0;j<=nv;j++) for (let i=0;i<=nu;i++,k++) {
    const q = mapUV({u:i/nu,v:j/nv},match)
    const a = Math.round(q.u*nx), b = Math.round(q.v*ny)
    const l = b*(nx+1)+a
    index[k] = l
    xyz.set(sh.point(us[a]!,vs[b]!),3*l)
  }
  // A single chart has no global choice of normal on a Möbius strip.
  // Use its centre sheet until the native two-sided band is restored.
  const raised = relief!=='none' && reliefSize>0 && sh.family!=='strip'
  const pos = raised ? xyz.slice() : xyz
  if (raised) {
    const normals = new Float32Array(xyz.length)
    gridNormals(xyz,normals,nx,ny,sh)
    for (let k=0;k<count;k++) {
      const raw = reliefPushFast(RELIEF_LIMIT[id],reliefSize,reliefValue(id,relief,x[k]!,y[k]!,1))
      const d = reliefHeld(id,raw,Math.hypot(xyz[3*k]!,xyz[3*k+1]!))
      for (let c=3*k;c<3*k+3;c++) pos[c] = xyz[c]!+d*normals[c]!
    }
  }
  return {deck,nu,nv,match,x,y,xyz,pos,index}
}

type End = ReturnType<typeof endpoint>
function reuse(old:End|undefined,d:Deck,nu:number,nv:number,match:Match) {
  if (old && old.nu===nu && old.nv===nv && old.match===match &&
    (['terms','spread','pin','shapeId','relief','reliefSize'] as const).every(k=>old.deck[k]===d[k])) return old
  return endpoint(d,nu,nv,match)
}

export interface MorphBuffers {
  NU:number
  NV:number
  base:Float32Array
  pos:Float32Array
  sx:Float32Array
  sy:Float32Array
}

/** One rectangular mesh. Base is the mathematical surface used by instruments,
 * pos includes visual relief. Reuse this object across a sweep. */
export class MorphGrid {
  private a?:End
  private b?:End
  private factors = new Float32Array(0)
  private secondary = new Uint8Array(0)
  write(m:MovingSurface,grid:MorphBuffers,rgba?:Uint8Array) {
    const {NU:nu,NV:nv,base,pos,sx,sy} = grid
    const count = (nu+1)*(nv+1)
    if (!Number.isInteger(nu) || !Number.isInteger(nv) || nu<1 || nv<1 || count>2**20 ||
        sx.length<count || sy.length<count || base.length<3*count || pos.length<3*count ||
        (rgba && rgba.length<4*count)) throw RangeError('Invalid morph grid')
    const {style,t} = m
    this.a = reuse(this.a,m.a,nu,nv,'Direct')
    this.b = reuse(this.b,m.b,nu,nv,style.match)
    const {a,b} = this
    const raised = a.pos!==a.xyz || b.pos!==b.xyz
    if (this.factors.length!==count) this.factors=new Float32Array(count)
    let maxAbsX=0,maxAbsY=0,maxSquared=0
    for (let j=0,k=0;j<=nv;j++) for (let i=0;i<=nu;i++,k++) {
      const u=i/nu,v=j/nv,p=a.index[k]!,q=b.index[k]!,f=localMix(style,t,u,v)
      this.factors[k]=f
      const x=a.x[p]!*(1-f)+b.x[q]!*f, y=a.y[p]!*(1-f)+b.y[q]!*f
      sx[k]=x
      sy[k]=y
      maxAbsX=Math.max(maxAbsX,Math.abs(x))
      maxAbsY=Math.max(maxAbsY,Math.abs(y))
      maxSquared=Math.max(maxSquared,x*x+y*y)
      const l=3*p,r=3*q
      const [X,Y,Z]=deformXYZ(style,u,v,f,a.xyz[l]!,a.xyz[l+1]!,a.xyz[l+2]!,b.xyz[r]!,b.xyz[r+1]!,b.xyz[r+2]!)
      base[k*3]=X
      base[k*3+1]=Y
      base[k*3+2]=Z
      if (raised) pos.set(deformXYZ(style,u,v,f,a.pos[l]!,a.pos[l+1]!,a.pos[l+2]!,b.pos[r]!,b.pos[r+1]!,b.pos[r+2]!),k*3)
    }
    if (!raised) pos.set(base)
    const maxLen=Math.sqrt(maxSquared)
    if (rgba) {
      const scale={sX:Math.max(1,maxAbsX),sY:Math.max(1,maxAbsY),sL:Math.max(1,maxLen)}
      const paint=(d:Deck,out:Uint8Array)=>paintInto(d.paint==='multiplicity'?'direction':d.paint,sx,sy,count,scale,out)
      paint(m.a,rgba)
      if (m.a.paint!==m.b.paint) {
        if (this.secondary.length!==count*4) this.secondary=new Uint8Array(count*4)
        paint(m.b,this.secondary)
        for (let k=0;k<count;k++) for (let c=4*k;c<4*k+3;c++) {
          rgba[c]=Math.round(rgba[c]!+(this.secondary[c]!-rgba[c]!)*this.factors[k]!)
        }
      }
      for (let k=3;k<4*count;k+=4) rgba[k]=255
    }
    return {maxAbsX,maxAbsY,maxLen}
  }
}


export function gridNormals(P: Float32Array, N: Float32Array, NU: number, NV: number, shape: ShapeInfo, relief = false, join = { u: true, v: true }) {
  const W = NU + 1;
  const strip = shape.family === 'strip';
  // The Möbius strip is never averaged across its join: each end column takes its neighbour across the
  // join on the mirrored row ((A + 360°, s) is (A, 1 − s)), which is the same surface continued, so
  // each end gets its own true normal (the two ends' normals are opposite, as the strip has one side,
  // and each face is lit from the side the camera sees). With relief on the surface jumps there, so
  // the ends take one-sided differences instead.
  // (`join`: false where relief is on and the pairs do not join across that seam: one-sided there)
  const wu = shape.u.wraps && !strip && join.u, wv = shape.v.wraps && join.v;
  const sign = shape.outward;
  const degenerate: number[] = [];
  for (let j = 0; j <= NV; j++) {
    let jp = j + 1, jm = j - 1;
    if (wv) { if (j === 0) jm = NV - 1; if (j === NV) jp = 1; } else { if (j === 0) jm = 0; if (j === NV) jp = NV; }
    for (let i = 0; i <= NU; i++) {
      let ip = j * W + i + 1, im = j * W + i - 1;
      if (wu) { if (i === 0) im = j * W + NU - 1; if (i === NU) ip = j * W + 1; }
      else if (strip && !relief) { if (i === 0) im = (NV - j) * W + NU - 1; if (i === NU) ip = (NV - j) * W + 1; }
      else { if (i === 0) im = j * W; if (i === NU) ip = j * W + NU; }
      const a = ip * 3, b = im * 3, c = (jp * W + i) * 3, d = (jm * W + i) * 3;
      const ux = P[a]! - P[b]!, uy = P[a + 1]! - P[b + 1]!, uz = P[a + 2]! - P[b + 2]!;
      const vx = P[c]! - P[d]!, vy = P[c + 1]! - P[d + 1]!, vz = P[c + 2]! - P[d + 2]!;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      // (the square root of the sum, not Math.hypot, which costs several times more: a run with relief
      // works these out for every point on every step)
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      const k = (j * W + i) * 3;
      if (len < 1e-12) { degenerate.push(j); N[k] = 0; N[k + 1] = 0; N[k + 2] = 0; continue; }
      nx *= sign / len; ny *= sign / len; nz *= sign / len;
      N[k] = nx; N[k + 1] = ny; N[k + 2] = nz;
    }
  }
  for (const j of [...new Set(degenerate)]) {
    const jn = j === 0 ? 1 : j === NV ? NV - 1 : j + 1;
    let sx = 0, sy = 0, sz = 0;
    for (let i = 0; i < NU; i++) {
      const k = (jn * W + i) * 3;
      sx += N[k]!; sy += N[k + 1]!; sz += N[k + 2]!;
    }
    const l = Math.hypot(sx, sy, sz) || 1;
    if (l >= 0.5 * NU) {
      for (let i = 0; i <= NU; i++) {
        const k = (j * W + i) * 3;
        if (N[k] === 0 && N[k + 1] === 0 && N[k + 2] === 0) { N[k] = sx / l; N[k + 1] = sy / l; N[k + 2] = sz / l; }
      }
      continue;
    }
    const ja = j > 0 ? j - 1 : -1, jb = j < NV ? j + 1 : -1;
    for (let i = 0; i <= NU; i++) {
      const k = (j * W + i) * 3;
      if (N[k] !== 0 || N[k + 1] !== 0 || N[k + 2] !== 0) continue;
      let ax = 0, ay = 0, az = 0;
      for (const jn of [ja, jb]) {
        if (jn < 0) continue;
        const q = (jn * W + i) * 3;
        ax += N[q]!; ay += N[q + 1]!; az += N[q + 2]!;
      }
      const al = Math.hypot(ax, ay, az) || 1;
      N[k] = ax / al; N[k + 1] = ay / al; N[k + 2] = az / al;
    }
  }
}
