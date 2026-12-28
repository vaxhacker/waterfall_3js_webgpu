import type { AppId } from './app-directory'
import type { AppInfo } from './app-info'
import { launcherApps } from './apps'

type AppNote = Pick<AppInfo, 'tags' | 'use' | 'lore'>

/** Keep fictional details out of keyword matching. */
export const appNotes = Object.fromEntries(
  launcherApps.map(({ id, tags, use, lore }) => [id, { tags, use, lore }]),
) as Record<AppId, AppNote>
