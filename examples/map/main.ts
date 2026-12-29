import { mountMapSimulator } from '@mapsimulator/sdk/studio'
export const mapSimulator = mountMapSimulator(document.body)
Object.assign(window, { mapSimulator })
mapSimulator.enableWebMCP()
