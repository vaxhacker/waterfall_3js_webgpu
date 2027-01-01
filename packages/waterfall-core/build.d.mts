import type { BuildOptions, Plugin } from 'esbuild'
import type { MusicApp, SimulationApp } from './manifest.mjs'

export declare function appPlugin(): Plugin
export declare function musicOptions(alias?: Record<string, string>): Pick<BuildOptions, 'alias' | 'loader'>
export declare function musicPage(value: MusicApp, options?: {
  poster?: string
  publicDir?: string
  alias?: Record<string, string>
}): Promise<string>
export declare function simulationPage(value: SimulationApp, options: {
  brand: Readonly<Record<string, string>>
  version: string
  styles: string
  waterfall: string
  develop?: boolean
}): Promise<string>
