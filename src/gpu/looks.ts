/** Looks whose passes take a second or more to compile. */
export type Look =
  | 'wet rock'
  | 'lava fire'
  | 'struck rock'
  | 'plain falls'
  | 'real falls'
  | 'surging falls'
  | 'kinds of surges'
  | 'clean water'
  | 'stained water'
  | 'mist'
  | 'leaf edges'
  | 'bamboo edges'
  | 'poppies'
  | 'poppy window'
  | 'palms'
  | 'palm window'
  | 'moss'
  | 'lichen'
  | 'moss strands'
  | 'stone window'
  | 'moss window'
  | 'rock slide'
  | 'dry slide'
  | 'ice column'
  | 'ice front'
  | 'deer'
  | 'deer window'
  | 'glints'
  | 'mushroom window'
  | 'tank window'
  | 'redwoods'
  | 'sequoias'
  | 'redwood shadows'
  | 'redwood window'
  | 'sequoia window'
  | 'christmas trees'
  | 'christmas window'
  | 'boiling falls'
  | 'whole falls'
  | 'vines'
  | 'placed rock'

/** These also wait when another scene opens. */
const patient: ReadonlySet<Look> = new Set<Look>([
  'wet rock',
  'lava fire',
  'poppy window',
  'palm window',
  'mushroom window',
  'tank window',
  'stone window',
  'moss window',
  'deer window',
  'christmas window',
  'redwoods',
  'sequoias',
  'redwood shadows',
  'redwood window',
  'sequoia window',
])

/** A live scene keeps the look it has until the passes of a new one are
 * compiled. A first frame or a photo draws the right look at once. */
export class Looks {
  /** Set by a frame without the look. A window can always wait, and redwoods come up when they are ready. */
  private readonly without = new Set<Look>([
    'poppy window',
    'palm window',
    'mushroom window',
    'tank window',
    'stone window',
    'moss window',
    'deer window',
    'christmas window',
    'redwoods',
    'sequoias',
    'redwood shadows',
    'redwood window',
    'sequoia window',
  ])
  private readonly compiling = new Map<Look, Promise<unknown>>()
  /** `ready` belongs to the device, like the passes. */
  constructor(private readonly ready: Set<string>) {}
  /** Settles when the looks that were asked for can be drawn. */
  get pending() {
    return this.compiling.size ? Promise.all(this.compiling.values()) : undefined
  }
  /** A visible addition to the scene, independent of window previews. */
  get building() {
    for (const look of this.compiling.keys()) if (!look.endsWith(' window')) return true
    return false
  }
  /** Another scene opens. Its first frame owes nothing to the one before. */
  open() {
    for (const look of this.without) if (!patient.has(look)) this.without.delete(look)
  }
  /** Its passes are being compiled ahead, so the first frame with the look will have it. */
  prepare(look: Look, kind: string, done: Promise<unknown>) {
    void done.then(() => this.ready.add(`${look} ${kind}`))
  }
  /** Whether this frame draws the look. Another kind of it has other passes. */
  shows(look: Look, on: boolean, kind: string, photo: boolean, compile: () => Promise<unknown>) {
    if (!on) this.without.add(look)
    if (!on || photo || !this.without.has(look)) return on
    const key = `${look} ${kind}`,
      ready = this.ready.has(key)
    if (ready) this.without.delete(look)
    else if (!this.compiling.has(look))
      this.compiling.set(
        look,
        compile().finally(() => {
          this.ready.add(key)
          this.compiling.delete(look)
        }),
      )
    return ready
  }
}
