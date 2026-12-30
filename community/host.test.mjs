import assert from 'node:assert/strict'
import { test } from 'node:test'
import { communityPages } from '../build/community.mjs'

const html = '<head><meta name="app-version" content="1.26.0"></head><body>Waterfall</body>'
const config = {
  WATERFALL_COMMUNITY_API: 'https://community.example.workers.dev/v1',
  WATERFALL_TURNSTILE_SITEKEY: 'unit_public-key',
}

test('ordinary builds leave both editions unchanged even with Worker settings present', () => {
  for (const env of [{}, { TURNSTILE_SECRET: 'private' }, { WATERFALL_COMMUNITY_API: '', WATERFALL_TURNSTILE_SITEKEY: '' }]) {
    assert.deepEqual(communityPages(html, env), { hostedHTML: html, standaloneHTML: html })
  }
})

test('only the hosted simulator gets the two public settings without loading a script', () => {
  for (const api of ['/v1', config.WATERFALL_COMMUNITY_API]) {
    const { hostedHTML, standaloneHTML } = communityPages(html, {
      ...config, WATERFALL_COMMUNITY_API: api + '/', TURNSTILE_SECRET: 'private',
    })
    assert.equal(standaloneHTML, html)
    assert.equal(hostedHTML, html.replace('</head>', `<meta name="waterfall-community" content="${api}">` +
      '<meta name="waterfall-turnstile" content="unit_public-key"></head>'))
    assert.throws(() => communityPages(hostedHTML, {}), /hard-coded/)
  }
  assert.throws(() => communityPages('<body>Waterfall</body>', config), /page head/)
})

test('partial or unsafe hosted configuration fails without printing its values', () => {
  const invalid = (name, values) => {
    for (const value of values) {
      assert.throws(() => communityPages(html, { ...config, [name]: value }), error =>
        error.message.includes(name) && !error.message.includes('private'))
    }
  }
  invalid('WATERFALL_COMMUNITY_API', [
    '', 'http://site.example/v1', '//site.example/v1', 'https://site.example/v2', 'https://site.example/v1//',
    'https://user:private@site.example/v1', '/v1?token=private', '/v1#private', '/v1"><script>private</script>',
  ])
  invalid('WATERFALL_TURNSTILE_SITEKEY', ['', 'private'.repeat(5), 'private\n', 'private&quot;', '"><script>private</script>'])
})
