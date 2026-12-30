import { readFile } from 'node:fs/promises'

// Both single-file hosts embed only the reviewed vault. The simulator loads
// a recording on demand, including when the host runs offline over file://.
export async function studioAudio(root = 'public') {
  const audio = Object.fromEntries(
    await Promise.all(
      ['water', 'church', 'hall', 'reactor', 'forest', 'rivet-kits'].map(async (name) => {
        const file = 'audio/' + name + '.wav'
        return [file, 'data:audio/wav;base64,' + (await readFile(root + '/' + file)).toString('base64')]
      }),
    ),
  )
  // Store each recording separately. The hosted page has no recording
  // preloads, and offline playback unwraps only a requested recording.
  async function collection(folder, catalog) {
    const entries = JSON.parse(await readFile(new URL('../src/sim/' + catalog, import.meta.url), 'utf8'))
    return Promise.all(entries.map(async ({ file, format = 'mp3' }) => {
      const path = `audio/${folder}/${file}.${format}`
      const recording = await readFile(root + '/' + path)
      return { path, tag: `<script type="text/plain" id="${folder}-${file}">${recording.toString('base64')}</script>` }
    }))
  }
  const archive = (await Promise.all([
    collection('aviary', 'aviary-recordings.json'),
    collection('apollo', 'apollo-tapes.json'),
    collection('field', 'field-recordings.json'),
    collection('scripture', 'scripture-cuts.json'),
  ])).flat()
  const audioJSON = JSON.stringify(audio)
  const recordings = archive.map(item => item.tag).join('')
  const tag = '<script type="application/json" id="cascade-audio">' + audioJSON + '</script>'
  return { audio, archive, tag, recordings, audioJSON }
}
