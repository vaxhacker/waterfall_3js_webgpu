interface ProductMetadata {
  readonly $schema?: string
  readonly version: 1
  readonly slug: string
  readonly title: string
  readonly description: string
}

export interface SimulationOptions {
  readonly target: 'cascade-lab'
  readonly initialApp?: string | false
  readonly wordmark?: string
  readonly scene: number
  readonly paused: boolean
}

export interface MusicOptions {
  readonly target: string
  readonly pictures: string
  readonly restore: boolean
  readonly initialApp: string | false
  readonly shortcuts?: readonly string[]
  readonly wallpapers: Readonly<Record<string, string>>
}

export interface SimulationProduct extends ProductMetadata {
  readonly engine: 'simulation'
  readonly options: SimulationOptions
}

export interface MusicProduct extends ProductMetadata {
  readonly engine: 'music'
  readonly options: MusicOptions
}

export type ProductManifest = SimulationProduct | MusicProduct

/** Validate a decoded JSON document. Throws TypeError with the failing field path. */
export declare function parseProduct(value: unknown): ProductManifest

/** Project the validated document into options for its engine's launch function. */
export declare function launchOptions(product: MusicProduct): MusicOptions & { title: string, slug: string }
export declare function launchOptions(product: SimulationProduct): SimulationOptions & { title: string }
export declare function launchOptions(product: ProductManifest):
  (MusicOptions & { title: string, slug: string }) | (SimulationOptions & { title: string })
