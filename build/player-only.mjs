import { writeFile } from 'node:fs/promises'
import { buildPlayer } from './player.mjs'

const dir = '.cache/player/dist'
const { files } = await buildPlayer(dir, true)
await writeFile(dir + '/site.json', JSON.stringify(files))

if (process.argv.includes('--serve')) {
  const { serveFirefox } = await import('../tests/firefox-server.mjs')
  const server = await serveFirefox(dir)
  console.log('Open ' + server.url + 'player.html')
  process.once('SIGINT', () => void server.close())
  process.once('SIGTERM', () => void server.close())
}
