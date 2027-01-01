import type { BuildOptions, Plugin } from 'esbuild'
import type { MusicProduct, SimulationProduct } from './manifest.mjs'

export declare function productPlugin(): Plugin
export declare function musicOptions(alias?: Record<string, string>): Pick<BuildOptions, 'alias' | 'loader'>
export declare function musicPage(value: MusicProduct, options?: {
  poster?: string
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
