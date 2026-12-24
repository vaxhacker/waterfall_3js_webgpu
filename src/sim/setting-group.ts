/**
 * One description for a few settings that belong together: their sliders,
 * menus, texts, help and rules. The groups themselves are listed in
 * setting-groups.ts.
 */

/** The parts of a scene that can be held while the rest is shuffled. */
export type Lock =
  | 'Landscape'
  | 'Falls & river'
  | 'Liquid'
  | 'Pool'
  | 'Sky & weather'
  | 'Light & fire'
  | 'Wildlife'
  | 'Plants'
  | 'Camera'
  | 'Textures'
  | 'Color'
  | 'Effects'
  | 'Modulation'
  | 'Tools'
  | 'Interface'

type Range = readonly [label: string, min: number, max: number, step: number, unit: string]
interface Dials {
  controls: Record<string, Range>
  defaults: Record<string, number>
  advice: Record<string, string>
}
type Choice = readonly [start: string, label: string, options: readonly string[], help: string]
/** `read` throws when a file or a link holds something else. */
type Text = readonly [start: string, help: string, read: (value: unknown) => unknown]
type None = Record<never, never>

interface Rules {
  lock: Lock
  /** Search words that the labels don't say. */
  words?: string
  /** Settings that move the ground. Automation leaves them alone, since the
   * landscape would be built again for every picture. */
  ground?: readonly string[]
  /** Shuffling changes these too. Leave it out unless the group is meant to
   * give old seeds another scene. */
  rolls?: true
}

/** Everything the app has to know about a few settings that belong together.
 * Add the group to setting-groups.ts, and files, links, menus, help, search,
 * shuffling and automation all follow from it. */
export function settingGroup<
  D extends Dials = { controls: None; defaults: None; advice: None },
  const C extends Record<string, Choice> = None,
  const T extends Record<string, Text> = None,
>({ dials, choices, texts, ...rules }: Rules & { dials?: D; choices?: C; texts?: T }) {
  const chosen = Object.entries<Choice>(choices ?? {}),
    written = Object.entries<Text>(texts ?? {})
  const starts = Object.fromEntries(chosen.map(([key, [start]]) => [key, start])) as {
    -readonly [K in keyof C]: C[K][2][number]
  }
  return {
    ...(rules as Rules),
    controls: (dials?.controls ?? {}) as D['controls'],
    /** What the choices start as. */
    starts,
    defaults: {
      ...Object.fromEntries(written.map(([key, [start]]) => [key, start])),
      ...dials?.defaults,
      ...starts,
    } as D['defaults'] & typeof starts & { -readonly [K in keyof T]: string },
    readers: Object.fromEntries(written.map(([key, [, , read]]) => [key, read])) as Record<
      string,
      Text[2]
    >,
    advice: {
      ...dials?.advice,
      ...Object.fromEntries([
        ...chosen.map(([key, [, , , help]]) => [key, help]),
        ...written.map(([key, [, help]]) => [key, help]),
      ]),
    } as Record<keyof D['controls'] | keyof C | keyof T, string>,
    choices: Object.fromEntries(
      chosen.map(([key, [, label, options]]) => [key, [label, options] as const]),
    ) as unknown as { [K in keyof C]: readonly [label: string, options: C[K][2]] },
  }
}
