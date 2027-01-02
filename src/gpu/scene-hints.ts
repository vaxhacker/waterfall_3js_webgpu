import { railVertices } from '@waterfallsim/studio/graphics/benson-bridge'
import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { boils } from '@waterfallsim/studio/scene/boil-away'
import { hasBranches } from '@waterfallsim/studio/scene/branches'
import { floodActive } from '@waterfallsim/studio/scene/flood-memory'
import { hasIceCone } from '@waterfallsim/studio/scene/ice-cone'
import { hasIceFront } from '@waterfallsim/studio/scene/ice-front'
import { hasBuildings, landParts } from '@waterfallsim/studio/scene/land-parts'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { lichenGrows, mossGrows } from '@waterfallsim/studio/scene/moss'
import { moteBatches } from '@waterfallsim/studio/scene/motes'
import { palmGrove } from '@waterfallsim/studio/scene/palms'
import { rocksPlaced } from '@waterfallsim/studio/scene/placed-rocks'
import type { FallsLook } from '@waterfallsim/studio/scene/real-falls'
import { redwoodsGrow } from '@waterfallsim/studio/scene/redwoods'
import { orderedPasses, passPriority } from '@waterfallsim/studio/scene/render-priority'
import { slides } from '@waterfallsim/studio/scene/rock-slide'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { boiling } from '@waterfallsim/studio/scene/thermal'
import { stainActive } from '@waterfallsim/studio/scene/water-stain'
import { localSheet } from '@waterfallsim/studio/scene/whitewater'
import { coverageUniforms } from '@waterfallsim/studio/scene/zone-effects'
import { softBamboo } from '@waterfallsim/studio/graphics/bamboo'
import { hasVines } from '@waterfallsim/studio/graphics/creepers'
import { warmDye } from '@waterfallsim/studio/graphics/dye-atlas'
import { frontPasses } from '@waterfallsim/studio/graphics/ice-front'
import { lavaBurning } from '@waterfallsim/studio/graphics/lava-fire'
import { LocalReflection } from '@waterfallsim/studio/graphics/local-reflection'
import type { Looks } from '@waterfallsim/studio/graphics/looks'
import { farbankActive, mistActive } from '@waterfallsim/studio/graphics/mist'
import { coatPlants, coatSupports, strandsGrow } from '@waterfallsim/studio/graphics/moss-coat'
import {
  openingDetails,
  photographic,
  sheetLook,
  sharedGradeNeeded,
} from '@waterfallsim/studio/graphics/opening'
import {
  fallsPass,
  type LandPass,
  type Rock,
  type ScenePipelines,
} from '@waterfallsim/studio/graphics/pipelines'
import { warmPost } from '@waterfallsim/studio/graphics/post-processing'
import { birdPlumage, type PropPass, type SceneProp, sceneProps } from '@waterfallsim/studio/graphics/props'
import { rainOnWater } from '@waterfallsim/studio/graphics/rain-contacts'
import { Relief } from '@waterfallsim/studio/graphics/relief'
import { treeRootPasses } from '@waterfallsim/studio/graphics/tree-root-draw'
import { warmPatterns } from '@waterfallsim/studio/graphics/wet-patterns'

export interface HintOptions {
  /** A cut or staged scene can ignore the outgoing falls. */
  target?: 'staged' | 'cut'
  /** An edit changes which coverage targets a pass writes. */
  edit?: 'zones' | 'mask'
  morph?: boolean
}

interface SceneView {
  device: GPUDevice
  pipelines: ScenePipelines
  props: PropPass
  looks: Looks
  miniature: boolean
  hasArchitecture: boolean
  sheet: FallsLook
  falling: boolean
  rock: Rock
}

interface HintPlan extends HintOptions {
  shaped: boolean | undefined
  roots: ReturnType<typeof treeRootPasses>
  own: ReturnType<typeof landParts>
  plain: boolean
  lake: boolean
  flooded: boolean
  glisten: boolean
  misty: boolean
  boil: boolean
}

export function coverageShape(s: Settings, edit?: HintOptions['edit']) {
  if (edit) return edit === 'mask'
  const [active, masked] = coverageUniforms(s)
  return active ? !!masked : undefined
}

