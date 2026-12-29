import { mountSorcerer } from '@sorcerersimulator/sdk/studio'
const host = mountSorcerer(document.body, { saveKey: 'sorcerer.campaign.v1' })
host.enableWebMCP()
Object.assign(window, { sorcerer: host })
