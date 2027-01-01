// This module also runs in a browser. A manifest supplies data only. The host
// chooses which installed implementation handles each supported engine.
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const elementId = /^[a-zA-Z][a-zA-Z0-9_-]*$/

function invalid(path, reason) {
  throw new TypeError(`Invalid WaterfallCore manifest at ${path}. ${reason}`)
}

function object(value, path, required, optional = []) {
  if (!value || typeof value !== 'object' ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    invalid(path, 'Expected a JSON object')
  for (const key of Reflect.ownKeys(value)) {
    const field = Object.getOwnPropertyDescriptor(value, key)
    if (typeof key !== 'string' || !field.enumerable || !Object.hasOwn(field, 'value'))
      invalid(path, 'Only JSON properties are supported')
    if (required && !required.includes(key) && !optional.includes(key))
      invalid(`${path}.${key}`, 'Unknown field')
  }
  for (const key of required ?? [])
    if (!Object.hasOwn(value, key)) invalid(`${path}.${key}`, 'Missing field')
}

function text(value, path, pattern = /\S/) {
  if (typeof value === 'string' && pattern.test(value)) return
  if (pattern === slug) invalid(path, 'Use lowercase letters and digits separated by single hyphens')
  if (pattern === elementId) invalid(path, 'Use an element ID starting with a letter, without a leading #')
  invalid(path, 'Expected nonblank text')
}

function music(options) {
  object(options, 'app.options', ['target', 'pictures', 'restore', 'initialApp', 'wallpapers'])
  const { target, pictures, restore, initialApp, wallpapers } = options
  text(target, 'app.options.target', elementId)
  text(pictures, 'app.options.pictures', elementId)
  if (pictures === target) invalid('app.options.pictures', 'Use distinct element IDs')
  if (typeof restore !== 'boolean') invalid('app.options.restore', 'Expected a boolean')
  if (initialApp !== false) text(initialApp, 'app.options.initialApp', slug)
  object(wallpapers, 'app.options.wallpapers')
  for (const [name, file] of Object.entries(wallpapers)) {
    text(name, 'app.options.wallpapers')
    if (['__proto__', 'constructor', 'prototype'].includes(name))
      invalid('app.options.wallpapers', 'Reserved picture name')
    text(file, `app.options.wallpapers.${name}`, slug)
  }
  return { target, pictures, restore, initialApp, wallpapers: Object.freeze({ ...wallpapers }) }
}

function simulation(options) {
  object(options, 'app.options', ['target', 'scene', 'paused'])
  const { target, scene, paused } = options
  if (target !== 'cascade-lab') invalid('app.options.target', 'Expected cascade-lab')
  if (!Number.isSafeInteger(scene) || scene < 0) invalid('app.options.scene', 'Expected a nonnegative scene index')
  if (typeof paused !== 'boolean') invalid('app.options.paused', 'Expected a boolean')
  return { target, scene, paused }
}

/** Validate a decoded JSON document and return a read-only snapshot. */
export function parseApp(value) {
  object(value, 'app', ['version', 'slug', 'title', 'description', 'engine', 'options'], ['$schema'])
  if (Object.hasOwn(value, '$schema') && value.$schema !== '../../packages/waterfall-core/app.schema.json')
    invalid('app.$schema', 'Expected the WaterfallCore app schema')
  if (value.version !== 1) invalid('app.version', 'Expected version 1')
  text(value.slug, 'app.slug', slug)
  text(value.title, 'app.title')
  text(value.description, 'app.description')
  if (value.engine !== 'simulation' && value.engine !== 'music')
    invalid('app.engine', 'Expected simulation or music')
  const options = value.engine === 'music' ? music(value.options) : simulation(value.options)
  return Object.freeze({ ...value, options: Object.freeze(options) })
}
