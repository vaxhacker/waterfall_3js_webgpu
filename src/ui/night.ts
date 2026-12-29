import { codeRecipes, terminal } from '@waterfallsim/studio/scene/night-effects'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'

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
