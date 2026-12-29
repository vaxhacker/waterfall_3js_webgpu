import { mountSorcerer } from '@sorcerersimulator/sdk/studio'
const host = mountSorcerer(document.body, { saveKey: 'sorcerer.campaign.v1' })
host.enableWebMCP()
Object.assign(window, { sorcerer: host })

// Launcher links open existing windows only. They never edit or import a campaign.
function openLinkedApp() {
  const id = new URLSearchParams(window.location.hash.slice(1)).get('app')
  if (id && host.desktop.apps.some(app => app.id === id)) void host.open(id)
}
window.addEventListener('hashchange', openLinkedApp)
openLinkedApp()
