import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

test('reading copy supports nested notes and file events without touching the source', { timeout: 120000 }, async t => {
  const source = mkdtempSync(join(tmpdir(), 'reader-fixture-'))
  t.after(() => rmSync(source, { recursive: true, force: true }))
  const note = '手记/选片 #08.md'
  mkdirSync(join(source, '手记'))
  mkdirSync(join(source, '.obsidian'))
  writeFileSync(join(source, '.obsidian/private.md'), 'private')
  writeFileSync(join(source, note), '# Original')
  symlinkSync(join(source, note), join(source, 'alias.md'))

  const portProbe = createServer().listen(0, '127.0.0.1')
  await once(portProbe, 'listening')
  const { port } = portProbe.address()
  await new Promise(resolve => portProbe.close(resolve))

  const child = spawn(process.execPath, ['start.mjs', '--vault', source, '--note', note, '--port', String(port)],
    { cwd: new URL('../', import.meta.url), stdio: ['ignore', 'pipe', 'inherit'] })
  const exited = once(child, 'exit')
  t.after(() => { if (child.exitCode === null) child.kill('SIGTERM') })
  let output = ''
  for await (const chunk of child.stdout) {
    output += chunk
    if (output.includes('Press Ctrl-C')) break
  }
  assert.match(output, /1 notes? in a temporary reading copy/)
  const origin = 'http://127.0.0.1:' + port
  const root = await fetch(origin, { redirect: 'manual' })
  assert.equal(root.status, 302)
  assert.ok(decodeURIComponent(root.headers.get('location')).endsWith('/' + note))
  const registry = await (await fetch(origin + '/api/vaults/list')).json()
  const [[id, { path: copy }]] = Object.entries(registry)
  assert.notEqual(copy, source)
  assert.equal(existsSync(join(copy, 'alias.md')), false)
  assert.equal(existsSync(join(copy, '.obsidian/private.md')), false)

  const ws = new WebSocket(origin.replace('http:', 'ws:') + '/api/watch?vault=' + id)
  const signal = AbortSignal.timeout(8000)
  const [ready] = await once(ws, 'message', { signal })
  assert.equal(JSON.parse(ready.data).type, 'ready')
  const changed = once(ws, 'message', { signal })
  writeFileSync(join(copy, note), '# Copy')
  assert.equal(JSON.parse((await changed)[0].data).path, note)
  assert.equal(readFileSync(join(source, note), 'utf8'), '# Original')
  assert.equal((await fetch(origin + '/api/vaults/list', { signal })).status, 200)
  ws.close()
  child.kill('SIGTERM')
  await exited
  assert.equal(existsSync(dirname(copy)), false)
})
