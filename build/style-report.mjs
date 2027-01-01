import { gzipSync } from 'node:zlib'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

// Each CSS import is a small JS module. Report esbuild's actual contribution
// (including the Lit wrapper), separate from the compressed size of whole
// scripts. A shared chunk requested at startup always counts there first.
export function styleReport({ outputs }, coverBytes) {
  const scripts = Object.keys(outputs).filter(path => path.endsWith('.js')).sort()
  const groups = { startup: [], instruments: [], other: [] }
  const visited = new Set()
  function visit(path, group) {
    if (visited.has(path)) return
    visited.add(path)
    const output = outputs[path]
    const sheets = Object.entries(output.inputs)
      .filter(([name, info]) => info.bytesInOutput && (name.endsWith('.css') || name.startsWith('lit-styles:')))
      .map(([name, info]) => ({ name, bytes: info.bytesInOutput }))
      .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name))
    const styleBytes = sheets.reduce((sum, sheet) => sum + sheet.bytes, 0)
    group.push({ path, bytes: output.bytes, styleBytes, sheets })
    for (const link of output.imports)
      if (!link.external && link.kind === 'import-statement' && outputs[link.path]) visit(link.path, group)
  }
  for (const path of scripts) {
    const entry = outputs[path].entryPoint
    if (entry === 'products/waterfallsim/product.json' || entry === 'packages/waterfall-core/src/main.ts' || entry === 'packages/waterfall-core/src/first-pipelines.ts') visit(path, groups.startup)
  }
  for (const path of scripts)
    if (outputs[path].entryPoint === 'packages/waterfall-core/src/ui/instrument-studios.ts') visit(path, groups.instruments)
  for (const path of scripts) visit(path, groups.other)
  const totals = Object.fromEntries(Object.entries(groups).map(([key, files]) =>
    [key, files.reduce((sum, file) => sum + file.styleBytes, 0)]))
  return { coverBytes, totals, groups }
}

export async function recordStyles(metafile, cover, detail) {
  const report = styleReport(metafile, Buffer.byteLength(cover))
  const { startup, instruments, other } = report.totals
  console.log('Style module bytes', { startup, instruments, other, cover: report.coverBytes })
  if (!detail) return
  for (const file of Object.values(report.groups).flat())
    file.gzipScriptBytes = gzipSync(await readFile(file.path)).length
  await mkdir('.cache', { recursive: true })
  await writeFile('.cache/style-report.json', `${JSON.stringify(report, null, 2)}\n`)
}
