// Build the single-file calculator from two installed, local SDK archives.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'
import { build } from 'esbuild'
import { install } from './sdk-install.mjs'
import { packSDK } from './sdk.mjs'
import { packExample } from './sdk-examples.mjs'

const output = resolve('.cache/sdk')
const source = resolve('examples/calculator')
async function consumer(folder, archives, peers, file) {
  await install(folder, archives, peers)
  await copyFile(file, join(folder, 'main.ts'))
  const { compilerOptions } = JSON.parse(await readFile('tsconfig.json', 'utf8'))
  delete compilerOptions.paths
  compilerOptions.types = []
  compilerOptions.skipLibCheck = false
  await writeFile(join(folder, 'tsconfig.json'), JSON.stringify({ compilerOptions, files: ['main.ts'] }))
  execFileSync(process.execPath, [resolve('node_modules/typescript/bin/tsc'), '-p', folder], {
    cwd: folder,
    stdio: 'inherit',
  })
}

async function checkHeadless(archives) {
  const folder = await mkdtemp(join(tmpdir(), 'calculator-headless-'))
  try {
    await consumer(folder, archives, [], resolve('tests/calculator-consumer.ts'))
    const { outputFiles, metafile } = await build({
      absWorkingDir: folder,
      entryPoints: ['main.ts'],
      bundle: true,
      write: false,
      format: 'esm',
      target: 'es2022',
      platform: 'neutral',
      metafile: true,
    })
    for (const path of Object.keys(metafile.inputs)) {
      if (path === 'main.ts') continue
      assert.match(
        path,
        /^node_modules\/(?:@calculatorsimulator\/sdk\/(?:graph|home|math|model|plot|tools)\.ts|@waterfallsim\/sdk\/dot-matrix\/frame\.js)$/,
      )
    }
    execFileSync(process.execPath, ['--input-type=module'], { cwd: folder, input: outputFiles[0].text })
    console.log('Passed isolated calculator graph and tape consumer without Lit or Babel')
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}

export async function buildCalculator(core) {
  const calculator = await packExample('calculator')
  const archives = [core, calculator]
  await checkHeadless(archives)
  const folder = await mkdtemp(join(tmpdir(), 'calculator-'))
  try {
    await consumer(folder, archives, ['lit', '@babel/parser', '@babel/types'], join(source, 'main.ts'))
    const { outputFiles, metafile } = await build({
      absWorkingDir: folder,
      entryPoints: ['main.ts'],
      bundle: true,
      write: false,
      format: 'esm',
      platform: 'browser',
      target: 'es2022',
      metafile: true,
      minify: true,
      legalComments: 'inline',
    })
    const inputs = Object.keys(metafile.inputs)
    assert.ok(inputs.every(path => path === 'main.ts' || path.startsWith('node_modules/')))
    assert.ok(inputs.includes('node_modules/@waterfallsim/sdk/dot-matrix.js'))
    assert.ok(inputs.includes('node_modules/@waterfallsim/sdk/script/runtime.js'))
    assert.ok(
      !inputs.some(path => path.includes('node_modules/three/') || path.includes('@waterfallsim/studio/')),
    )
    const html = await readFile(join(source, 'index.html'), 'utf8')
    const script = '<script type="module" src="./main.js"></script>'
    assert.ok(html.includes(script))
    const matrix = await build({
      absWorkingDir: folder,
      entryPoints: ['@waterfallsim/sdk/dot-matrix'],
      bundle: true,
      outfile: join(output, 'DotMatrix.js'),
      platform: 'browser',
      format: 'esm',
      target: 'es2022',
      minify: true,
      metafile: true,
      legalComments: 'inline',
    })
    for (const file of Object.keys(matrix.metafile.inputs)) {
      assert.match(
        file,
        /^node_modules\/(?:@waterfallsim\/sdk\/dot-matrix(?:\/frame)?\.js$|lit(?:-html|-element)?\/|@lit\/reactive-element\/)/,
      )
    }
    // An ES module host can opt in to the element without registering page automation.
    await build({
      absWorkingDir: folder,
      entryPoints: ['@calculatorsimulator/sdk/app'],
      bundle: true,
      outfile: join(output, 'CalculatorSimulator.js'),
      platform: 'browser',
      format: 'esm',
      target: 'es2022',
      minify: true,
      legalComments: 'inline',
    })
    const file = join(output, 'CalculatorSimulator.html')
    await writeFile(
      file,
      html.replace(
        script,
        () => `<script type="module">${outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`,
      ),
    )
    console.log('CalculatorSimulator', file, inputs.length, 'inputs')
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await buildCalculator(await packSDK())
