import { readFile } from 'node:fs/promises'

export const brand = Object.freeze(JSON.parse(await readFile(new URL('../packages/waterfall-core/src/brand.json', import.meta.url), 'utf8')))

function escapeText(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

export function brandPage(html) {
  return html.replaceAll(/\{\{brand\.(\w+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(brand, key)) throw Error('Unknown brand field ' + key)
    return escapeText(brand[key])
  })
}
