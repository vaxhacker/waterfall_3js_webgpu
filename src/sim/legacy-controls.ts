import { legacyConverterKey } from '@waterfallsim/studio/scene/converter-design'
import { legacyColorKey } from '@waterfallsim/studio/scene/material-edits'

/** Saved settings which still occupy their original slots but have no editor. */
export const legacyControlKey = (key: string) => legacyColorKey(key) || legacyConverterKey(key)
