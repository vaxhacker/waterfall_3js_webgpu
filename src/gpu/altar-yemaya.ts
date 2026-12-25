import type { Point, Sculpture } from './altar-sculpt'

const gold = 2.91, porcelain = 3.92, cobalt = 9.91, navy = 9.55, sky = 10.88
const { sin, cos, PI } = Math

// The sopera is turned in one piece. A shadow under the lip separates the
// lid from the bowl, with a narrow band of burnished gold on either side.
function sopera(s: Sculpture) {
  const {lathe, tube, oval, tri} = s
  const z = -0.084
  lathe(0,z,[
    [1.56,0.55,navy], [1.62,0.58,cobalt], [1.645,0.58,gold], [1.66,0.405,porcelain],
    [1.706,0.405,cobalt], [1.725,0.37,gold], [1.75,0.245,porcelain], [1.803,0.216,cobalt],
    [1.84,0.255,gold], [1.901,0.392,navy], [2.02,0.526,cobalt], [2.054,0.54,gold],
    [2.18,0.583,porcelain], [2.34,0.594,porcelain], [2.396,0.578,gold],
    [2.489,0.525,cobalt], [2.523,0.554,porcelain], [2.558,0.601,gold],
    [2.585,0.532,navy], [2.624,0.602,gold], [2.674,0.56,cobalt],
    [2.714,0.493,porcelain], [2.817,0.409,cobalt], [2.893,0.261,cobalt],
    [2.909,0.14,porcelain], [2.955,0.107,gold], [2.993,0.132,cobalt], [3.018,0.098,gold],
  ],24)
  const polar = (a: number, y: number, r: number): Point => [sin(a)*r,y,z+cos(a)*r]
  const petal = (low: Point, left: Point, high: Point, right: Point, ridge: Point, tone: number) => {
    tri(low,right,ridge,tone)
    tri(right,high,ridge,tone)
    tri(high,left,ridge,tone)
    tri(left,low,ridge,tone)
  }
  // Raised cobalt petals on white porcelain. The leaves alternate with
  // their negative image on the dome, radiating from the base of the knop.
  for (let i=0; i<16; i++) {
    const a = i*PI/8
    petal(polar(a,2.06,0.548),polar(a-0.18,2.24,0.596),polar(a,2.365,0.598),
      polar(a+0.18,2.24,0.596),polar(a,2.24,0.647),i%2 ? cobalt : navy)
    petal(polar(a,2.72,0.49),polar(a-0.125,2.812,0.422),polar(a,2.903,0.25),
      polar(a+0.125,2.812,0.422),polar(a,2.856,0.421),i%2 ? sky : porcelain)
    oval(polar(a,2.367,0.593),[0.026,0.029,0.026],i%2 ? porcelain : gold,5,2)
  }
  // Shell cameo set into the gold band on the face of the bowl.
  oval([0,2.312,0.523],[0.181,0.178,0.074],gold,12,7)
  oval([0,2.312,0.552],[0.151,0.149,0.058],navy,10,6)
  shell(s,0,2.233,0.604,0.173)
  for (const side of [-1,1]) {
    const at = (x: number,y: number): Point => [side*x,y,z]
    tube([at(0.56,2.16), at(0.69,2.25), at(0.81,2.402), at(0.85,2.52), at(0.826,2.607),
      at(0.758,2.645), at(0.682,2.629), at(0.644,2.562), at(0.671,2.511), at(0.714,2.518)],
    [0.075,0.054,0.036,0.038,0.044,0.047,0.04,0.034,0.028,0.021],gold,7)
    tube([at(0.54,2.402),at(0.665,2.344),at(0.762,2.349)],[0.058,0.026,0.023],gold,6)
    oval(at(0.711,2.521),[0.039,0.039,0.047],porcelain,7,4)
  }
  const arc: Point[] = []
  for (let i=-4; i<=4; i++) arc.push([0.147*sin(i*0.56),3.166-0.119*cos(i*0.56),z])
  tube(arc,[0.007,0.023,0.039,0.049,0.06,0.049,0.039,0.023,0.007],gold,8)
  oval([0,3.177,z],[0.076,0.08,0.076],porcelain,9,5)
}

