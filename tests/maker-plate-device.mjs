import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

/** The maker's plate in a page of its own: the name from brand.json, the seal
 * alone when narrow, one accessible name and no hit area. */
export async function checkMakerPlate(context, picture) {
  const { company } = JSON.parse(await readFile('packages/waterfall-core/src/brand.json', 'utf8'))
  const { outputFiles } = await build({
    entryPoints: ['packages/waterfall-core/src/ui/maker-plate.ts'], bundle: true, write: false, format: 'iife', target: 'es2022', plugins: [litStyles],
  })
  const page = await context.newPage()
  try {
    await page.setContent(`<body style="margin:12px;background:#1c1822">${[220, 150, 40].map(width => `<p style="width:${width}px"><maker-plate></maker-plate></p>`).join('')}
      <p style="width:220px"><maker-plate style="--maker-size:20px"></maker-plate></p>`)
    await page.addScriptTag({ content: outputFiles[0].text })
    const plates = await page.locator('maker-plate').evaluateAll(async all => {
      await Promise.all(all.map(el => el.updateComplete))
      return all.map(el => {
        const name = el.shadowRoot.querySelector('span'), seal = el.shadowRoot.querySelector('company-seal'), host = el.getBoundingClientRect()
        const box = name.getBoundingClientRect()
        return { name: box.width ? name.textContent : '', seal: seal.getBoundingClientRect().width, inside: el.shadowRoot.querySelector('.plate').getBoundingClientRect().right <= host.right + 1, pointer: getComputedStyle(el).pointerEvents }
      })
    })
    assert.deepEqual(plates.map(p => p.name), [company, '', '', ''])
    assert.ok(plates.every(p => p.seal > 25 && p.inside && p.pointer === 'none'), JSON.stringify(plates))
    assert.equal(await page.getByRole('img', { name: company, exact: true }).count(), plates.length)
    if (picture) await page.screenshot({ path: picture, clip: { x: 0, y: 0, width: 260, height: 240 } })
  } finally { await page.close() }
  console.log('Maker plate name, narrow seal, label and pointer passed')
}

if (process.argv[1]?.endsWith('maker-plate-device.mjs')) {
  const { launchChrome } = await import('./launch-chrome.mjs')
  const browser = await launchChrome({ channel: 'chrome', headless: true })
  try { await checkMakerPlate(await browser.newContext({ deviceScaleFactor: 2 }), process.argv[2]) } finally { await browser.close() }
}
