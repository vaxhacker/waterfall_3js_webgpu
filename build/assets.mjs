// A directory guide belongs on GitHub, never in a texture hash or a site package.
import { basename } from 'node:path'
import { readdir } from 'node:fs/promises'

// Dynamic imports are also esbuild entry points. Their filenames can share
// a prefix with the main script, and the order of outputs is not stable.
export function startupScripts(outputs, destination) {
  const entry = source => {
    const files = Object.keys(outputs).filter(file =>
      file.startsWith(destination + '/') && file.endsWith('.js') && outputs[file].entryPoint === source)
    if (files.length !== 1) throw Error(`Expected one startup script for ${source}, found ${files.length}`)
    return files[0].slice(destination.length + 1)
  }
  return { script: entry('products/waterfallsim/product.json'), pipelines: entry('packages/waterfall-core/src/first-pipelines.ts') }
}

export const isAsset = path => basename(path) !== 'README.md'
export async function assetsIn(folder) {
  return (await readdir(folder)).filter(isAsset).sort()
}
