import { appTitles, type AppTitleId } from '@waterfallsim/studio/app/app-titles'
import apps from './config/apps.json'
import tools from './config/tools.json'
import menu from './config/menu.json'

const catalog = { ...apps, ...tools }
const headings = new Map<string, string>()
for (const { heading, ids } of menu.columns.flat()) {
  for (const id of ids) {
    if (!Object.hasOwn(catalog, id) || headings.has(id)) throw Error(`Unknown or repeated Apps menu ID: ${id}`)
    headings.set(id, heading)
  }
}

export type CatalogId = keyof typeof catalog & AppTitleId
export interface AppInfo {
  title: string
  heading: string
  words: string
  glyph: string
  tags: readonly [string, string, string]
  use: string
  lore: string
}

const text = (value: unknown) => typeof value === 'string' && value.trim().length > 0
const threeTags = (value: unknown): value is AppInfo['tags'] =>
  Array.isArray(value) && value.length === 3 && value.every(text)

/** Only presentation fields can cross this boundary. A data edit must never
 * replace an editor, change its services or claim a different setting. */
export function appInfo(id: CatalogId): AppInfo {
  const spec = catalog[id]
  const title = appTitles[id]
  if (!spec || !text(title)) throw Error(`Missing app configuration or title: ${id}`)
  const heading = headings.get(id)
  if (!heading || !text(heading)) throw Error(`Missing Apps menu entry: ${id}`)
  const { words, glyph, tags, use, lore } = spec
  if (Object.keys(spec).length !== 5 || ![words, glyph, use, lore].every(text) ||
      !threeTags(tags))
    throw Error(`Invalid app configuration: ${id}`)
  return { title, heading, words, glyph, tags, use, lore }
}
