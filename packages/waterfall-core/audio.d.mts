/** Paths relative to the public asset directory, in offline archive order. */
export declare function audioAssets(): Promise<string[]>

export interface AudioArchive {
  /** Data URLs indexed by the same WAV paths used by the hosted runtime. */
  readonly audio: Readonly<Record<string, string>>
  readonly audioJSON: string
  /** The cascade-audio script containing audioJSON. */
  readonly tag: string
  readonly archive: readonly { readonly path: string; readonly tag: string }[]
  /** Individual recording scripts concatenated in catalog order. */
  readonly recordings: string
}

/** Build the offline audio payload from a public asset directory. Defaults to public/. */
export declare function studioAudio(root?: string): Promise<AudioArchive>
