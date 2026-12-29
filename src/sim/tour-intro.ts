import { plainText } from '@waterfallsim/studio/scene/plain-text'

/** Saved in tours and in the order they are offered, so never rename one. */
export const styleIds = ['kingdom', 'film', 'rotation', 'bulletin', 'motel', 'tape', 'stage', 'trail'] as const
export type StyleId = (typeof styleIds)[number]
export const places = ['Top left', 'Top', 'Center', 'Bottom left', 'Bottom', 'Bottom right'] as const
export type Place = (typeof places)[number]
export const sizes = { Small: 0.76, Medium: 1, Large: 1.32 } as const
export type TitleSize = keyof typeof sizes
export const sizeNames = Object.keys(sizes) as TitleSize[]
/** Seconds that a title rests once it is all there. */
export const holds = [4, 8, 15] as const
export type Hold = (typeof holds)[number]

/** The title that a tour shows once, when it starts. */
export interface Intro {
  readonly text: string
  readonly style: StyleId
  /** Without one it stands where its style belongs. */
  readonly place?: Place | undefined
  readonly size: TitleSize
  readonly hold: Hold
}
export const plainLook: Omit<Intro, 'text'> = { style: 'kingdom', size: 'Medium', hold: 8 }
export const maxIntro = 80

/** The editor uses the name as the title. Keep the existing file format for older players. */
export function tourTitle(name: string, look = plainLook): Intro {
  return { ...look, text: plainText(name, maxIntro) }
}

const known = <T>(list: readonly T[], value: unknown) => list.find(item => item === value)

/** Any stored or received title. Another version or a stranger may have
 * written it, so take what makes sense. Without words there is none. */
export function readIntro(value: unknown): Intro | undefined {
  const { text, style, place, size, hold } = Object(value) as Partial<Record<keyof Intro, unknown>>
  const words = plainText(text, maxIntro), where = known(places, place)
  return words ? {
    text: words, style: known(styleIds, style) ?? plainLook.style, ...(where && { place: where }),
    size: known(sizeNames, size) ?? plainLook.size, hold: known(holds, hold) ?? plainLook.hold,
  } : undefined
}
