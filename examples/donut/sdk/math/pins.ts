import { SHAPES, type ShapeId } from '@waterfallsim/donut/math/shapes'
import type { UV } from '@waterfallsim/donut/math/measure'
type Surface = {shapeId:ShapeId; surveys:Surveys}

export interface SurveyPin extends UV {
  id: number
  name: string
  color: string
}
export interface PinSurvey {
  pins: readonly SurveyPin[]
  closed: boolean
  display: 'route' | 'pins' | 'hidden'
}
export type Surveys = Partial<Record<ShapeId, PinSurvey>>
export const pinLimit = 32
export const pinColors = {
  Coral:'#ff665e', Gold:'#ffcc45', Mint:'#44edc0', Sky:'#54baff', Lilac:'#bf94ff', Pink:'#ff80bf',
} as const

const empty: PinSurvey = { pins:[],closed:false,display:'route' }
export function surveyFor(s: Surface): PinSurvey {
  return s.surveys[s.shapeId] ?? empty
}

export function validateSurveys(data: Surveys) {
  const invalid = () => { throw TypeError('Invalid pin survey.') }
  if (!data || typeof data!=='object' || Array.isArray(data)) invalid()
  for (const [key,board] of Object.entries(data)) {
    if (!Object.hasOwn(SHAPES,key) || !board || Object.keys(board).length!==3 ||
        !Array.isArray(board.pins) || board.pins.length>pinLimit || typeof board.closed!=='boolean' ||
        (board.closed && board.pins.length<3) || !['route','pins','hidden'].includes(board.display)) invalid()
    const {u,v} = SHAPES[key as ShapeId]
    const ids = new Set<number>()
    for (const p of board.pins) {
      if (!p || Object.keys(p).length!==5 || !Number.isInteger(p.id) || p.id<1 || p.id>pinLimit || ids.has(p.id)
        || typeof p.color!=='string' || !/^#[0-9a-f]{6}$/i.test(p.color)
        || typeof p.name!=='string' || p.name.length>40 || /[\r\n\t]/.test(p.name)
        || !Number.isFinite(p.u) || p.u<u.min || p.u>u.max
        || !Number.isFinite(p.v) || p.v<v.min || p.v>v.max) invalid()
      ids.add(p.id)
    }
  }
}

/** A pasted name can hold tabs or line breaks, which a saved survey refuses. */
export const pinName = (text: string) => text.replace(/\s+/g,' ').trim()

/** Immutable, shape-local updates for DonutDocument.edit. Preset decks never own surveys. */
export function surveyPatch(s: Surface, patch: Partial<PinSurvey>) {
  const board = { ...surveyFor(s), ...patch }
  if (board.pins.length<3) board.closed = false
  const surveys = { ...s.surveys,[s.shapeId]:board }
  validateSurveys(surveys)
  return { surveys }
}

export function dropPin(s: Surface, at: UV, color: string = pinColors.Coral, name = '') {
  const {pins,display} = surveyFor(s)
  if (pins.length>=pinLimit) throw RangeError('All '+pinLimit+' pins are in use on this surface.')
  let id = 1
  while (pins.some(p => p.id===id)) id++
  return surveyPatch(s,{ pins:[...pins,{id,u:at.u,v:at.v,color,name}],display:display==='hidden'?'route':display })
}

export function editPin(s: Surface, id: number, change: Partial<Omit<SurveyPin,'id'>> | null) {
  const {pins} = surveyFor(s)
  if (!pins.some(p => p.id===id)) throw RangeError('Unknown pin')
  return surveyPatch(s,{ pins: change ? pins.map(p => p.id===id ? {...p,...change,id} : p) : pins.filter(p => p.id!==id) })
}

export function reorderPin(s: Surface, id: number, index: number) {
  const pins = [...surveyFor(s).pins]
  const from = pins.findIndex(p => p.id===id)
  if (from<0 || !Number.isInteger(index) || index<0 || index>=pins.length) throw RangeError('Invalid route position')
  pins.splice(index,0,...pins.splice(from,1))
  return surveyPatch(s,{pins})
}

/** Legs in travel order, with a single return to the start for a closed route. */
export function pinLegs({pins,closed}: PinSurvey) {
  return pins.slice(closed ? 0 : 1).map((_,i) => ({
    a:pins[i]!, b:pins[(i+1)%pins.length]!,
  }))
}
