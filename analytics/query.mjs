import { execFileSync } from 'node:child_process'

// For private local reports only. No credentials enter the Worker or the app.
export function analyticsQuery() {
  const cli = (...args) => execFileSync('wrangler', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim()
  const { accounts } = JSON.parse(cli('whoami', '--json'))
  const id = process.env.CLOUDFLARE_ACCOUNT_ID ?? (accounts.length === 1 ? accounts[0].id : '')
  if (!id || !accounts.some(account => account.id === id)) throw Error('Select the account using CLOUDFLARE_ACCOUNT_ID')
  const url = 'https://api.cloudflare.com/client/v4/accounts/' + id + '/analytics_engine/sql'
  return async body => {
    const response = await fetch(url, {
      method: 'POST', body, redirect: 'error',
      headers: { Authorization: 'Bearer ' + cli('auth', 'token') },
    })
    if (!response.ok) throw Error('Cloudflare SQL returned ' + response.status)
    return (await response.json()).data
  }
}
