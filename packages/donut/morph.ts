import { mirrorSweep } from '@waterfallsim/sdk/sweep'
import { defaultMotion, type MorphStyle } from '@waterfallsim/donut/math/deform'
import { transition, position, deckKeys, presetScene, type Deck, type Mix, type Scene, type Slot } from '@waterfallsim/donut/scene'
import { betweenMove, PRESETS, presetById, SHAPES, wrapPosition, type Term, type UV } from '@waterfallsim/donut/math'

export function capture(s: Scene): Deck {
  return Object.fromEntries(deckKeys.map(key => [key,s[key]])) as Deck
}

export function presetSlot(s: Scene, id: string): Slot {
  const p = presetById(id)
  if (!p) throw RangeError('Unknown preset')
  return { title: p.name, preset: id, deck: capture(presetScene(s,p)) }
}

export function startMix(s: Scene): Mix {
  const original = capture(s)
  return { original, a: { title: 'Current surface', preset: '', deck: original },
    b: presetSlot(s, presetById('octaves')?.id ?? PRESETS[0]!.id), position: 0, flipped: false,
    mode: 'Shape morph', motion:{...defaultMotion}, seconds: 4, glideMs: 110, delay: 0, from: 0, to: 1000, pattern: 'Ping-pong' }
}

/** Replace just the geometry of a mix slot. Keep waves, paint and camera. */
export function shapeSlot(slot:Slot, id:Deck['shapeId']):Slot {
  if (slot.deck.shapeId===id) return slot
  const {shapeId,probe,probe2,pin,loop} = position(id)
  return {title:slot.title,preset:'',deck:{...slot.deck,shapeId,probe,probe2,pin,loop}}
}

export const shapeStudies: readonly [string,Deck['shapeId'],Deck['shapeId'],Partial<MorphStyle>][] = [
  ['Pinch the hole','donut','horn',{ease:'Smooth'}],
  ['Ring to globe','donut','sphere',{ease:'Sine',inflate:14}],
  ['Unroll','tube','sheet',{front:'Along U',delay:34,ease:'Smooth'}],
  ['Saddle flip','saddle','saddleinv',{front:'From center',ease:'Smoother'}],
  ['Twisted ribbon','sheet','mobius',{twist:125,spin:35,ease:'Sine'}],
  ['Water ripples','disc','conoid3',{front:'From edges',delay:36,ripple:.16,waves:5,lift:.16}],
]

/** Keep the chosen waves on either side while trying a geometry recipe. */
export function shapeStudy(m:Mix,index:number):Mix {
  const study=shapeStudies[index]
  if (!study) throw RangeError('Unknown shape study')
  const [,source,target,params]=study
  return {...m,a:shapeSlot(m.a,source),b:shapeSlot(m.b,target),motion:{...defaultMotion,...params},
    position:.5,mode:'Shape morph',flipped:false,from:0,to:1000}
}

export function swapMix(m: Mix): Mix {
  return { ...m, a: m.b, b: m.a, position: 1 - m.position, flipped: !m.flipped,
    ...mirrorSweep(m) }
}

const lerp = (a: number, b: number, t: number) => a + (b-a)*t
const smooth = (t: number) => t*t*(3-2*t)
const clamp = (t: number) => Math.min(1,Math.max(0,t))

/** Match by frequency and occurrence. A silent partner fades unmatched
 * rows in or out. Stable slot identities keep the Explorer rows in place. */
export function blendRows(a: Term[], b: Term[], t: number, cascade = false) {
  if (!Number.isFinite(t) || t < 0 || t > 1) throw RangeError('Position must be in [0,1]')
  if (t === 0) return a
  if (t === 1) return b
  const free = new Map<number,number[]>()
  b.forEach((row, i) => {
    const indexes = free.get(row.n) ?? []
    indexes.push(i)
    free.set(row.n,indexes)
  })
  const used = new Set<number>()
  const pairs: [Term | undefined, Term | undefined][] = a.map(row => {
    const i = free.get(row.n)?.shift()
    if (i === undefined) return [row,undefined]
    used.add(i)
    return [row,b[i]]
  })
  b.forEach((row,i) => { if (!used.has(i)) pairs.push([undefined,row]) })
  const ids = new Set(a.map(row => row.id))
  return pairs.map(([left,right], i) => {
    const row = (left ?? right)!
    const f = cascade ? smooth(clamp((t - .4*i/Math.max(1,pairs.length-1))/.6)) : t
    let id = row.id
    if (!left) {
      let attempt = 0
      while (ids.has(id)) id = 'mix-' + i + '-' + attempt++
      ids.add(id)
    }
    return { ...row, id, amount: {
      x: lerp(left?.amount.x ?? 0, right?.amount.x ?? 0, f),
      y: lerp(left?.amount.y ?? 0, right?.amount.y ?? 0, f),
    } }
  })
}

/** Reverse the rail, keeping the two physical surfaces in the same order. */
export function mixLayers(m: Mix) {
  const a = (m.flipped ? m.b : m.a).deck
  const b = (m.flipped ? m.a : m.b).deck
  const t = m.flipped ? 1-m.position : m.position
  const geometric = m.mode==='Shape morph' || (m.mode!=='Soft morph' && a.shapeId!==b.shapeId)
  const dual = !geometric && (m.mode === 'Soft morph' || a.terms.length + b.terms.length > 512 ||
    (['paint','spread','relief','reliefSize','contours','paintAll'] as const).some(k => a[k] !== b[k]))
  return { a,b,t,dual,opacity: smooth(t) }
}

/** The material chart remains stable through a geometric morph. For a
 * two-picture dissolve the instruments read the nearer scene. */
export function mixScene(s: Scene, mix: Mix): Scene {
  const {a,b,t,dual} = mixLayers(mix)
  const near = t < .5 ? a : b
  if (dual || t === 0 || t === 1) return { ...s, ...near, mix }
  if (transition(mix)) {
    // A remains the material coordinate system for the whole open interval.
    const terms = a.terms.length+b.terms.length<=512 ? blendRows(a.terms,b.terms,t) : near.terms
    const delta = ((b.azimuth-a.azimuth+540)%360)-180
    return {...s,...a,mix,terms,azimuth:((a.azimuth+delta*t+540)%360)-180,
      zoom:lerp(a.zoom,b.zoom,t),elevation:lerp(a.elevation,b.elevation,t)}
  }
  const sh = SHAPES[a.shapeId]
  const move = (p: UV, q: UV) => {
    const { du, dv } = betweenMove(sh,p,q)
    return wrapPosition(sh,{u:p.u + du*t, v:p.v + dv*t})
  }
  const angle = (b.azimuth - a.azimuth + 540) % 360 - 180
  return { ...s, ...near, mix,
    probe: move(a.probe,b.probe), probe2: move(a.probe2,b.probe2), pin: move(a.pin,b.pin),
    zoom: lerp(a.zoom,b.zoom,t), elevation: lerp(a.elevation,b.elevation,t),
    azimuth: (a.azimuth + angle*t + 540) % 360 - 180,
    terms: blendRows(a.terms,b.terms,t,mix.mode === 'Cascade morph') }
}
