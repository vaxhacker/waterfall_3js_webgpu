import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { toolPointer } from './src/ui/tool-pointer'
    export { waitPointer } from './src/ui/wait-pointer'
    export { windowTokens } from './src/ui/window-theme'
    export { default as base } from './src/ui/styles/base.css'
    export { LitElement } from 'lit'
    export { foundation } from './src/ui/foundation'
    export { default as splitter } from './src/ui/styles/column-splitter.css'
    export { default as stars } from './src/ui/styles/star-rating.css'
    export { desktopNames, desktops } from './src/sim/desktops'
    export { applyPatch } from './src/sim/recipe'
    export { defaults, tools } from './src/sim/settings'
  ` },
  plugins: [litStyles], loader: { '.svg': 'text', '.bin': 'empty', '.wgsl': 'text' },
  bundle: true, write: false, format: 'esm', platform: 'node', external: ['node:*'],
})
const { toolPointer, waitPointer, windowTokens, base, splitter, stars, LitElement, foundation, desktopNames, desktops, applyPatch, defaults, tools } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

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

test('the hourglass splashes, turns and orbits without moving the hotspot', () => {
  for (const theme of [defaults.theme, 'Windows 95', 'Mac OS X Aqua', 'Amiga Workbench']) {
    const scene = applyPatch(defaults, { theme })
    const frames = Array.from({ length: 60 }, (_, i) => {
      const cursor = waitPointer(scene, i)
      const [, art] = cursor.match(/^url\("data:image\/svg\+xml,([^"]+)"\) 16 16, wait$/)
      const svg = decodeURIComponent(art)
      assert.match(svg, /^<svg [^>]*width="32" height="32".*<\/svg>$/s)
      assert.doesNotMatch(svg, /undefined|NaN|Infinity|var\(|<animate/)
      return cursor
    })
    assert.equal(waitPointer(scene), frames[0])
    assert.equal(waitPointer(scene, frames.length), frames[0])
    for (const start of [0, 20, 40]) {
      assert.ok(new Set(frames.slice(start, start + 20)).size >= 10)
      assert.notEqual(frames[start], frames[(start + 20) % 60])
    }
  }
})

test('every interface draws all of its mouse pointers', () => {
  const draw = (patch) => {
    const pointers = Object.entries(windowTokens(applyPatch(defaults, patch))).filter(([key]) => key.startsWith('cursor-'))
    assert.equal(pointers.length, 12)
    return pointers.map(([key, value]) => {
      const [, art, x, y, kind] = value.match(/^url\("data:image\/svg\+xml,([^"]+)"\) (\d+) (\d+), ([a-z-]+)$/)
      assert.equal('cursor-' + kind, key, 'the plain pointer of the same kind stands behind it')
      assert.ok(+x < 32 && +y < 32)
      const svg = decodeURIComponent(art)
      assert.doesNotMatch(svg, /var\(|undefined|NaN/, JSON.stringify(patch))
      // Chrome drops a pointer that leaves its 32 pixels.
      for (const [, px, py, w] of svg.matchAll(/M(\d+) (\d+)h(\d+)v/g))
        assert.ok(+px + +w <= 32 && +py + +w <= 32, `${JSON.stringify(patch)} ${kind} fits`)
      return svg
    }).join()
  }
  for (const theme of desktopNames) draw({ theme })
  const looks = [{}, ...['Windows 95', 'Windows 7', 'Mac System 7', 'Mac OS X Aqua', 'Amiga Workbench', 'DOS ASCII', 'SGI IRIX'].map(theme => ({ theme }))]
  assert.equal(new Set(looks.map(draw)).size, looks.length)
  assert.notEqual(draw({}), draw({ accentHue: 10 }), 'the glass look follows its accent')
})

test('stylesheets use the drawn pointers and give way to the hourglass', () => {
  assert.match(String(base), /button,\s*select\s*{[^}]*cursor:\s*var\(--busy,var\(--cursor-pointer,pointer\)\)/)
  assert.match(String(splitter), /var\(--cursor-ew-resize,ew-resize\)/)
  assert.match(String(stars), /label\s*{[^}]*cursor:\s*var\(--busy,var\(--cursor-pointer,pointer\)\)/)
  assert.doesNotMatch(String(base), /cursor:\s*pointer/)
  assert.match(String(base), /:where\(label,[^{]*{cursor:var\(--busy,var\(--cursor-default,default\)\)}/, 'the browser has its own pointer for labels')
})

test('an element takes the shared pointer rules once', () => {
  const shared = base[0], sheets = LitElement.finalizeStyles([...foundation, splitter])
  assert.ok(foundation.every(([first]) => first === shared) && splitter[0] === shared)
  assert.equal(sheets.filter((sheet) => sheet === shared).length, 1)
  assert.equal(sheets.length, foundation.length + 2)
})

test('high contrast keeps the pointers of the system', () => {
  const [, rules] = String(base[0]).match(/@media \(forced-colors:active\)\{:host,\.amount\{([^}]*)\}\}/)
  const drawn = Object.keys(windowTokens(defaults)).filter((key) => key.startsWith('cursor-'))
  assert.deepEqual(rules.split(';').sort(), drawn.map((key) => `--${key}:initial!important`).sort())
})