export function landPasses(p: ScenePipelines, s: Settings, shaped?: boolean, own = landParts(s)) {
  const flooded = floodActive(s),
    passes: [LandPass, typeof own][] = [['rocks', own]]
  // Only the lake changes the pool shader. Bank objects use the stone pass.
  passes.push([stainActive(s) ? 'stained pool' : 'pool', own.filter(part => part === 'lake')])
  if (flooded) passes.push(['floodRocks', own])
  if (s.hardFloor) passes.push(['floor', own])
  if (slides(s)) {
    passes.push(['slideStone', own])
    if (flooded) passes.push(['floodSlideStone', own])
  }
  // Plain land waits only for what a land with parts had in its place.
  return passes
    .filter(([pass, parts]) => parts.length || p.displaced(pass, shaped))
    .sort(([a], [b]) => passPriority(a) - passPriority(b))
}

// Keep dependent requests together. All families still start inside the same
// gather, so a cut joins existing jobs and a look ahead spends just one slot.
const families = {
  curtain: warmWater,
  rocks: warmTerrain,
  shadow: warmLighting,
  props: warmPlantsAndAnimals,
  weather: warmEffects,
  output: warmFinish,
}
const hintOrder = orderedPasses(Object.keys(families) as (keyof typeof families)[]).map(key => families[key])

export function warmScene(s: Settings, view: SceneView, options: HintOptions) {
  const own = landParts(s)
  const glisten = view.falling && photographic(s) && shareOf(s, 'Water') > 0
  const plan = {
    ...options,
    shaped: coverageShape(s, options.edit),
    roots: treeRootPasses(s),
    own,
    plain: !own.length,
    lake: own.includes('lake'),
    flooded: floodActive(s),
    glisten,
    misty: !view.miniature && (farbankActive(s) || (glisten && mistActive(s))),
    boil: boils(s),
  }
  for (const warm of hintOrder) warm(s, view, plan)
}

function warmTerrain(s: Settings, view: SceneView, plan: HintPlan) {
  const { pipelines: p } = view
  const { own, plain, lake, shaped, target, flooded } = plan
  for (const pass of landPasses(p, s, shaped, own)) p.warmLand(...pass, shaped)
  if (shaped !== undefined) {
    for (const pipeline of [...(lake ? [] : [p.pool]), ...(plain ? [p.rocks] : []), p.scanned, p.sky])
      p.warmCoverage(pipeline, shaped)
    if (s.freeze < 100 && (s.spray || (s.maskScale && s.maskDrips))) p.warmCoverage(p.spray, shaped)
  }
  // During a manual cut the new bank may still be in the worker.
  const built = target === 'staged' ? view.hasArchitecture : hasBuildings(s)
  if (flooded) {
    if (plain) p.warm('floodRocks', shaped)
    p.warm('floodScanned', shaped)
  }
  if (built) p.warm(flooded ? 'floodBuilt' : 'built', shaped)
  if (railVertices(s)) p.warm('bridgeRail', shaped)
  if (s.hardFloor && plain) p.warm('floor', shaped)
}

// These jobs depend only on the initial settings. Queue them behind the
// atlas request, while the worker prepares the landscape. The regular warm
// pass will join the same jobs and recheck the actual view before drawing.
export function warmOpeningEffects(p: ScenePipelines, s: Settings) {
  if (s.shadows) {
    p.warm('shadow')
    p.warm('scanShadow')
  }
  warmRays(p, s)
  warmWeather(p, s)
  warmGlow(p, s)
}

function warmLighting(s: Settings, view: SceneView, { edit, roots }: HintPlan) {
  const { pipelines: p } = view
  if (!edit && s.shadows) {
    p.warm('shadow')
    p.warm('scanShadow')
    if (s.foliage && s.hemp > 0 && s.hempForm !== 'Classic fans') p.warm('hempShadow')
    if (roots) p.warm(roots.shadow)
    if (s.poppies > 0) p.warm('poppyShadow')
    if (palmGrove(s)) p.warm('groveShadow')
    if (s.foliage && (hasBranches(s) || hasVines(s))) p.warm('vineShadow')
    if (s.horses) p.warm('horseShadow')
    if (s.deer) for (const key of ['deerShadow', 'deerHeadShadow'] as const) p.warm(key)
  }
  if (s.sunColumns) {
    p.warm('reflectedColumns')
    p.warm('addColumns')
  }
  if (!edit) warmRays(p, s)
}

function warmRays(p: ScenePipelines, s: Settings) {
  if (s.rayFocus) {
    p.warmRayGrid()
    p.warm('rayLight')
  }
}

function warmWeather(p: ScenePipelines, s: Settings, shaped?: boolean) {
  const precipitation = s.weather !== 'Clear' && s.rain
  if (precipitation || (s.foliage && s.leafFall))
    p.warm(p.plain && !precipitation ? 'leafWeather' : 'weather', shaped)
}

