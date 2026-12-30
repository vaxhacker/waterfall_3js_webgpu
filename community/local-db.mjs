// SQLite adapter for running the Worker's D1 statements entirely on loopback.
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import * as q from './queries.mjs'
export function openDatabase(filename) {
  const sql = new DatabaseSync(filename)
  function transaction(fn) {
    sql.exec('BEGIN IMMEDIATE')
    try {
      const result = fn()
      sql.exec('COMMIT')
      return result
    } catch (error) {
      sql.exec('ROLLBACK')
      throw error
    }
  }
  try {
    sql.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000')
    transaction(() => {
      const version = sql.prepare('PRAGMA user_version').get().user_version
      const migrations = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
        .split(/^-- Migration \d+\r?$/m)
      if (version < 0 || version > migrations.length) throw Error('Unsupported community database version')
      if (version < migrations.length) {
        for (const migration of migrations.slice(version)) sql.exec(migration)
        sql.exec('PRAGMA user_version=' + migrations.length)
      }
      const now = Date.now()
      sql.prepare(q.expireReceipts).run(now - 86400000)
    })
  } catch (error) {
    sql.close()
    throw error
  }
  const prepare = text => {
    const statement = sql.prepare(text)
    const bind = (...args) => {
      const run = () => ({ results: [], meta: statement.run(...args) })
      const all = () => ({ results: statement.all(...args) })
      return { bind, run, all, first: () => statement.get(...args) ?? null,
        execute: () => statement.columns().length ? all() : run() }
    }
    return bind()
  }
  return {
    prepare,
    batch: (statements) => transaction(() => statements.map(s => s.execute())),
    close: () => sql.close(),
  }
}
