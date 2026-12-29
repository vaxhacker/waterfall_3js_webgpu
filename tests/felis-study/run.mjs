import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
const dir = 'tests/felis-study/'
const [input, out] = process.argv.slice(2)
if (!out) throw Error('Pass an annotated JSON file and output directory')
const rows = JSON.parse(await readFile(input, 'utf8'))
const bundle = async (file, platform) =>
  (
    await build({
      entryPoints: [dir + file + '.mjs'],
      bundle: true,
      write: false,
      platform,
      format: platform === 'node' ? 'esm' : 'iife',
      minify: platform === 'browser',
    })
  ).outputFiles[0].text
const { sequence, search, registered, length, landmarks, pose, anchors, angle } = await import(
  'data:text/javascript;base64,' + Buffer.from(await bundle('fit', 'node')).toString('base64')
)
const known = landmarks(pose({ action: 'Stand', phase: 0 }))
const summary = []
const frames = rows.filter(r => r.group === 'Sequence')
if (frames.length > 1)
  sequence(frames).forEach((result, i) => {
    frames[i].track = result
  })
for (const row of rows) {
  const m = row.marks,
    keys = Object.keys(m)
  const [x, y, w, h] = row.box
  for (const [key, [a, b]] of Object.entries(m)) {
    if (!key.startsWith('edge') && !(key in known)) throw Error(row.id + ' unknown key ' + key)
    if (!(a >= x && b >= y && a <= x + w && b <= y + h)) throw Error(row.id + ' outside frame ' + key)
  }
  const report = {
    trackRms: row.track?.rms,
    trackPhase: row.track?.phase,
    id: row.id,
    group: row.group,
    photo: row.src,
    label: row.title,
    marks: keys.length,
    pairs: (keys.length * (keys.length - 1)) / 2,
    estimated: row.inferred.length,
  }
  if (m.eye && m.nose && m.ear) report.faceAngle = angle(m.ear, m.eye, m.nose)
  if (row.fitAllowed !== false) {
    const locked = search(row, true)
    const fit = search(row)
    if (fit && locked) {
      row.fit = fit
      row.locked = locked
      const p = registered(fit),
        l = registered(locked)
      const span = length(m.tailRoot, m.nose)
      const residuals = anchors(row).map(([key]) => [key, length(m[key], p[key])])
      const worst = residuals.filter(([k]) => !k.startsWith('tail')).sort((a, b) => b[1] - a[1])[0]
      Object.assign(report, {
        samples: residuals.length,
        trials: fit.count + locked.count,
        action: fit.action,
        phase: fit.phase,
        lower: fit.lower,
        nod: fit.nod,
        lockedRmsPx: locked.rms,
        rmsPx: fit.rms,
        rmsPercentOfSpan: (100 * fit.rms) / span,
        noseLockedPx: length(l.nose, m.nose),
        nosePx: length(p.nose, m.nose),
        largest: worst[0],
        largestPx: worst[1],
      })
      console.log(
        row.id,
        fit.action,
        ...[
          fit.phase,
          fit.lower,
          fit.nod,
          fit.turn,
          fit.yaw,
          fit.carry,
          locked.rms,
          fit.rms,
          report.noseLockedPx,
          report.nosePx,
          report.rmsPercentOfSpan,
        ].map(n => n.toFixed(2)),
        worst[0],
      )
    }
  }
  summary.push(report)
}
await mkdir(out, { recursive: true })
const { tables } = await import(
  'data:text/javascript;base64,' + Buffer.from(await bundle('tables', 'node')).toString('base64')
)
for (const [name, lines] of Object.entries(tables(rows))) {
  await writeFile(join(out, name + '.csv'), lines.join('\n') + '\n')
}
const keys = Array.from(new Set(summary.flatMap(r => Object.keys(r))))
const data = JSON.stringify(rows).replaceAll('<', '\\u003c')
await writeFile(join(out, 'measurements.json'), data)
await writeFile(
  join(out, 'runs.csv'),
  [keys.join(','), ...summary.map(r => keys.map(k => JSON.stringify(r[k] ?? '')).join(','))].join('\n') +
    '\n',
)
if (!process.env.FIT_ONLY) {
  const script = await bundle('workbench', 'browser')
  const template = await readFile(dir + 'page.html', 'utf8')
  await writeFile(
    join(out, 'Geometry.html'),
    template.replace('/*rows*/[]', () => data).replace('/*script*/', () => script),
  )
}
