import type {Settings} from './settings'

export const illuminationDefaults={
  lampMist:0,lampReach:12,lampScatter:.47,lampTexture:.22,
  lampFlare:0,flareWidth:1,flareLength:1,flareVeil:.12,
  flareCoating:.28,flareHue:202,flareIris:.3,flareRing:.12,
}
export const illuminationControls={
  lampMist:['Light in mist',0,4,.01,'×'],
  lampReach:['Beam reach',1,32,.1,'m'],
  lampScatter:['Forward scatter',0,.9,.01,''],
  lampTexture:['Moving haze',0,1,.01,''],
  lampFlare:['Lamp flare',0,3,.01,'×'],
  flareWidth:['Streak width',.15,6,.01,'×'],
  flareLength:['Streak length',.15,5,.01,'×'],
  flareVeil:['Veiling glare',0,2,.01,'×'],
  flareCoating:['Coating tint',0,1,.01,''],
  flareHue:['Coating hue',0,360,1,'°'],
  flareIris:['Iris facets',0,1,.01,''],
  flareRing:['Prism ring',0,2,.01,'×'],
} as const
export const illuminationAdvice:Record<keyof typeof illuminationDefaults,string>={
  lampMist:'Trace the view through mist lit by the key, fill and rim lamps. Higher values make their cones visible in air.',
  lampReach:'Fade the light scattered by air at this distance from each lamp.',
  lampScatter:'Concentrate the glow when a beam faces the camera. Lower values light the mist from the side too.',
  lampTexture:'Carry wisps of uneven mist through the local beams. Zero gives a clear, even haze.',
  lampFlare:'Let unoccluded studio lamps make their own lens flares. This works even with the sun turned off.',
  flareWidth:'Broaden the streak across the light source.',
  flareLength:'Stretch the streak further from the light source without widening its core.',
  flareVeil:'Scatter light over a wider area of glass, softening contrast near the source.',
  flareCoating:'Tint the internal reflections and horizontal streak with the lens coating.',
  flareHue:'Select the coating colour along the spectrum.',
  flareIris:'Shape the internal reflections with the aperture blades. Zero keeps the ghosts round.',
  flareRing:'Raise the dispersed band around the light. Color fringe controls its separation.',
}

export const lensRecipes={
  Sunstar:{flare:1.57,flareSpikes:14,flareSize:1.44,flareCount:3,flareStreak:.28,flareRing:.39,flareVeil:.18,flareCoating:.22},
  Anamorphic:{flare:1.38,lampFlare:.79,flareStreak:1.94,flareLength:2.72,flareWidth:1.61,flareHue:206,flareCoating:.92,flareIris:.84,flareSpikes:6,flareSize:1.33,flareCount:6},
  'Prism glass':{flare:1.73,flareSpread:1.45,flareSize:1.3,flareCount:8,flareFringe:1.35,flareRing:1.12,flareAngle:17,flareHue:312,flareCoating:.61,flareVeil:.31},
  'Wet glass':{flare:.87,lampFlare:1.44,flareStreak:.46,flareSize:2.18,flareVeil:.86,flareCount:4,flareAngle:-24,flareWidth:2.2,flareRing:.32},
  Off:{flare:0,lampFlare:0},
} satisfies Record<string,Partial<Settings>>

// The beam recipes include actual light placement so they have a visible
// result inside a cave or in the middle of the night.
export const beamRecipes={
  'Window light':{keyPower:82,keyX:-3.2,keyY:8.5,keyZ:-2.7,keyHue:42,keyColor:.58,keyAzimuth:132,keyTilt:-51,keyCone:18,keySoftness:.92,keyRadius:.72,lampMist:1.33,lampScatter:.42},
  'Blue hour':{keyPower:36,keyX:3,keyY:5.8,keyZ:0,keyHue:202,keyColor:.9,keyAzimuth:-91,keyTilt:-37,keyCone:23,keySoftness:.85,fillPower:18,fillHue:29,fillColor:.93,lampMist:1.6,lampScatter:.31},
  'Night swim':{keyPower:31,keyX:-2.8,keyY:1.1,keyZ:-.92,keyHue:317,keyColor:1,keyAzimuth:122,keyTilt:17,keyCone:25,keySoftness:.68,rimPower:42,rimX:3.2,rimY:4.1,rimZ:-1.4,rimHue:188,rimColor:1,rimAzimuth:-124,rimTilt:-38,rimCone:21,rimSoftness:.76,lampMist:1.82,lampScatter:.57},
  'Clear mist':{lampMist:0}
} satisfies Record<string,Partial<Settings>>

export function illuminationUniforms(s:Settings){
  return [s.lampMist,s.lampReach,s.lampScatter,s.lampTexture,
    s.lampFlare,s.flareWidth,s.flareLength,s.flareVeil,
    s.flareCoating,s.flareHue*Math.PI/180,s.flareIris,s.flareRing]
}
