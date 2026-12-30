import { openStudio } from '@calastudio/sdk/desktop'
import { studioMark } from '@calastudio/sdk/orb'

const tab = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
if (tab) tab.href = studioMark().tile

export const studio = openStudio(document.body, { page: true })
