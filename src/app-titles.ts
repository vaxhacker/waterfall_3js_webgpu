// Keep public names available to commands without importing any windows or settings.
import titles from './ui/config/titles.json'

export const appTitles = titles
export type AppTitleId = keyof typeof appTitles

/** A few captions use deliberately different copy. Keep their short, window
 * and alphabetical forms here alongside their full names. */
export const shortcutTitles: Partial<Record<AppTitleId, string>> = { designer: 'Designer', forecast: 'Weather' }
export const windowTitles: Partial<Record<AppTitleId, string>> = { mixer: 'Channel mixer' }
export const sortTitles: Partial<Record<AppTitleId, string>> = { orbita: 'Orbita' }
