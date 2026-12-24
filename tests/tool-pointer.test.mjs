import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { toolPointer } from './src/ui/tool-pointer'
    export { waitPointer } from './src/ui/wait-pointer'
    export { desktopNames, desktops } from './src/sim/desktops'
    export { applyPatch } from './src/sim/recipe'
    export { defaults, tools } from './src/sim/settings'
  ` },
  loader: { '.svg': 'text', '.bin': 'empty', '.wgsl': 'text', '.css': 'text' },
  bundle: true, write: false, format: 'esm', platform: 'node', external: ['node:*'],
})
const { toolPointer, waitPointer, desktopNames, desktops, applyPatch, defaults, tools } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

test('every tool has its own mouse pointer, at rest and pressed', () => {
  const seen = new Set()
  for (const tool of tools) {
    const { '--pointer': rest, '--pointer-down': down } = toolPointer(tool)
    for (const pointer of [rest, down]) {
      assert.ok(!seen.has(pointer), tool)
      seen.add(pointer)
      if (tool === 'Orbit') continue
      const [, art, x, y] = pointer.match(/url\("data:image\/svg\+xml,([^"]+)"\) (\d+) (\d+), crosshair$/)
      assert.match(decodeURIComponent(art), /^<svg [^>]*width="32" height="32".*<\/svg>$/s)
      assert.ok(+x < 32 && +y < 32)
    }
  }
  assert.notDeepEqual(toolPointer('Drop', true), toolPointer('Drop'), 'a stick looks like a stick')
})

test('the hourglass follows the chosen interface and its colors', () => {
  const draw = (patch) => {
    const [, art, x, y] = waitPointer(applyPatch(defaults, patch)).match(/^url\("data:image\/svg\+xml,([^"]+)"\) (\d+) (\d+), wait$/)
    assert.ok(+x < 32 && +y < 32)
    const svg = decodeURIComponent(art)
    // A pointer cannot read the page's variables.
    assert.doesNotMatch(svg, /var\(|undefined|NaN/, JSON.stringify(patch))
    return svg
  }
  const pixels = (svg) => svg.includes('crispEdges')
  assert.ok(!pixels(draw({})), 'the glass look has smooth lines')
  for (const theme of desktopNames) {
    const modern = ['luna', 'aero', 'metro', 'fluent', 'aqua', 'brushed', 'dark'].includes(desktops[theme].chrome)
    assert.equal(pixels(draw({ theme })), !modern, theme)
  }
  assert.notEqual(draw({ theme: 'Windows 95' }), draw({ theme: 'Windows 3.11 Hot Dog' }))
  for (const theme of [defaults.theme, 'Windows 95', 'Mac OS X Aqua'])
    assert.notEqual(draw({ theme }), draw({ theme, accentHue: 10 }), theme + ' with its accent changed')
})