function warmGlow(p: ScenePipelines, s: Settings) {
  if (s.bloom || (s.halation && !s.filmBypass && s.filmWet)) {
    p.warm('highlights')
    p.warm('horizontalGlow')
  }
}

function warmFinish(s: Settings, view: SceneView, { edit, morph = false }: HintPlan) {
  const { device, pipelines: p } = view
  if (edit) return
  warmGlow(p, s)
  if (s.shutter) p.warm('shutter')
  if (s.patternMix) p.warmOwn('wet patterns', inTurn => warmPatterns(device, inTurn))
  warmPost(p, s, morph)
}

function warmPlantsAndAnimals(s: Settings, view: SceneView, { shaped, edit, roots, target }: HintPlan) {
  const { pipelines: p, looks, miniature } = view
  const prepare = (item: SceneProp) => p.warmProp(item, shaped)
  if (s.pourLocked) {
    p.warm('glass', shaped)
    if (s.crown && !s.hardFloor) p.warm('crown', shaped)
  }
  if (target === 'staged') view.props.warm(s, birdPlumage(s, miniature), prepare)
  else for (const prop of sceneProps) if (prop.instances(s) > 0) prepare(prop)
  if (roots) prepare(roots.surface)
  const shadows = !edit && s.shadows
  if (photographic(s) && !miniature && s.quality !== 'Low' && s.foliage && s.foliageFilter > 0)
    for (const edges of ['leafEdges', 'poolLeaves'] as const) p.warm(edges, shaped)
  if (!miniature && s.region === 'Bamboo grove' && softBamboo(s))
    for (const edges of ['bambooRim', 'bambooWisp'] as const) p.warm(edges, shaped)
  if (s.poppies > 0) p.warm('poppies', shaped)
  if (palmGrove(s)) p.warm('grove', shaped)
  if (s.foliage && (hasBranches(s) || hasVines(s)))
    for (const key of ['vines', 'vineLee'] as const) p.warm(key, shaped)
  if (mossGrows(s) || lichenGrows(s)) {
    p.warmMossWork(strandsGrow(s))
    if (strandsGrow(s)) p.warm('mossStrands', shaped)
    for (const plant of coatPlants(s))
      for (const support of coatSupports(s)) p.warm(`${plant}${support}`, shaped)
  }
  if (s.horses) p.warm('horses', shaped)
  if (s.deer)
    for (const key of ['deer', 'deerHead', 'deerHair', 'deerFur', 'deerGround'] as const) p.warm(key, shaped)
  if (redwoodsGrow(s) && !p.lookingAhead) {
    const giant = s.redwoodKind === 'Giant sequoia',
      done = p.warmRedwoods(giant, shadows, shaped)
    looks.prepare(giant ? 'sequoias' : 'redwoods', ` ${shaped}`, done)
    if (shadows) looks.prepare('redwood shadows', ` ${shaped}`, done)
  }
  if (s.xmasTrees) p.warmXmas(shadows, shaped)
}

