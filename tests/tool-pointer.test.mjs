import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: "export { toolPointer } from './src/ui/tool-pointer'; export { tools } from './src/sim/settings'" },
  loader: { '.svg': 'text', '.bin': 'empty', '.wgsl': 'text', '.css': 'text' },
  bundle: true, write: false, format: 'esm', platform: 'node', external: ['node:*'],
})
const { toolPointer, tools } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

test('every tool has its own mouse pointer, at rest and pressed', () => {
  const seen = new Set()
  for (const tool of tools) {
    const [rest, down] = toolPointer(tool).split(';')
    assert.match(rest, /^--pointer:/)
    assert.match(down, /^--pointer-down:/)
    for (const pointer of [rest, down]) {
      assert.ok(!seen.has(pointer), tool)
      seen.add(pointer)
      if (tool === 'Orbit') continue
      const [, art, x, y] = pointer.match(/url\("data:image\/svg\+xml,([^"]+)"\) (\d+) (\d+), crosshair$/)
      assert.match(decodeURIComponent(art), /^<svg [^>]*width="32" height="32"[^]*<\/svg>$/)
      assert.ok(+x < 32 && +y < 32)
    }
  }
  assert.notEqual(toolPointer('Drop', true), toolPointer('Drop'), 'a stick looks like a stick')
})
