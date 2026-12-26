// Every shader used by the clock audits. A filename can occur in two features.
import { packed } from './shader-clocks.mjs'
import { readdir, readFile } from 'node:fs/promises'
import { basename, join } from 'node:path'

const root = 'src/renderer'
const files = (await readdir(root, { recursive: true })).filter((file) => file.endsWith('.wgsl'))
const names = files.map((file) => basename(file))

export const shaders = Object.fromEntries(
  await Promise.all(
    files.map(async (file, i) => {
      const name = names[i]
      const key = names.indexOf(name) === names.lastIndexOf(name) ? name : file
      const text = await readFile(join(root, file), 'utf8')
      return [key, packed(text)]
    }),
  ),
)