function warmEffects(s: Settings, view: SceneView, plan: HintPlan) {
  const { shaped, edit, flooded, plain } = plan
  const { pipelines: p, device, miniature, falling, rock } = view
  if (plan.misty) p.warmMist(rock, false, shaped)
  if (plan.boil) p.warmMist(rock, true, shaped)
  if (s.orbCount >= 0.5) for (const key of ['sphere', 'drips'] as const) p.warm(key, shaped)
  if ((!miniature && s.orbCount >= 0.5 && s.orbLocal > 0) || localSheet(s, miniature, falling)) {
    p.warm('probePool')
    p.warmOwn('reflection', inTurn => LocalReflection.warm(device, inTurn))
  }
  if (!edit && (s.contactShade || s.localContrast || (s.bloomReach && s.bloom)))
    p.warmOwn('relief', inTurn => Relief.warm(device, inTurn))
  if (s.dyeEnabled && s.riverEnabled) p.warmOwn('dye', inTurn => warmDye(device, inTurn))
  if (s.freeze > 0) p.warm('ice', shaped)
  if (hasIceCone(s)) {
    for (const key of ['icicles', 'iceGround', 'iceShell'] as const) p.warm(key, shaped)
    if (!edit && s.shadows)
      for (const key of ['icicleShadow', 'iceGroundShadow', 'iceShellShadow'] as const) p.warm(key)
  }
  if (hasIceFront(s)) for (const key of frontPasses) p.warm(key, shaped)
  if (s.barrelCount > 0) p.warm('barrels', shaped)
  if (s.outfallCount > 0) p.warm('outfalls', shaped)
  if (s.shardCount > 0) {
    p.warm('shards', shaped)
    if (s.shardGlow > 0) p.warm('shardGlow', shaped)
  }
  if (s.oreForge) {
    p.warm('forgePour', shaped)
    p.warm('forgeSparks', shaped)
  }
  if (s.fire) {
    p.warm('logs', shaped)
    p.warm('flame', shaped)
    p.warm('plume', shaped)
  }
  if (boiling(s).heat) {
    p.warm('bubble', shaped)
    p.warm('vapor', shaped)
  }
  if (lavaBurning(s)) void p.warmFire(shaped)
  if (moteBatches(s).length) p.warm(hasGorge(s) ? 'coursesMotes' : 'motes', shaped)
  if (s.lightning && s.boltType !== 'Sheet') p.warm('bolt', shaped)
  warmWeather(p, s, shaped)
  if (!miniature && rainOnWater(s)) p.warm('rainContacts', shaped)
  if (rocksPlaced(s)) p.warm(flooded ? 'floodPlacedStone' : 'placedStone', shaped)
  if (slides(s)) {
    // Like the falls and their spray, these are there before a dial leaves 0.
    if (plain) {
      p.warm('slideStone', shaped)
      if (flooded) p.warm('floodSlideStone', shaped)
    }
    for (const key of ['slideSheet', 'slideOver', 'slideSpray'] as const) p.warm(key, shaped)
    if (mistActive(s) && !miniature) p.warm('mistSlideSpray', shaped)
  }
}

function warmWater(s: Settings, view: SceneView, plan: HintPlan) {
  const { target, edit, shaped, plain, lake, glisten, misty, boil } = plan
  const { pipelines: p, sheet, rock } = view
  const look = sheetLook(s)
  // A send or mask edit keeps the current sheet and any incoming one.
  // Warming a plain fallback too would start a second, unused compilation.
  const looks = new Set<FallsLook>([look])
  if (!target && !edit) looks.add('')
  if (!target) looks.add(sheet)
  const stain = stainActive(s)
  // The sheet of the falls is there before Flow leaves 0.
  if (stain) p.warmStained(looks, rock, photographic(s), slides(s), lake, shaped)
  if (boil) p.warmBoiling(looks, rock, photographic(s) && shareOf(s, 'Water') > 0, stain, shaped)
  // A scene that opens with a stain or with boiling falls has no use for the passes without.
  const sheets = target && (stain || boil) ? new Set<FallsLook>() : looks
  const details = p.plain
    ? openingDetails(s, s.diveEnabled, p.quick && sharedGradeNeeded(s), p.quick)
    : undefined
  for (const sheet of sheets) p.warmSheet(fallsPass('Curtain', 'clear', sheet), shaped, details)
  if (rock !== 'clear')
    for (const sheet of sheets) p.warmSheet(fallsPass('Curtain', rock, sheet), shaped, details)
  if (details) {
    // A stained surface or a different bank already has its own full
    // program. Warm only the opening passes this scene can still draw.
    details.rocks &&= plain
    details.pool = !lake && !(target && stain) && details.pool
    details.curtain = sheets.has('') && details.curtain
    details.glisten = sheets.has('') && glisten && details.glisten
    details.realCurtain = sheets.has('Real') && details.realCurtain
    details.realGlisten = sheets.has('Real') && glisten && details.realGlisten
    const struck = rock === 'struck'
    details.struckCurtain &&= struck && sheets.has('')
    details.struckGlisten &&= struck && sheets.has('') && glisten
    details.struckRealCurtain &&= struck && sheets.has('Real')
    details.struckRealGlisten &&= struck && sheets.has('Real') && glisten
    details.struckSpray &&= struck
    p.warmDetails(details, shaped)
  }
  if (rock !== 'clear') {
    if (rock === 'courses') p.warm('upperPool', shaped)
    if (rock === 'parted') {
      p.warm('rockWater', shaped)
      p.warm('rockSheet', shaped)
      p.warm('rockSplash', shaped)
      if (misty) p.warm('mistRockSplash', shaped)
    }
    p.warm(`${rock}Spray`, shaped)
  }
  if (glisten)
    for (const sheet of sheets) {
      p.warmSheet(fallsPass('Glisten', 'clear', sheet), shaped, details)
      if (rock !== 'clear') p.warmSheet(fallsPass('Glisten', rock, sheet), shaped, details)
    }
}
