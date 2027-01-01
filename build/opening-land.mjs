import { openingLand as seed } from '@waterfallsuite/core/editions'
import { publicImports } from './host.mjs'
import { simulation } from './suite.mjs'
import { workspace } from './workspace.mjs'

export function openingLand(options = {}) {
  const { scene, settings } = simulation.options
  return seed({ alias: workspace, plugins: [publicImports], scene, settings, ...options })
}
