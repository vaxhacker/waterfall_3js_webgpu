import type { Metafile, Plugin } from 'esbuild'
import type { SimulationProduct } from './manifest.mjs'

interface EditionSettings {
  alias?: Record<string, string>
  plugins?: Plugin[]
}

interface PlayerSettings extends EditionSettings {
  /** Zero-based scene in Studio's scene catalog. */
  scene?: number
  settings?: Readonly<Record<string, number>>
  title?: string
}

export interface SimulationEditionOptions extends EditionSettings {
  /** Also build a lightweight player page and its landscape. */
  withPlayer?: boolean
  outdir: string
  version?: string
  /** Other hosted content to include in the release fingerprint. */
  extraContent?: string
  /** Validate the fingerprint before replacing version.json or the entry pages. */
  beforeWrite?: (release: string) => void | Promise<void>
  pages?: (html: string) => { hostedHTML: string, standaloneHTML: string }
}

export declare function openingLand(settings?: EditionSettings & {
  scene?: number
  settings?: Readonly<Record<string, number>>
  includeSound?: boolean
}): Promise<Record<string, unknown>>
export declare function quickPasses(settings?: EditionSettings): Promise<{ name: string, text: string }>
export declare function openingAssets(outdir: string, includePlayer?: boolean, settings?: PlayerSettings): Promise<{
  file: string
  script: string
  files: string[]
  fingerprint?: string
}>
export declare function buildPlayer(outdir: string, standalone?: boolean, settings?: PlayerSettings): Promise<{
  files: string[]
  fingerprint: string
}>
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
