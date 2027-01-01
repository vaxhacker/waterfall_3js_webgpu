import { readFile, unlink, writeFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'

// Gecko records the entire browser. Restrict the ranking to the marked interval
// in the desk process, attributing each sample to its innermost app frame.
export function geckoHotspots(profile) {
  const hits = new Map()
  for (const proc of profile.processes) {
    for (const thread of proc.threads) {
      if (thread.name !== 'GeckoMain') continue
      const { markers, samples, stackTable, frameTable, stringTable } = thread
      function time(name) {
        const mark = markers.data.find(row => row[markers.schema.data]?.name === name)
        return mark?.[markers.schema.startTime]
      }
      const start = time('music-stress-start')
      const end = time('music-stress-end')
      if (!(end > start)) continue
      for (const sample of samples.data) {
        const stamp = sample[samples.schema.time]
        if (stamp < start || stamp > end) continue
        let i = sample[samples.schema.stack]
        while (i != null) {
          const stack = stackTable.data[i]
          const frame = frameTable.data[stack[stackTable.schema.frame]]
          const location = stringTable[frame[frameTable.schema.location]]
          const match = /^(?:(.*?) \()?(http:\/\/127\.0\.0\.1:\d+\/main\.js):(\d+):(\d+)/.exec(location)
          if (match) {
            const [, name, url, line, column] = match
            const row = hits.get(location) ?? {
              name: name || '(anonymous)', url, line: Number(line), column: Number(column), samples: 0,
            }
            row.samples++
            hits.set(location, row)
            break
          }
          i = stack[stackTable.schema.prefix]
        }
      }
    }
  }
  return [...hits.values()].sort((a, b) => b.samples - a.samples).slice(0, 20)
}

export async function collectGecko(path) {
  const data = await readFile(path)
  const hotspots = geckoHotspots(JSON.parse(data))
  await writeFile(path + '.gz', await promisify(gzip)(data, { level: 3 }))
  await unlink(path)
  return { file: 'firefox.json.gz', hotspots }
}
