import { drawing, drawingRecipes } from '@waterfallsim/studio/scene/drawing'
import { controls, defaults, looks, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { printRecipe, prints, textureGroups, type StudioLook } from '@waterfallsim/studio/scene/textures'

type Look = Settings['look']
const drawingKeys = Object.keys(drawing.controls) as (keyof typeof drawing.controls)[]
const byPrefix = (prefix: string) => drawingKeys.filter(key => key.startsWith(prefix))

export const finishDials = [
  'textureScale', 'relief', 'microDetail', 'surfaceFinish', 'surfaceColor', 'surfaceHue', 'surfaceContrast', 'rockScan',
] as const satisfies readonly Parameter[]

const cells = byPrefix('cel')
const workstation = byPrefix('vr')
const modeDials = {
  ...textureGroups,
  'Comic ink': ['ink', 'hatching', 'inkLevels', ...textureGroups['Comic ink']],
  PlayStation: ['rasterLines', 'vertexSnap', 'dither'],
  'Elden Ring': ['gilding', 'veil'],
  Voxel: ['blockSize'],
  '80s cartoon': cells.filter(key => key !== 'celEra'),
  Anime: cells,
  'DOS adventure': byPrefix('ega'),
  'Wet-on-wet oils': byPrefix('brush'),
  '80s CGI': workstation,
  'SGI VRML': workstation,
  Photorealistic: [],
  'Ultra photorealistic': [],
  Retro: [],
  Film: [],
} satisfies Record<Look, Parameter[]>

const modes = new Map<Parameter, Look[]>()
for (const look of looks) {
  for (const key of modeDials[look]) {
    const list = modes.get(key) ?? []
    list.push(look)
    modes.set(key, list)
  }
}
export const textureKeys = ['look', ...finishDials, ...modes.keys()] as const
export const textureTerms = Object.fromEntries(Array.from(modes, ([key, names]) => [key, names.join(' ')]))

export function hasFineDetail(s: Settings) {
  return s.look === 'Ultra photorealistic' || s.look === 'Elden Ring' ||
    s.look === 'Photorealistic' && s.bed === 'Glacial ice'
}

// The stage can be moving while a knob is held. Reveal its dependents from
// the authored controls and keep them mounted while an active route can
// raise the parent, even if the signal is crossing zero.
function prerequisite(key: Parameter, s: Settings): Parameter | undefined {
  switch (key) {
    case 'surfaceHue': return 'surfaceColor'
    case 'folioSpacing': return 'folioHatch'
    case 'folioHue':
    case 'folioPaper': return 'folioWash'
    case 'lineWeight':
    case 'lineThreshold':
    case 'lineDetail': return 'ink'
    case 'inkHue': return 'inkLift'
    case 'printAngle': return s.inkDots || s.routes.inkDots ? undefined : 'hatching'
    case 'hatchScale':
    case 'crossHatch': return 'hatching'
    case 'dotPitch': return 'inkDots'
    case 'celHue':
    case 'celDetail': return 'celLine'
    case 'egaDither': return 'egaMix'
    case 'vrWireHue': return s.look === '80s CGI' ? undefined : 'vrWire'
    case 'vrWireWidth': return 'vrWire'
    case 'vrExponent': return 'vrGloss'
    case 'vrSkyBands': return 'vrSky'
    case 'vrSkyHue': return s.vrFog || s.routes.vrFog ? undefined : 'vrSky'
    default: return key.startsWith('pulse') && key !== 'pulseAmount' ? 'pulseAmount' : undefined
  }
}

export function textureEntry(key: Parameter, s: Settings) {
  const required = modes.get(key)
  if (required && !required.includes(s.look)) {
    return { focus: 'look' as const, hint: `Choose ${required.join(' or ')} in Texture mode.` }
  }
  if (key === 'microDetail' && !hasFineDetail(s)) return {
    focus: 'look' as const,
    hint: 'Choose Ultra photorealistic or Elden Ring. Photorealistic also supports fine detail on glacial ice.',
  }
  const source = prerequisite(key, s)
  if (source && !s[source] && !s.routes[source])
    return { focus: source, hint: `Raise ${controls[source][0]} to edit ${controls[key][0]}.` }
  return { focus: key }
}

export function textureDials(s: Settings) {
  const active = (key: Parameter) => textureEntry(key, s).focus === key
  return { finish: finishDials.filter(active), mode: modeDials[s.look].filter(active) }
}

// These three modes have short banks. Each preset specifies every dial in
// its bank so switching between them produces the same result in any order.
type ShortBank =
  | { look: 'PlayStation' } & Pick<Settings, 'rasterLines' | 'vertexSnap' | 'dither'>
  | { look: 'Elden Ring' } & Pick<Settings, 'gilding' | 'veil'>
  | { look: 'Voxel' } & Pick<Settings, 'blockSize'>

function treatment(name: string, description: string, patch: ShortBank) {
  return { name, description, group: patch.look, patch }
}

// A mode change only writes look. A named preset also recalls its own
// settings. Keep edits to every other mode, lighting, camera and routing.
export const texturePrograms = [
  ...(Object.keys(prints) as StudioLook[]).flatMap(look =>
    Object.entries(prints[look]).map(([name, patch]) => ({
      name,
      group: look,
      patch: { look, ...printRecipe(look, patch) },
      description: `Choose ${look} and recall its ${name} settings.`,
    })),
  ),
  ...Object.entries(drawingRecipes).map(([name, patch]) => {
    const look = patch.look
    if (!look) throw new Error(`Missing texture mode for ${name}`)
    const base = Object.fromEntries(modeDials[look].map(key => [key, defaults[key]]))
    return {
      name,
      group: look,
      patch: { ...base, ...patch },
      description: `Choose ${look} and recall its ${name} settings.`,
    }
  }),
  treatment('Arcade dusk', 'Coarse pixels, strong vertex snap and a visible dither pattern.', {
    look: 'PlayStation', rasterLines: 180, vertexSnap: .92, dither: 1.64,
  }),
  treatment('High resolution', 'A fine raster with steady edges and faint dithering.', {
    look: 'PlayStation', rasterLines: 480, vertexSnap: .08, dither: .28,
  }),
  treatment('Gilt ruins', 'Bright gold on exposed edges above a thin ground mist.', {
    look: 'Elden Ring', gilding: 1.82, veil: .28,
  }),
  treatment('Ash valley', 'Deep low fog with only a trace of gold on the stone.', {
    look: 'Elden Ring', gilding: .14, veil: 1.72,
  }),
  treatment('Mosaic', 'Small blocks trace the ledges and the edge of the pool.', {
    look: 'Voxel', blockSize: .24,
  }),
  treatment('Megalith', 'Broad metre-wide blocks cut the banks into steps.', {
    look: 'Voxel', blockSize: 1,
  }),
]
