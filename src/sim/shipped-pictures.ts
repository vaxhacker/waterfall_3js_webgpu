import { once } from './once'
import { presets } from './settings'

/** Names a scene by everything its author set. Any edit gives a new name. */
export function pictureKey(index: number) {
  const scene = presets[index]
  if (!scene) return ''
  // FNV-1a over two halves. This tells versions of a scene apart. It guards nothing.
  let a = 0x811c9dc5
  let b = 0x1000193
  for (const letter of scene.name + JSON.stringify(scene.options)) {
    const code = letter.codePointAt(0)!
    a = Math.imul(a ^ code, 0x01000193)
    b = Math.imul(b ^ code, 0x5bd1e995)
    b ^= b >>> 15
  }
  return [a, b].map((half) => (half >>> 0).toString(36).padStart(7, '0')).join('')
}

// Its own file. Start doesn't wait for it.
const shipped = once(() => import('./shipped-pictures.json').then(({ default: { pictures } }) => pictures as Record<string, string>, () => ({}) as Record<string, string>))

/** The picture that `npm run pictures` drew of this scene. A scene edited
 * since then has none, so the page draws it, as it draws every scene when
 * the app runs from a file. */
export async function shippedPicture(index: number) {
  const file = (await shipped())[pictureKey(index)]
  return file && `gallery/${file}.webp`
}
