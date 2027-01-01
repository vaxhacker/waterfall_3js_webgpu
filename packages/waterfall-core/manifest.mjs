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
  object(options, 'product.options', ['target', 'pictures', 'restore', 'initialApp', 'wallpapers'], ['shortcuts'])
  const { target, pictures, restore, initialApp, wallpapers } = options
  text(target, 'product.options.target', elementId)
  text(pictures, 'product.options.pictures', elementId)
  if (pictures === target) invalid('product.options.pictures', 'Use distinct element IDs')
  if (typeof restore !== 'boolean') invalid('product.options.restore', 'Expected a boolean')
  if (initialApp !== false) text(initialApp, 'product.options.initialApp', slug)
  object(wallpapers, 'product.options.wallpapers')
  for (const [name, file] of Object.entries(wallpapers)) {
    text(name, 'product.options.wallpapers')
    if (['__proto__', 'constructor', 'prototype'].includes(name))
      invalid('product.options.wallpapers', 'Reserved picture name')
    text(file, `product.options.wallpapers.${name}`, slug)
  }
  const result = { target, pictures, restore, initialApp, wallpapers: Object.freeze({ ...wallpapers }) }
  if (Object.hasOwn(options, 'shortcuts')) {
    const ids = options.shortcuts
    if (!Array.isArray(ids)) invalid('product.options.shortcuts', 'Expected a list of app IDs')
    for (const id of ids) text(id, 'product.options.shortcuts', slug)
    if (new Set(ids).size !== ids.length) invalid('product.options.shortcuts', 'Duplicate app ID')
    result.shortcuts = Object.freeze([...ids])
  }
  return result
}

function simulation(options) {
  object(options, 'product.options', ['target', 'scene', 'paused'], ['wordmark', 'initialApp'])
  const { target, scene, paused } = options
  if (target !== 'cascade-lab') invalid('product.options.target', 'Expected cascade-lab')
  if (!Number.isSafeInteger(scene) || scene < 0) invalid('product.options.scene', 'Expected a nonnegative scene index')
  if (typeof paused !== 'boolean') invalid('product.options.paused', 'Expected a boolean')
  if (Object.hasOwn(options, 'initialApp') && options.initialApp !== false)
    text(options.initialApp, 'product.options.initialApp', slug)
  if (Object.hasOwn(options, 'wordmark')) text(options.wordmark, 'product.options.wordmark')
  return { ...options }
}

/** Validate a decoded JSON document and return a read-only snapshot. */
export function parseProduct(value) {
  object(value, 'product', ['version', 'slug', 'title', 'description', 'engine', 'options'], ['$schema'])
  // The schema reference is an editor hint. Never resolve it or fetch its contents.
  if (Object.hasOwn(value, '$schema')) text(value.$schema, 'product.$schema')
  if (value.version !== 1) invalid('product.version', 'Expected version 1')
  text(value.slug, 'product.slug', slug)
  text(value.title, 'product.title')
  text(value.description, 'product.description')
  if (value.engine !== 'simulation' && value.engine !== 'music')
    invalid('product.engine', 'Expected simulation or music')
  const options = value.engine === 'music' ? music(value.options) : simulation(value.options)
  return Object.freeze({ ...value, options: Object.freeze(options) })
}

// The generated bundle and the runtime loader use the same typed projection.
export function launchOptions(product) {
  const common = { ...product.options, title: product.title }
  return product.engine === 'music' ? { ...common, slug: product.slug } : common
}