// Accordion folds cant forward along the flutes. Each fan has pearl tips,
// a double border and a blue lining visible from the side.
function fan({quad,oval,tube}: Sculpture, side: number) {
  const flute = (i: number, radius: number): Point => {
    const angle = -0.098 + 0.052*i
    return [side*(0.595+radius*sin(angle)),1.65+radius*cos(angle),
      -0.56 - 0.16*radius + 0.13*sin(angle) + (i%2 ? 0.051 : 0)*radius]
  }
  const tip = (index: number) => 1.38-0.019*index + (index%2 ? 0.065 : 0)
  tube([flute(8,-0.09),flute(8,0.12)],[0.058,0.041],gold,6)
  for (let i=0; i<16; i++) {
    let a = flute(i,0.03), b = flute(i+1,0.03)
    for (const [r,tone] of [[0.25,gold],[0.62,navy],[0.66,gold],
      [0.84,i%2 ? porcelain : sky],[0.95,cobalt],[1,gold]] as const) {
      const c = flute(i+1,tip(i+1)*r), d = flute(i,tip(i)*r)
      if (side>0) quad(a,b,c,d,tone)
      else quad(d,c,b,a,tone)
      a = d
      b = c
    }
    const back = ([x,y,z]: Point): Point => [x,y,z-0.021]
    const lo = back(flute(i,0.03)), hi = back(flute(i+1,0.03))
    if (side>0) quad(back(a),back(b),hi,lo,navy)
    else quad(lo,hi,back(b),back(a),navy)
    quad(a,b,back(b),back(a),gold)
    if (i%2) oval(a,[0.024,0.032,0.024],porcelain,5,2)
  }
}

// A scallop pendant. Curved ribs grow from the hinge into separate lobes.
function shell({tri,quad,oval}: Sculpture, x: number, y: number, z: number, size: number) {
  const point = (i: number,t: number): Point => {
    const a = (i-9)*0.12, r = size*t*(1-0.034*Math.abs(i-9)+(i%2 ? 0.068 : 0))
    return [x+r*sin(a),y+r*cos(a),z+size*(0.27*sin(t*2.55)+(i%2 ? 0.11*t : 0))]
  }
  for (let i=0; i<18; i++) {
    const a = point(i,0.54), b = point(i+1,0.54)
    tri([x,y,z],b,a,i%2 ? porcelain : 3.71)
    quad(a,b,point(i+1,1),point(i,1),i%2 ? porcelain : 3.81)
  }
  oval([x,y,z],[size*0.22,size*0.15,size*0.15],gold,6,3)
}

