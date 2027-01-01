// Offline extraction of the numeric geometry in our fixed Web3D examples.
// External references, textures, scripts and routes are never evaluated.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const load = name => readFileSync(new URL(name + '.wrl', import.meta.url), 'utf8').replace(/#.*$/gm, '')
const numbers = s => s.trim().split(/\s+/).map(Number)
const transforms = (s, field) => [...s.matchAll(new RegExp('^\\s*' + field + ' (.+)$', 'gm'))]
  .map(m => numbers(m[1])).filter(v => v.length === 3)

function faces(file) {
  return load(file).split('geometry IndexedFaceSet').slice(1).map(section => {
    const points = numbers(section.match(/coord Coordinate\s*\{\s*point \[([^\]]+)\]/)[1])
    const indices = []
    for (const face of section.match(/coordIndex \[([^\]]+)\]/)[1].split(/\s*-1\s*/).filter(s => s.trim())) {
      const corners = numbers(face)
      assert.ok(corners.length >= 3 && corners.every(i => i >= 0 && i * 3 < points.length))
      if (section.includes('ccw FALSE')) corners.reverse()
      for (let i = 2; i < corners.length; i++) indices.push(corners[0], corners[i-1], corners[i])
    }
    return { points, indices }
  })
}

const layout = transforms(load('Temple'), 'translation')
const column = load('Column')
const [spring, ...bays] = layout.slice(0, 5)
const ship = load('Space2').split(/Transform \{/m).slice(1)
const parts = {
  bays: [spring, ...bays.map(p => p.map((x, i) => x + spring[i]))],
  posts: layout.slice(5), layers: transforms(column, 'translation'), sizes: transforms(column, 'size'),
  scale: transforms(load('Temple'), 'scale')[0], radius: Number(column.match(/radius (.+)/)[1]),
  height: Number(column.match(/height (.+)/)[1]), inset: transforms(load('Vault'), 'translation')[0],
  plane: ship.map(s => ({
    center: transforms(s, 'translation')[0] ?? [0,0,0],
    size: transforms(s, 'scale')[0],
    rotation: s.includes('rotation ') ? numbers(s.match(/rotation (.+)/)[1]) : [0,1,0,0],
  })),
  tread: transforms(load('Tread'), 'size')[0],
  finials: transforms(load('Tread'), 'translation'),
}
assert.equal(parts.posts.length, 12)
assert.equal(parts.plane.length, 8)
const [vault, rib] = faces('Vault')
const [door, handle] = faces('GlowDoor')
const [pier, arch] = faces('TowerPart')
const meshes = { vault, rib, capital:faces('Column')[0], door, handle, pier, arch,
  pyramid:faces('Tread')[0], millDoor:faces('Windmill')[1] }
const lines = ['// Generated with node build/vrml/extract.mjs. See packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt.']
for (const [name, data] of Object.entries({ ...parts, ...meshes })) {
  lines.push('export const ' + name + ' = ' + JSON.stringify(data) + ' as const')
}
writeFileSync(new URL('../../packages/waterfall-core/src/gpu/course-data.ts', import.meta.url), lines.join('\n') + '\n')
