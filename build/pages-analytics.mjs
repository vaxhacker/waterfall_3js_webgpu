import { readFile, writeFile } from 'node:fs/promises'
import { installAnalytics } from './analytics-client.mjs'
import { join } from 'node:path'

// Run only on the Pages staging directory, after copying the release files.
const [directory, ...extra] = process.argv.slice(2)
if (!directory || extra.length) throw Error('Usage: node build/pages-analytics.mjs <pages-directory>')
const token = process.env.CLOUDFLARE_ANALYTICS_TOKEN
if (!token || !/^[a-f0-9]{32}$/i.test(token)) throw Error('Expected a 32-digit hexadecimal CLOUDFLARE_ANALYTICS_TOKEN')
const cname = await readFile(join(directory, 'CNAME'), 'utf8')
if (cname.trim() !== 'thewaterfall.co') throw Error('Expected thewaterfall.co in the Pages CNAME')

const path = join(directory, 'index.html')
const html = await readFile(path, 'utf8')
if (!html.includes('name="cascade-version"') || !html.includes('</body>')) throw Error('Expected a built WaterfallSim page')
if (html.includes('data-cf-beacon') || html.includes('static.cloudflareinsights.com')) throw Error('Cloudflare Web Analytics already installed')

// Copies of the published page must stay quiet on localhost and other hosts.
const endpoint = process.env.WATERFALL_ANALYTICS_ENDPOINT || ''
if (endpoint && !/^https:\/\/([a-z0-9-]+\.)+(workers\.dev|thewaterfall\.co)\/event$/.test(endpoint))
  throw Error('Expected an HTTPS WaterfallSim analytics Worker endpoint')
const beacon = `<!-- Cloudflare Web Analytics -->
<script>
if (location.origin === 'https://thewaterfall.co' || location.origin === 'https://www.thewaterfall.co') {
  (${installAnalytics})(${JSON.stringify(token)}, ${JSON.stringify(endpoint)})
}
</script>
<!-- End Cloudflare Web Analytics -->`
await writeFile(path, html.replace('</body>', `${beacon}\n</body>`))
