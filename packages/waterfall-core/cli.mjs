#!/usr/bin/env node
import { buildProduct } from './build.mjs'

const [file, outdir, ...extra] = process.argv.slice(2)
if (!file || !outdir || extra.length) throw Error('Use waterfall-core path/to/product.json output-directory')
const { index } = await buildProduct(file, { outdir })
console.log(index)
