import { legacyConverterKey } from './converter-design'
import { legacyColorKey } from './material-edits'

/** Saved settings which still occupy their original slots but have no editor. */
export const legacyControlKey = (key: string) => legacyColorKey(key) || legacyConverterKey(key)
