// A directory guide belongs on GitHub, never in a texture hash or a site package.
import { basename } from 'node:path'
import { readdir } from 'node:fs/promises'

export const isAsset = path => basename(path) !== 'README.md'
export async function assetsIn(folder) {
  return (await readdir(folder)).filter(isAsset).sort()
}
