import type { Parameter, Settings } from './settings'

// Span is a fraction of the dial's travel on either side of the authored
// setting. A negative span moves the control in the other direction.
export type Link = readonly [Parameter, number, number?]
export type MacroRecipe = readonly [string, ...Link[]]

function surface(s: Settings): MacroRecipe {
  if (s.freeze > 25 || s.iceHours)
    return ['Blue ice', ['iceGlaze', 0.38], ['iceVeins', 0.25], ['iceScatter', -0.32], ['iceRidge', 0.22]]
  if (s.liquidMix > 0) return ['Marbling', ['liquidMix', 0.35], ['mixSwirl', 0.26], ['mixStretch', -0.18]]
  switch (s.liquid) {
    case 'Honey':
    case 'Maple syrup':
    case 'Molasses':
      return [
        'Sugar glass',
        ['syrupGloss', 0.31],
        ['syrupLight', 0.27],
        ['syrupPull', 0.32],
        ['syrupFold', 0.28],
      ]
    case 'Oil':
      return ['Petrol blue', ['filmNm', 0.26], ['oilShine', 0.42], ['slickBands', 0.34], ['slickCurl', 0.21]]
    case 'Elmer’s Glue':
      return ['Draw a thread', ['necking', 0.39], ['resinBubbles', -0.28], ['viscosity', 0.11]]
    case 'Magma':
      return ['Furnace', ['magmaHeat', 0.32], ['crust', -0.43], ['viscosity', -0.13]]
    case 'Mud':
      return ['Hot springs', ['boilRate', 0.34], ['vapor', 0.26], ['bubble', 0.29], ['clay', 0.27]]
    case 'Sand':
      return ['Silt', ['sandWet', 0.43], ['sandRidges', 0.3], ['sandGlint', -0.34]]
    case 'Sewage':
    case 'Toxic waste':
      return ['Runoff', ['scum', 0.29], ['wasteGlow', 0.36], ['flocSize', 0.23]]
    default:
      return [
        'Clear crest',
        ['crestClarity', 0.32],
        ['crestRefract', 0.31],
        ['crestGlint', 0.25],
        ['airPath', -0.23],
      ]
  }
}

function air(s: Settings): MacroRecipe {
  if (s.fire)
    return ['Stoke', ['flame', 0.31], ['firePower', 0.33, 1.5], ['flameGlow', 0.22], ['sparkSpeed', 0.24]]
  if (s.weather !== 'Clear')
    return ['Squall', ['rain', 0.42], ['slant', 0.21], ['fallSpeed', 0.25], ['mistDrift', 0.18]]
  if (s.birds)
    return ['Flypast', ['birds', 0.22], ['flockWidth', 0.29], ['wingbeat', 0.16], ['birdGlow', 0.18]]
  if (s.moon > 0 || s.planet > 0) {
    return s.planet > 0
      ? ['Periapsis', ['planet', 0.21], ['planetPhase', 0.18], ['planetLight', 0.12]]
      : ['Moonrise', ['moon', 0.2], ['moonY', 0.17], ['moonLight', 0.1]]
  }
  if (s.riverEnabled)
    return ['Rapids', ['rapids', 0.45], ['riverRiffles', 0.43], ['riverSpeed', 0.26], ['riverShear', 0.25]]
  if (s.foliage)
    return ['Crosswind', ['sway', 0.27], ['breeze', 0.36], ['gust', 0.36], ['leafFall', 0.19, 1.7]]
  return ['Mist bank', ['mistDrift', 0.4], ['haze', 0.24], ['mistRise', 0.28]]
}

