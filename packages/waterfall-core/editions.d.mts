import type { Metafile, Plugin } from 'esbuild'
import type { SimulationProduct } from './manifest.mjs'

interface EditionSettings {
  alias?: Record<string, string>
  plugins?: Plugin[]
}

export interface SimulationEditionOptions extends EditionSettings {
  outdir: string
  version?: string
  /** Other hosted content to include in the release fingerprint. */
  extraContent?: string
  /** Validate the fingerprint before replacing version.json or the entry pages. */
  beforeWrite?: (release: string) => void | Promise<void>
  pages?: (html: string) => { hostedHTML: string, standaloneHTML: string }
}

export declare function copyPublicAssets(outdir: string): Promise<void>
export declare function designerWorker(settings?: EditionSettings): Promise<{ DESIGNER_WORKER_SOURCE: string }>
export declare function buildSimulationEditions(file: string, options: SimulationEditionOptions): Promise<{
  product: SimulationProduct
  release: string
  files: string[]
  workerName: string
  audioFiles: string[]
  metafile: Metafile
  cover: string
}>
