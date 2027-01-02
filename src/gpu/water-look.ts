import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { boils } from '@waterfallsim/studio/scene/boil-away'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import type { FallsLook } from '@waterfallsim/studio/scene/real-falls'
import { draftFrame, type Settings } from '@waterfallsim/studio/scene/settings'
import { stainActive } from '@waterfallsim/studio/scene/water-stain'
import type { Look, ShowLook } from '@waterfallsim/studio/graphics/looks'
import { mistActive } from '@waterfallsim/studio/graphics/mist'
import { photographic, sheetLook } from '@waterfallsim/studio/graphics/opening'
import type { OpeningDetails, Rock, ScenePipelines } from '@waterfallsim/studio/graphics/pipelines'

const sheets = {
  '': 'plain falls',
  Real: 'real falls',
  Surge: 'surging falls',
  Kinds: 'kinds of surges',
} as const satisfies Record<FallsLook, Look>

interface WaterFrame {
  details: OpeningDetails | undefined
  hits: boolean
  placed: boolean
  slide: boolean
  falls: boolean
  shaped: boolean | undefined
}

/** Keep the previous sheet until its replacement compiles. At zero
 * strength the two render identically. A, B and each preview have
 * independent selections even though they share the pipeline cache. */
export class WaterLook {
  sheet: FallsLook = ''
  private stained = false
  private boiling = false

  select(s: Settings, p: ScenePipelines, shows: ShowLook, frame: WaterFrame) {
    const { hits, placed, slide, falls, shaped } = frame
    const wanted = sheetLook(s)
    const wantsStain = stainActive(s)
    const photoreal = photographic(s)

    // Rock can interrupt both the current curtain and the incoming one.
    const onPlaced = hits && placed && s.rockSpray > 0
    const key = `${this.sheet} ${wanted} ${mistActive(s)} ${wantsStain}`
    const struck = shows('struck rock', hits && !onPlaced, key)
    const parted = shows('placed rock', onPlaced, key)
    const rock: Rock = hasGorge(s) ? 'courses' : parted ? 'parted' : struck ? 'struck' : 'clear'

    if (shows(sheets[wanted], true, `${rock} ${wantsStain}`)) this.sheet = wanted
    const look = this.sheet
    for (const other of ['', 'Real', 'Surge', 'Kinds'] as const) {
      if (other !== look) shows(sheets[other], false)
    }

    const stainKey = `${rock} ${wanted} ${slide}`
    if (shows(wantsStain ? 'stained water' : 'clean water', true, stainKey)) this.stained = wantsStain
    const stain = this.stained
    shows(stain ? 'clean water' : 'stained water', false)
    // Keep the tint out of other passes until the sheet can show it too.
    const inked = stain || !wantsStain ? s : Object.assign(draftFrame(s), { stainTannin: 0, stainSilt: 0 })

    const wantsBoil = boils(s)
    const boilKey = `${rock} ${wanted} ${wantsStain}`
    if (shows(wantsBoil ? 'boiling falls' : 'whole falls', true, boilKey)) this.boiling = wantsBoil
    const boil = this.boiling
    shows(boil ? 'whole falls' : 'boiling falls', false)

    // A dry sheet can start flowing again without a new compilation.
    const skins = falls && photoreal && shareOf(s, 'Water') > 0
    const glints =
      shows('glints', skins, `${rock} ${look} ${stain} ${boil}`) ||
      (skins && p.hasGlisten(rock, look, stain, boil, shaped, frame.details))

    return { rock, look, stain, boil, glints, inked, photoreal, steam: boil && wantsBoil }
  }
}