// A gathered runner over each end of the altar, with two rows of braid.
function drape(s: Sculpture, side: number) {
  const {quad,oval,tube} = s
  const fold = (i: number,y: number,z: number): Point => [
    side*(0.775+0.039*i),y,z+0.035*sin(i*1.84)]
  const hem = (j: number) => 0.58+0.154*cos(j*PI/6)
  for (let i=0; i<12; i++) {
    let a = fold(i,1.587,-0.58), b = fold(i+1,1.587,-0.58)
    for (const [drop,z,tone] of [[0,0.622,cobalt],[0.04,0.773,cobalt],
      [0.17,0.797,sky],[0.87,0.763,cobalt],[0.91,0.758,gold],
      [0.98,0.752,porcelain],[1,0.752,gold]] as const) {
      const c = fold(i+1,1.587-drop*(1.587-hem(i+1)),z), d = fold(i,1.587-drop*(1.587-hem(i)),z)
      if (side>0) quad(d,c,b,a,tone)
      else quad(a,b,c,d,tone)
      a = d
      b = c
    }
  }
  // Shorter satin return over the end of the table.
  const end = (i: number,t: number): Point => {
    const [x,,z] = fold(12,0,0.622-0.12*i)
    return [x + side*0.026*t*sin(i*1.63),1.587-t*(0.477+0.248*cos(PI*i/10)),z]
  }
  const corner = (drop: number,z: number) => fold(12,1.587-drop*(1.587-hem(12)),z)
  const seam = (a: Point,b: Point,c: Point,d: Point,tone: number) => {
    if (side>0) quad(d,c,b,a,tone)
    else quad(a,b,c,d,tone)
  }
  seam(corner(0.04,0.773),end(0,0),end(0,0.17),corner(0.17,0.797),sky)
  seam(corner(0.17,0.797),end(0,0.17),end(0,0.87),corner(0.87,0.763),cobalt)
  seam(corner(0.87,0.763),end(0,0.87),end(0,0.91),corner(0.91,0.758),gold)
  seam(corner(0.91,0.758),end(0,0.91),end(0,0.95),corner(0.98,0.752),porcelain)
  seam(corner(0.98,0.752),end(0,0.95),end(0,1),corner(1,0.752),gold)
  for (let i=0; i<10; i++) {
    for (const [from,to,tone] of [[0,0.87,navy],[0.87,0.95,porcelain],[0.95,1,gold]] as const) {
      seam(end(i,from),end(i+1,from),end(i+1,to),end(i,to),tone)
    }
  }
  // Groups of seven white and blue beads gathered to a single shell.
  const cord: Point[] = []
  for (let i=0; i<=28; i++) {
    const t = (i-14)/14
    const x = side*(0.987+0.164*sin(PI*t/2))
    const y = 0.659+0.93*Math.abs(t)
    const centre: Point = [x,y,0.842-0.037*t*t]
    oval(centre,[0.039,0.041,0.036],i%7 ? (Math.abs(i-14)<7 ? porcelain : cobalt) : gold,5,2)
    if (i%2===0) cord.push(centre)
  }
  cord.unshift([side*0.823,1.575,0.597])
  cord.push([side*1.151,1.575,0.597])
  tube(cord,0.009,gold,4)
  shell(s,side*0.987,0.505,0.827,0.226)
}

function candle({lathe,tube}: Sculpture, side: number) {
  const x = side*1.053, z = 0.099
  lathe(x,z,[
    [1.586,0.136,2.64],[1.655,0.142,gold],[1.711,0.07,gold],
    [1.879,0.035,cobalt],[1.946,0.071,gold],[2.019,0.055,gold],
    [2.099,0.131,2.76],[2.134,0.13,gold],[2.141,0.074,2.7],
    [2.503,0.07,porcelain],[2.518,0.052,15.91],[2.5,0.012,15.74],
  ],9)
  tube([[x,2.497,z],[x-0.004,2.561,z]],0.012,5.73,5)
  tube([[x,2.54,z],[x,2.598,z],[x+0.023,2.657,z],[x-0.005,2.738,z]],
    [0.011,0.053,0.032,0.004],4.95,8)
}

