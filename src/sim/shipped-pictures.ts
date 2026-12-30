import { presets } from '@waterfallsim/studio/scene/settings'

/** Keeps what a still can show, for JSON.stringify. Sound settings go. chainLinks
 * stays, because it counts the arcs of lightning.
 * Browsers and Node disagree about the last digit of a computed colour. */
export const visible = (name: string, value: unknown) =>
  /^(audio|chain(?!Links)|constellation$|effectChains|vintageEQ|vintageFX|scriptureWords|stoppedVoices)/.test(name) ? undefined : typeof value === 'number' ? Number(value.toPrecision(9)) : value

/** Names a scene by everything its author set, except sound. An edit gives a new name. */
export function pictureKey(index: number) {
  const scene = presets[index]
  if (!scene) return ''
  // FNV-1a over two halves. This tells versions of a scene apart. It guards nothing.
  let a = 0x811c9dc5
  let b = 0x1000193
  for (const letter of scene.name + JSON.stringify(scene.options, visible)) {
    const code = letter.codePointAt(0)!
    a = Math.imul(a ^ code, 0x01000193)
    b = Math.imul(b ^ code, 0x5bd1e995)
    b ^= b >>> 15
  }
  return [a, b].map((half) => (half >>> 0).toString(36).padStart(7, '0')).join('')
}

// Its own file. Start doesn't wait for it. If the download fails, the page draws the scenes itself.
let shipped: Promise<Record<string, string>> | undefined
const load = () =>
  (shipped ??= import('./shipped-pictures.json').then(
    ({ default: pictures }): Record<string, string> => pictures,
    (): Record<string, string> => {
      shipped = undefined
      return {}
    },
  ))

/** The picture that `npm run pictures` drew of this scene. A scene edited
 * since then has none, so the page draws it, as it draws every scene when
 * the app runs from a file. */
export async function shippedPicture(index: number) {
  // Each entry holds the file, then the look it was drawn from.
  const file = (await load())[pictureKey(index)]?.split(' ')[0]
  return file && `gallery/${file}.webp`
}
