interface AppMetadata {
  readonly $schema?: '../../packages/waterfall-core/app.schema.json'
  readonly version: 1
  readonly slug: string
  readonly title: string
  readonly description: string
}

export interface SimulationOptions {
  readonly target: 'cascade-lab'
  readonly scene: number
  readonly paused: boolean
}

export interface MusicOptions {
  readonly target: string
  readonly pictures: string
  readonly restore: boolean
  readonly initialApp: string | false
  readonly wallpapers: Readonly<Record<string, string>>
}

export interface SimulationApp extends AppMetadata {
  readonly engine: 'simulation'
  readonly options: SimulationOptions
}

export interface MusicApp extends AppMetadata {
  readonly engine: 'music'
  readonly options: MusicOptions
}

export type AppManifest = SimulationApp | MusicApp

/** Validate a decoded JSON document. Throws TypeError with the failing field path. */
export declare function parseApp(value: unknown): AppManifest
