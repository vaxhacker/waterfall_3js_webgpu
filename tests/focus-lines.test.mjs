import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const line = /^(outline|border|box-shadow|stroke)(?!-(radius|spacing|collapse))[\w-]*\s*:(?!\s*(none|0)\s*$)/

/** Rules outside high contrast mode that draw a line because of the focus. */
function lines(css) {
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, ''), open = [], found = []
  let text = ''
  for (const char of bare) {
    if (char === '{') {
      // A nested rule follows the declarations of the one around it.
      open.push(text.slice(text.lastIndexOf(';') + 1).trim())
      text = ''
    } else if (char === '}') {
      const selector = open.pop()
      if (/:focus/.test(selector) && !open.some((at) => /forced-colors: *active/.test(at)) && text.split(';').some((rule) => line.test(rule.trim())))
        found.push(selector.replace(/\s+/g, ' '))
      text = ''
    } else text += char
  }
  return found
}

test('no control gets a border from having the focus', async () => {
  assert.deepEqual(lines('a:focus-visible { color: red; outline: 1px solid } b:hover { border: 0 } c:focus { outline: none }'), ['a:focus-visible'])
  assert.deepEqual(lines('@media (forced-colors: active) { a:focus { outline: 1px solid } }'), [])
  const found = readdirSync('packages/waterfall-core/src', { recursive: true }).filter((name) => name.endsWith('.css'))
    .flatMap((name) => lines(readFileSync('packages/waterfall-core/src/' + name, 'utf8')).map((selector) => `${name}: ${selector}`))
  assert.deepEqual(found, [], 'Focus may change a colour or a background. The border belongs in a forced-colors block.')
  // Browsers draw one of their own unless every shadow root says no.
  const { outputFiles } = await build({ entryPoints: ['packages/waterfall-core/src/ui/styles/focus.css'], bundle: true, write: false, plugins: [litStyles], format: 'esm', external: ['lit'] })
  assert.match(outputFiles[0].text, /forced-colors:none\)\{:focus-visible\{outline:none!important/)
})
