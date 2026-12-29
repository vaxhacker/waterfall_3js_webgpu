import { legacyControlKey } from '@waterfallsim/studio/scene/legacy-controls'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { isField, searchSettings } from '@waterfallsim/studio/ui/catalog'
import type { Field } from '@waterfallsim/studio/ui/fields'
import type { SettingTags } from '@waterfallsim/studio/ui/setting-tags'

/** Tags can outlive a setting. Show only the ones that still exist. */
export const known = (key: string): key is Field => isField(key) && !legacyControlKey(key)

/** Settings with a tag that matches. Names arrive in lower case. */
export function settingsTagged(tags: SettingTags, match: (name: string) => boolean): Field[] {
  return tags.all().filter(({ name }) => match(name.toLowerCase())).flatMap(({ keys }) => keys).filter(known)
}

/** Settings found by name, place, option or tag, best first. People chose
 * their own words, so a whole word of a tag comes before everything else. */
export function findSettings(query: string, scene: Settings, tags: SettingTags): Field[] {
  const text = query.trim().toLowerCase()
  if (!text) return []
  return [...new Set([
    ...settingsTagged(tags, (name) => name === text || name.split(/\s+/).includes(text)),
    ...searchSettings(text, scene),
    ...settingsTagged(tags, (name) => name.includes(text)),
  ])]
}
