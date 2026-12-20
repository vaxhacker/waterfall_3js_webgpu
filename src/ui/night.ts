import { codeRecipes, night, nightRecipes, terminal } from '../sim/night-effects'
import { saverDefaults, saverRecipes } from '../sim/saver'
import type { ParameterBankSpec } from './parameter-bank'

export const skyTerminalBank: ParameterBankSpec = {
  title: 'sky terminal',
  help: 'Choose Matrix rain or ASCII sky under Skybox. Glyphs travel with the sky and reflect in the pool.',
  base: terminal.defaults,
  recipes: codeRecipes,
  fields: ['backdrop', 'codeHue', 'codeRows', 'codeDensity', 'codeSpeed', 'codeTrail', 'codeGlow'],
  groups: [
    {
      title: 'Motion & depth',
      fields: ['codeRefresh', 'codeLayers', 'codeSkew', 'codeArc', 'codePulse', 'codeDream'],
    },
  ],
}
export const nightBank: ParameterBankSpec = {
  title: 'desktop effects',
  help: 'The pipes follow the spillway width. To see the shoals, tilt the camera toward the pool and raise Clarity. Pool position and Dive depth move the fish.',
  base: { ...saverDefaults, ...night.defaults },
  recipes: { ...saverRecipes, ...nightRecipes },
  fields: ['saverDim', 'saverRate', 'saverHue', 'saverRainbow', 'saverSpin', 'saverOrigin', 'saverSpan'],
  groups: [
    {
      title: 'Flying toasters',
      fields: [
        'toasters',
        'toastSlices',
        'toastScale',
        'toastSpeed',
        'toastFlap',
        'toastSpan',
        'toastGlide',
        'toastSpread',
        'toastOrbit',
        'toastPop',
        'toastHeat',
        'toastHue',
        'toastChrome',
        'toastSeed',
      ],
    },
    { title: 'Desktop layers', fields: ['saverStars', 'saverCity', 'saverRose', 'saverPetals', 'saverSpot'] },
    { title: 'Pipes', fields: ['pipes', 'pipeCells', 'pipeGauge', 'pipeChrome'] },
    { title: 'Vector tunnel', fields: ['lattice', 'tunnelDepth', 'tunnelSides', 'tunnelTwist'] },
    { title: 'Echoes', fields: ['ribbons', 'ribbonBands', 'ribbonSpread', 'ribbonWidth'] },
    { title: 'Aquarium', fields: ['aquarium', 'tankSize', 'tankShoals', 'tankBubbles'] },
  ],
}