// Fold each petal around a midrib and lift its rounded end towards the light.
function bouquet({tri,quad,oval,tube}: Sculpture, side: number) {
  const flower = (x: number,y: number,z: number,r: number,angle: number) => {
    const centre: Point = [x,y,z]
    tube([[side,1.58,0.245],centre],0.021,8.69,4)
    for (let i=0; i<6; i++) {
      const a = i*PI/3+angle
      const at = (u: number,v: number,w: number): Point =>
        [x+r*(u*cos(a)+v*sin(a)), y+r*(v*cos(a)-u*sin(a)), z+r*w]
      const p = at(-0.338,0.581,0.21), q = at(0.33,0.587,0.27)
      const l = at(-0.236,0.912,0.29), h = at(0.242,0.899,0.28)
      const m = at(0,0.612,0.179), tip = at(0,1.021,0.363)
      tri(centre,q,m,porcelain)
      quad(q,h,tip,m,porcelain)
      tri(tip,l,m,3.84)
      quad(centre,m,l,p,3.84)
    }
    oval([x,y,z+0.038],[r*0.26,r*0.26,r*0.28],gold,6,3)
  }
  // Split blades of glossy leaves fan out between the candles and flowers.
  for (const [x,y,z] of [[1.346,2.224,0.116],[1.25,2.348,0.21],[0.753,2.287,0.02],
    [0.67,2.019,0.364],[1.377,1.699,0.398],[0.543,1.898,0.534],[0.805,2.036,0.412]] as const) {
    const base: Point = [side,1.588,0.21]
    const tip: Point = [side*x,y,z]
    const u = side*(0.425+0.575*x), v = 0.675+0.575*y
    const mid: Point = [u,v,z+0.063]
    const dx = 0.105*(y-1.59), dy = 0.105*side*(x-1)
    const l: Point = [u-dx,v+dy,z-0.017], r: Point = [u+dx,v-dy,z-0.017]
    quad(base,r,tip,mid,8.82)
    quad(base,mid,tip,l,8.58)
    quad(base,l,tip,r,8.69)
  }
  flower(1.153*side,1.959,0.302,0.165,0.23*side)
  flower(0.895*side,1.907,0.42,0.153,0.6*side)
  flower(1.105*side,1.732,0.533,0.14,0.42)
}

function offerings(s: Sculpture) {
  const {oval,lathe,tube,quad,tri} = s
  for (const side of [-1,1]) {
    const x = side*0.644
    lathe(x,0.457,[[1.56,0.162,gold],[1.634,0.218,cobalt],[1.667,0.215,gold]],9)
    for (const [u,y,z,r] of [[0.138,1.753,0.451,0.123],[-0.065,1.755,0.509,0.118],
      [0.023,1.883,0.375,0.128]] as const) {
      oval([x+u*side,y,z],[r,r*0.922,r],13.9,8,4)
      oval([x+u*side-0.033,y+r*0.9,z],[0.068,0.017,0.036],8.79,5,2)
    }
    shell(s,side*0.409,1.585,0.636,0.145)
    shell(s,side*0.814,1.578,0.645,0.131)
  }
  // Miniature sailing boat resting on a tray in front of the sopera.
  const z = 0.556
  lathe(0,0.47,[[1.56,0.214,navy],[1.59,0.297,gold],[1.619,0.311,porcelain]],12)
  tube([[-0.318,1.757,z],[-0.206,1.695,z],[0.133,1.688,z],[0.257,1.712,z],[0.354,1.766,z]],
    [0.021,0.082,0.087,0.067,0.014],navy,7)
  tube([[-0.322,1.775,z],[-0.151,1.746,z+0.066],[0.128,1.743,z+0.069],[0.35,1.78,z]],0.017,gold,5)
  tube([[-0.03,1.7,z],[-0.03,2.104,z]],0.014,7.7,6)
  const sail = (side: number,w: number,y: number,tone: number) => {
    const a: Point = [-0.03,y,z], b: Point = [-0.032,1.79,z]
    const c: Point = [side*w-0.03,1.79,z]
    const d: Point = [side*w*0.33-0.03,1.89,z+0.034]
    const e: Point = [side*w*0.71-0.03,y*0.5+0.889,z+0.045]
    if (side>0) {
      tri(a,b,d,tone)
      quad(b,c,e,d,tone)
      tri(a,d,e,tone)
    } else {
      tri(a,d,b,tone)
      quad(b,d,e,c,tone)
      tri(a,e,d,tone)
    }
  }
  sail(1,0.269,2.048,porcelain)
  sail(-1,0.205,1.985,sky)
  tri([-0.033,2.105,z+0.011],[-0.164,2.074,z-0.027],[-0.033,2.058,z+0.011],gold)
}

/** A Yemayá altar in blue and white, with the sea on the front of the table. */
export function yemaya(s: Sculpture) {
  sopera(s)
  for (const side of [-1,1]) {
    fan(s,side)
    drape(s,side)
    candle(s,side)
    bouquet(s,side)
  }
  offerings(s)
}
