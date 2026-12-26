// Optional comparison for release triage only. Place unmodified source copies
// at .cache/audio-110/src/sim and .cache/audio-111/src/sim inside the repo.
// No historical code or graphs are ever loaded in the app or live context.
import { readFile, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import assert from 'node:assert/strict'

async function reference(version) {
  const folder = './.cache/audio-' + version + '/src/sim'
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import { createStudio } from '${folder}/sound'
        import { preset, presets } from '${folder}/settings'
        window.reference = {createStudio, named: name => preset(presets.findIndex(p => p.name === name))}
      `,
    },
    plugins: [
      {
        name: 'offline-probe',
        setup(builder) {
          builder.onLoad({ filter: /\/simulation\/sound\/sound\.ts$/ }, async ({ path }) => {
            // Expose only the existing taps and scheduler. Replace wall time
            // with the caller's offline audio clock. Do not alter the DSP.
            const source = await readFile(path, 'utf8')
            return {
              loader: 'ts',
              contents: source
                .replace('function createStudio(', 'export function createStudio(')
                .replace(
                  "void readSound(ctx, 'audio/water.wav'",
                  "const ready = readSound(ctx, 'audio/water.wav'",
                )
                .replace('function schedule()', 'function schedule(clock = ctx.currentTime)')
                .replace('const now = ctx.currentTime + 0.008', 'const now = clock + 0.008')
                .replace('timer = window.setInterval(schedule, 40)', 'timer = -1')
                .replace('void ctx.close()', 'output.disconnect()')
                .replace(
                  'return { ctx, update, output',
                  'return { inputs, schedule, ready, raw: wet, ctx, update, output',
                ),
            }
          })
        },
      },
    ],
    bundle: true,
    write: false,
    target: 'es2022',
  })
  return outputFiles[0].text
}

export async function compareVersions(page) {
  const rows = {}
  for (const version of ['110', '111', 'current']) {
    if (version !== 'current') await page.addScriptTag({ content: await reference(version) })
    for (const rate of [32000, 44100, 48000]) {
      const name = 'First World.wrl'
      const report = await page.evaluate((args) => window.measure(args), {
        name,
        rate,
        room: true,
        seconds: 24,
        historical: version !== 'current',
      })
      rows[version + '-' + rate] = report
      console.log(version, rate, name, JSON.stringify({ master: report.master, wet: report.wet }))
    }
  }
  await writeFile('.cache/audio-history.json', JSON.stringify(rows, null, 2))
  for (const [id, report] of Object.entries(rows))
    if (!id.startsWith('110-')) {
      assert.equal(report.impulses, 2, id)
      assert.ok(report.master.peak < -5 && report.master.rms < -15 && report.master.rms > -34, id)
      assert.ok(Math.abs(report.master.first - report.master.last) < 5, id)
    }
}