function accent(s: Settings): MacroRecipe {
  if (s.julia > 0)
    return ['Julia drift', ['juliaZoom', 0.26], ['juliaX', 0.045], ['juliaY', -0.06], ['julia', 0.21]]
  if (s.demo !== 'Off') return ['Phase shift', ['demoMix', 0.4], ['demoRate', 0.21], ['demoScale', -0.26]]
  if (s.pattern !== 'None') return ['Harmonics', ['frequency', 0.19], ['amplitude', 0.26], ['chaos', 0.14]]
  if (s.space !== 'Gorge') return ['Fold space', ['warp', 0.42], ['pi', 0.07], ['folds', 0.22]]
  if (s.autoSkip)
    return ['Ricochet', ['skipGlow', 0.2], ['skipInterval', -0.09], ['skipMist', 0.22], ['skipSpeed', 0.24]]
  if (s.pourLocked) return ['Pour', ['discharge', 0.21], ['pourWidth', 0.19], ['pourSpeed', 0.26]]
  if (s.shardCount > 0) return ['Starlight', ['shardPower', 0.28], ['shardGlow', 0.26], ['shardSpeed', 0.17]]
  if (s.look === 'Comic ink') return ['Inkwell', ['ink', 0.32], ['inkLevels', -0.31], ['inkDots', 0.33]]
  if (s.look === 'Film') return ['Silver', ['grain', 0.25], ['contrast', 0.14], ['vibrance', -0.21]]
  if (s.sky === 'Moonlight')
    return ['Blue hour', ['skyPower', 0.17], ['skySaturation', 0.25], ['vibrance', 0.16]]
  return ['Sun break', ['sun', 0.13], ['sunlight', 0.23], ['vibrance', 0.16], ['skyContrast', 0.14]]
}

export function macroRecipes(s: Settings): readonly MacroRecipe[] {
  if (s.orbCount > 0)
    return [
      ['Size and spread', ['orbRadius', 0.18], ['orbWidth', 0.17], ['orbHeight', 0.14]],
      ['Join the drops', ['orbMerge', 0.6], ['orbGap', -0.24], ['orbBead', 0.19], ['orbTension', -0.07]],
      ['Take flight', ['orbY', 0.17], ['orbDrift', 0.24], ['orbRate', 0.082], ['orbOrbit', 0.06]],
      ['Ring into cloud', ['orbRing', -0.68], ['orbDepth', 0.28], ['orbLead', 0.42]],
      ['Silver', ['orbMirror', 0.68], ['orbFilm', 0.32], ['orbLight', 0.15], ['orbRough', -0.12]],
      ['Prism', ['orbDispersion', 0.34], ['orbHue', 0.21], ['orbTint', 0.31], ['orbShift', 0.29]],
      ['Pressure', ['orbElastic', 0.39], ['orbPulse', 0.25], ['flow', 0.26], ['lip', 0.14]],
      ['Soft light', ['orbGlow', 0.16], ['orbCaustic', 0.31], ['bloom', 0.13], ['mist', 0.11]],
    ]
  if (s.macroRatio > 0)
    return [
      ['Fine focus', ['macroFocus', 0.12], ['macroStack', 0.28]],
      ['Magnify', ['macroRatio', 0.019], ['macroRail', -0.068]],
      ['Focus travel', ['macroSweep', 0.37], ['pullRate', 0.1]],
      ['Glass', ['fStop', -0.16], ['macroVignette', 0.3], ['aperture', 0.27]],
      surface(s),
      s.liquid === 'Liquid metal'
        ? ['Silver', ['metalReflect', 0.22], ['metalRough', -0.15], ['metalNeck', 0.22]]
        : s.liquid === 'Water'
          ? ['Strands', ['veilThreads', 0.32], ['thinRim', 0.27], ['cellScale', -0.11]]
          : [
              'Air pockets',
              ['syrupBubble', 0.15],
              ['syrupPearls', 0.35],
              ['syrupAir', 0.24],
              ['syrupLens', 0.27],
            ],
      ['Pour speed', ['timeScale', 0.2], ['flow', 0.12], ['lip', 0.11]],
      ['Backlight', ['keyPower', 0.09], ['keyRadius', 0.07], ['exposure', 0.07], ['bloom', 0.14]],
    ]
  return [
    ['Discharge', ['flow', 0.38, 1.17], ['lip', 0.19], ['reach', 0.12], ['fallThickness', 0.18]],
    ['Shred', ['breakup', 0.34], ['fallChunks', 0.32], ['fallFlutter', 0.28], ['fallLace', 0.36]],
    surface(s),
    ['Whitewater', ['spray', 0.36], ['foam', 0.39], ['mist', 0.28, 1.4], ['plumeHeight', 0.21]],
    Math.abs(s.whirlSpeed) > 0.01
      ? ['Undertow', ['whirlSpeed', Math.sign(s.whirlSpeed) * 0.24], ['whirlDraw', 0.25], ['whirlFoam', 0.24]]
      : ['Still pool', ['swell', -0.26], ['ripple', -0.32], ['normal', -0.25], ['reflection', 0.23]],
    air(s),
    accent(s),
    ['Afterglow', ['bloom', 0.22, 1.4], ['exposure', 0.073], ['bokeh', 0.17], ['aperture', 0.13]],
  ]
}
