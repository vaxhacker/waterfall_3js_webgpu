// A directory guide belongs on GitHub, never in a texture hash or a site package.
import { basename } from 'node:path'
import { readdir, readFile } from 'node:fs/promises'

// Dynamic imports are also esbuild entry points. Their filenames can share
// a prefix with the main script, and the order of outputs is not stable.
export function startupScripts(outputs, destination) {
  const entry = source => {
    const files = Object.keys(outputs).filter(file =>
      file.startsWith(destination + '/') && file.endsWith('.js') && outputs[file].entryPoint === source)
    if (files.length !== 1) throw Error(`Expected one startup script for ${source}, found ${files.length}`)
    return files[0].slice(destination.length + 1)
  }
  return { script: entry('src/main.ts'), pipelines: entry('src/first-pipelines.ts') }
}

export const isAsset = path => basename(path) !== 'README.md'
export async function assetsIn(folder) {
  return (await readdir(folder)).filter(isAsset).sort()
}

// The offline page still carries every texture. Keep the large originals out
// of the executable script. The starter and compact maps also serve the UI.
export function offlineMaterials() {
  const entries = new Map()
  const plugin = {
    name: 'offline-materials',
    setup(builder) {
      builder.onLoad({ filter: /[\\/]src[\\/]materials[\\/].*\.webp$/ }, async ({ path }) => {
        const name = path.replaceAll('\\', '/').split('/src/materials/').at(-1)
        if (name === 'start.webp' || name.startsWith('compact/')) return
        if (!/^[a-zA-Z0-9_./-]+$/.test(name)) throw Error('Invalid material name ' + name)
        const id = 'offline-material/' + name
        entries.set(id, await readFile(path, 'base64'))
        return { loader: 'text', contents: id }
      })
    },
  }
  const archive = () => [...entries.keys()].sort().map(id =>
    `<script type="text/plain" id="${id}">data:image/webp;base64,${entries.get(id)}</script>`).join('')
  return { plugin, archive }
}
