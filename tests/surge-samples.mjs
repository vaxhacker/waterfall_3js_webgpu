// The pictures of the kinds in Stacks: the same falls with each kind of surge,
// one above the other. The usual gallery-native command takes
//   --surge-samples --width=1280 --frames=75
// and writes surges.webp, which goes to packages/waterfall-core/src/ui/samples.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const shown = { width: 256, height: 232 }

export async function surgeSamples(m, dir, width, height, quality, expose) {
  const scene = m.presets.findIndex(({ name }) => name === 'Skógafoss')
  assert.ok(scene >= 0)
  // Less mist than the falls have, so that a small picture shows the water.
  const base = m.applyPatch(m.preset(scene), { ...m.realFallsBank.base, ...m.tallAndHeavy, realPlume: .3, bowGain: 0 })
  // From just above the lip down to where the mist takes over.
  const tall = Math.round(.52 * height), wide = Math.round(tall * shown.width / shown.height)
  const cut = `${wide}x${tall}+${Math.round(.4965 * width - wide / 2)}+${Math.round(.18 * height)}`
  const frames = []
  for (const surgeKind of m.surgeKinds) {
    const reader = {}
    await expose({ ...base, surgeKind, quality }, `surge-${surgeKind.toLowerCase()}`, reader)
    const file = join(dir, `${surgeKind}.rgba`)
    await writeFile(file, reader.reference)
    frames.push(file)
    console.log(surgeKind)
  }
  try {
    const pictures = frames.flatMap(file => ['(', '-size', `${width}x${height}`, '-depth', '8', `rgba:${file}`,
      '-alpha', 'off', '-crop', cut, '+repage', '-resize', `${shown.width}x${shown.height}!`, ')'])
    execFileSync('convert', [...pictures, '-append', '-define', 'webp:method=6', '-quality', '82', join(dir, 'surges.webp')],
      { stdio: 'inherit', timeout: 30000 })
  } finally {
    await Promise.all(frames.map(file => unlink(file)))
  }
}
