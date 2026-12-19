import { codeRecipes, night, nightRecipes, terminal } from '../sim/night-effects'
import { saverDefaults } from '../sim/saver'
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
  title: 'animated desktop',
  base: { ...saverDefaults, ...night.defaults },
  recipes: nightRecipes,
  fields: ['saverHue', 'saverRainbow', 'saverSpin', 'saverOrigin'],
  groups: [
    { title: 'Pipes', fields: ['pipes', 'pipeCells', 'pipeGauge', 'pipeChrome'] },
    { title: 'Vector tunnel', fields: ['lattice', 'tunnelDepth', 'tunnelSides', 'tunnelTwist'] },
    { title: 'Echoes', fields: ['ribbons', 'ribbonBands', 'ribbonSpread', 'ribbonWidth'] },
    { title: 'Aquarium', fields: ['aquarium', 'tankSize', 'tankShoals', 'tankBubbles'] },
  ],
}
