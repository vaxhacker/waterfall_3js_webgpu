import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

class Element {
  constructor(tag, type = 'text', editable = false) {
    Object.assign(this, { tag, type, isContentEditable: editable })
  }
  matches(selector) {
    return selector.split(',').includes(this.tag)
  }
}
globalThis.HTMLElement = Element
const { outputFiles } = await build({
  entryPoints: ['src/controls/focused-key.ts'],
  bundle: true, write: false, format: 'esm', target: 'es2022',
})
const { editsText } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const pressed = (...path) => editsText({ composedPath: () => [...path, {}] })

test('only text fields keep Undo for themselves', () => {
  for (const type of ['text', 'number', 'search', 'password']) assert.equal(pressed(new Element('input', type)), true, type)
  assert.equal(pressed(new Element('textarea')), true)
  assert.equal(pressed(new Element('div', '', true)), true)
  assert.equal(pressed(new Element('span'), new Element('div', '', true)), true)
  for (const type of ['range', 'color', 'checkbox', 'radio']) assert.equal(pressed(new Element('input', type)), false, type)
  assert.equal(pressed(new Element('select')), false)
  assert.equal(pressed(), false)
})
