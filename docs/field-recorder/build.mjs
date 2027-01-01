// Run from the repository root with Node 24. The guide is a local file
// with its own Lit host, no application bundle, network or audio device.
import { build } from 'esbuild'
import { launchChrome } from '../../tests/launch-chrome.mjs'
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const dir = 'docs/field-recorder'
const out = '.cache/microphones'
const read = (name) => readFile(dir + '/' + name, 'utf8')
const options = {
  bundle: true,
  write: false,
  target: 'es2022',
  minify: true,
  metafile: true,
  loader: {
    '.webp': 'dataurl',
    '.svg': 'dataurl',
    '.woff2': 'dataurl',
    '.png': 'dataurl',
    '.wgsl': 'text',
    '.bin': 'binary',
  },
  plugins: [
    {
      name: 'guide',
      setup(b) {
        b.onLoad({ filter: /\.css$/ }, async ({ path }) => ({
          resolveDir: process.cwd(),
          contents:
            "import {unsafeCSS} from 'lit'; export default unsafeCSS(" +
            JSON.stringify(await readFile(path, 'utf8')) +
            ')',
        }))
      },
    },
  ],
}

if (process.argv.includes('--audit')) {
  for (const entry of [
    'audio/field/room-processor',
    'sim/field-mic-design',
    'sim/field-room',
    'ui/field-stand-map',
    'ui/field-stand-controls',
    'ui/field-pickup',
    'ui/field-transport',
    'ui/field-peaks',
    'ui/field-mic-desk',
    'ui/field-recorder',
  ]) {
    const result = await build({
      ...options,
      entryPoints: ['packages/waterfall-core/src/' + entry + '.ts'],
      format: 'esm',
    })
    const files = Object.keys(result.metafile.inputs).filter((f) => /^packages\/waterfall-core\/src\/.*\.ts$/.test(f))
    console.log(
      entry,
      files.length,
      'local TypeScript inputs',
      files.includes('packages/waterfall-core/src/sim/settings.ts') ? 'with registry' : '',
    )
  }
}
const bundle = await build({ ...options, entryPoints: [dir + '/host.js'] })
if (Object.keys(bundle.metafile.inputs).includes('packages/waterfall-core/src/sim/settings.ts'))
  throw Error('Map host pulled in the application registry')
const bars = [0, 1, 2, 3]
  .map((i) => `<div class="channel" id="ch${i}"><span></span><b></b><em class="track"><i></i></em></div>`)
  .join('')
const drawing = await read('signal-path.svg')
const html = (await read('guide.html'))
  .replace('__DRAWING__', () => drawing.replace('<svg ', '<svg class="sheet" '))
  .replace('__BARS__', () => bars)
  .replace('__CODE__', () => bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
await mkdir(out, { recursive: true })
await copyFile(dir + '/signal-path.svg', out + '/Signal-path.svg')
await writeFile(out + '/Microphones.html', html)
const browser = await launchChrome({ channel: 'chrome' })
try {
  const page = await browser.newPage({ offline: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(pathToFileURL(out + '/Microphones.html').href)
  await page.emulateMedia({ media: 'print' })
  await page.evaluate(async () => {
    await document.fonts.ready
    const map = document.querySelector('field-stand-map')
    await map.updateComplete
    if (!map.shadowRoot?.querySelector('.stand')) throw Error('Missing example')
    for (const footer of document.querySelectorAll('footer')) {
      if (footer.previousElementSibling.getBoundingClientRect().bottom > footer.getBoundingClientRect().top)
        throw Error('Print content overlaps ' + footer.innerText)
    }
  })
  if (errors.length) throw Error(errors.join('\n'))
  await page.pdf({
    path: out + '/Microphones.pdf',
    preferCSSPageSize: true,
    printBackground: true,
    tagged: true,
  })
  console.log('Wrote HTML, PDF and SVG to ' + out)
} finally {
  await browser.close()
}
