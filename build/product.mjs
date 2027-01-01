import { readFile } from 'node:fs/promises'
import { buildProduct, readProduct } from '@waterfallsuite/core/build'
import { workspace } from './workspace.mjs'

const [file, destination, ...extra] = process.argv.slice(2)
if (!file || extra.length) throw Error('Use npm run build:product -- path/to/product.json [output-directory]')
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
const { slug } = await readProduct(file)
const { index } = await buildProduct(file, { outdir: destination ?? '.cache/products/' + slug, version, alias: workspace })
console.log(index)
