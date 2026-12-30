// Accept only the Worker's /v1 route, on this origin or an HTTPS hostname.
// The two allowlists exclude HTML delimiters, URL credentials, queries and fragments.
const endpoint = /^(?:https:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63})?\/v1\/?$/
const publicKey = /^[\w-]{1,32}$/

export function communityPages(html, { WATERFALL_COMMUNITY_API: api = '', WATERFALL_TURNSTILE_SITEKEY: sitekey = '' }) {
  if (!html.includes('</head>') || /name=["']waterfall-(?:community|turnstile)["']/i.test(html))
    throw Error('Expected a page head without hard-coded community settings')
  if (!api && !sitekey) return { hostedHTML: html, standaloneHTML: html }
  if (!endpoint.test(api)) throw Error('Expected WATERFALL_COMMUNITY_API to be /v1 or an HTTPS endpoint ending in /v1')
  if (!publicKey.test(sitekey)) throw Error('Expected a public WATERFALL_TURNSTILE_SITEKEY')
  const tags = `<meta name="waterfall-community" content="${api.replace(/\/$/, '')}">` +
    `<meta name="waterfall-turnstile" content="${sitekey}">`
  return { hostedHTML: html.replace('</head>', tags + '</head>'), standaloneHTML: html }
}
