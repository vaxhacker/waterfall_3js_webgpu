import { designerWorker as compile } from '@waterfallsuite/core/editions'
import { publicImports } from './host.mjs'
import { workspace } from './workspace.mjs'

export function designerWorker() {
  return compile({ alias: workspace, plugins: [publicImports] })
}
