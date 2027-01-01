import type { BuildOptions, BuildContext, Plugin } from 'esbuild'
import type { MusicProduct, ProductManifest, SimulationProduct } from './manifest.mjs'

export declare function productPlugin(file?: string, snapshot?: ProductManifest): Plugin
export declare const litStyles: Plugin
export declare function stylesForEditions(): Plugin
export declare function musicOptions(alias?: Record<string, string>): Pick<BuildOptions, 'alias' | 'loader'>
export declare const musicIcons: Readonly<Record<"small" | "vector" | "touch", string>>
export declare function musicPage(value: MusicProduct, options?: {
  poster?: string
  version?: string
  publicDir?: string
  alias?: Record<string, string>
}): Promise<string>
export declare function simulationPage(value: SimulationProduct, options: {
  brand: Readonly<Record<string, string>>
  version: string
  styles: string
  waterfall: string
  develop?: boolean
}): Promise<string>

interface BuildSettings {
  /** Optional resolver overrides for SDK development. */
  alias?: Record<string, string>
  plugins?: Plugin[]
}

export interface ProductBuildOptions extends BuildSettings {
  outdir: string
  version?: string
  minify?: boolean
  withPlayer?: boolean
  /** The suite host supplies shared assets at the site root. */
  shared?: boolean
  /** Place the workstation at products/<slug>/ on a shared site. */
  nested?: boolean
}

export declare function readProduct(file: string): Promise<ProductManifest>
export declare function simulationCover(product: SimulationProduct, version: string, develop?: boolean): Promise<{ html: string, cover: string }>
export declare function buildProduct(file: string, options: ProductBuildOptions): Promise<{ product: ProductManifest, index: string }>
export declare function watchProduct(file: string, options: ProductBuildOptions): Promise<BuildContext>
export declare function musicDocument(file: string, options?: BuildSettings & { base?: string, offline?: boolean, version?: string }): Promise<string>
export declare function inlineMusic(product: MusicProduct, script: string, options?: { base?: string, offline?: boolean, version?: string, alias?: Record<string, string> }): Promise<string>
