// Development-only study of the Web3D SIGGRAPH 98 architecture. Only read
// numbers from these three local files. Never resolve Inline or texture URLs.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const local = name => join(import.meta.dirname, name)
const read = name => readFile(local(name), 'utf8')
const numbers = s => s.trim().split(/\s+/).map(Number)
const translations = s => [...s.matchAll(/^\s*translation (.+)$/gm)].map(m => numbers(m[1]))

// The three supplied face sets are quads. Keep the winding of the ribs
// and capital and reverse the one explicitly clockwise vault surface.
function quads(section) {
  const points = numbers(section.match(/coord Coordinate\s*\{\s*point \[([^\]]+)\]/)[1])
  const out = []
  for (const face of section.match(/coordIndex \[([^\]]+)\]/)[1].split('-1').slice(0, -1)) {
    const indices = numbers(face)
    assert.equal(indices.length, 4)
    if (section.includes('ccw FALSE')) indices.reverse()
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const offset = 3 * indices[i]
      assert.ok(offset >= 0 && offset + 2 < points.length)
      out.push(...points.slice(offset, offset + 3))
    }
  }
  return out
}

export async function architecture() {
  const [temple, column, vault] = await Promise.all(['Temple.wrl', 'Column.wrl', 'Vault.wrl'].map(read))
  const [, arch, rib] = vault.split('geometry IndexedFaceSet')
  const layout = translations(temple)
  assert.equal(layout.length, 17)
  const [anchor, ...bays] = layout.slice(0, 5)
  const posts = layout.slice(5)
  const layers = translations(column).filter(t => t.length === 3)
  const sizes = [...column.matchAll(/\bsize (.+)/g)].map(m => numbers(m[1]))
  const scale = numbers(temple.match(/scale (.+)/)[1])
  return {
    bays: [anchor, ...bays.map(p => p.map((x, i) => x + anchor[i]))], posts,
    layers, sizes, scale, radius: Number(column.match(/radius (.+)/)[1]), height: Number(column.match(/height (.+)/)[1]),
    vault: quads(arch), rib: quads(rib), inset: translations(vault)[0],
    capital: quads(column.split('geometry IndexedFaceSet')[1]),
  }
}

function splice(source, marker, text) {
  assert.equal(source.split(marker).length, 2, 'Check the study insertion point ' + marker)
  return source.replace(marker, () => text + marker)
}

export function orbStudy(layout) {
  assert.ok(['cross', 'bay', 'arcade'].includes(layout), 'Use cross, bay or arcade')
  return {
    name: 'orb-study',
    setup(build) {
      build.onLoad({ filter: /[/\\]gpu[/\\]web-worlds\.ts$/ }, async ({ path }) => {
        const original = await readFile(path, 'utf8')
        const pavilion = original.indexOf('export function pavilion()')
        assert.ok(pavilion >= 0, 'Check the study pavilion entry point')
        const start = original.indexOf('  m.group(', pavilion)
        const end = original.indexOf('  m.column([0, 0.488', start)
        assert.ok(start > 0 && end > start, 'Check the boundary between the architecture and the moving orrery')
        const data = await architecture()
        const helpers = '{ move, turn, surface, tau, slate, limestone, brass, lapis, plaster }'
        const entry = "import { orbStudyModel } from '../../build/orb-study/model.mjs'\n"
        const call = '  orbStudyModel(m, ' + JSON.stringify(data) + ', "' + layout + '", ' + helpers + ')\n'
        return {
          loader: 'ts',
          contents: entry + original.slice(0, start) + call + original.slice(end),
          watchFiles: ['Temple.wrl', 'Column.wrl', 'Vault.wrl'].map(local),
        }
      })
      build.onLoad({ filter: /[/\\]gpu[/\\]web-worlds\.wgsl$/ }, async ({ path }) => ({
        loader: 'text',
        contents: splice(await readFile(path, 'utf8'), ' let polished=', await read('finish.wgsl')),
        watchFiles: [local('finish.wgsl')],
      }))
    },
  }
}
