import type { AppId } from '@waterfallsim/studio/ui/app-directory'
import type { AppInfo } from '@waterfallsim/studio/ui/app-info'
import { launcherApps } from '@waterfallsim/studio/ui/apps'

type AppNote = Pick<AppInfo, 'tags' | 'use' | 'lore'>

/** Keep fictional details out of keyword matching. */
export const appNotes = Object.fromEntries(
  launcherApps.map(({ id, tags, use, lore }) => [id, { tags, use, lore }]),
) as Record<AppId, AppNote>
