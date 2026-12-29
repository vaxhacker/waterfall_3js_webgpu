// Build the single-file calculator from two installed, local SDK archives.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build } from 'esbuild'
import { install } from './sdk-install.mjs'
import { packSDK } from './sdk.mjs'
import { packExample } from './sdk-examples.mjs'

const output = resolve('.cache/sdk')
const source = resolve('examples/calculator')
const core = await packSDK()
const calculator = await packExample('calculator')
const folder = await mkdtemp(join(tmpdir(), 'calculator-'))
try {
  await install(folder, [core, calculator], ['lit', '@babel/parser', '@babel/types'])
  await copyFile(join(source, 'main.ts'), join(folder, 'main.ts'))
  const { compilerOptions } = JSON.parse(await readFile('tsconfig.json', 'utf8'))
  delete compilerOptions.paths
  compilerOptions.types = []
  await writeFile(join(folder, 'tsconfig.json'), JSON.stringify({ compilerOptions, files: ['main.ts'] }))
  execFileSync(process.execPath, [resolve('node_modules/typescript/bin/tsc'), '-p', folder], {
    cwd: folder,
    stdio: 'inherit',
  })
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
