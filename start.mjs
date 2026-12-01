import { fork } from 'node:child_process'
import { mkdtempSync, realpathSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { prepareRuntime } from './lib/runtime.mjs'
import { prepareVault } from './lib/vault.mjs'

const project = dirname(fileURLToPath(import.meta.url))
const server = join(project, 'lib/serve.cjs')

async function start() {
  const { values } = parseArgs({ options: {
    vault: { type: 'string' }, note: { type: 'string' },
    port: { type: 'string', default: '32187' }, help: { type: 'boolean', short: 'h' }
  } })
  if (values.help) {
    console.log('node start.mjs [--vault <folder>] [--note <relative/path.md>] [--port <1–65535>]')
    return
  }
  const [major, minor] = process.versions.node.split('.').map(Number)
  if (major < 22 || (major === 22 && minor < 13)) throw new Error('Node.js 22.13 or later is required.')
  const port = Number(values.port)
  if (!/^\d+$/.test(values.port) || port < 1 || port > 65535) throw new Error('Port must be from 1 to 65535.')
  const source = realpathSync(resolve(values.vault || join(project, 'demo')))
  if (!statSync(source).isDirectory()) throw new Error('--vault must point to a folder.')
  const temp = realpathSync(tmpdir())
  const toTemp = relative(source, temp)
  if (toTemp === '' || (toTemp !== '..' && !toTemp.startsWith('..' + sep))) {
    throw new Error('Choose a vault folder that does not contain the temporary directory.')
  }
  const session = mkdtempSync(join(temp, 'obsidian-in-codex-'))
  try {
    const openingNote = values.note ?? (values.vault ? undefined : '雨后的站台.md')
    const { vault, registry, id, note, count } = prepareVault(source, session, openingNote)
    const runtime = prepareRuntime()
    const notePath = '/vault/' + id + '/' + note.split(sep).map(encodeURIComponent).join('/')
    const child = fork(server, [runtime, String(port), notePath], {
      execArgv: ['--permission', '--allow-fs-read=' + runtime, '--allow-fs-read=' + server,
        '--allow-fs-read=' + session, '--allow-fs-write=' + session],
      env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), VAULT_PATH: vault, VAULT_REGISTRY: registry },
      stdio: ['ignore', 'ignore', 'inherit', 'ipc']
    })
    const stop = () => child.kill('SIGTERM')
    process.once('SIGINT', stop)
    process.once('SIGTERM', stop)
    child.on('message', msg => {
      if (msg === 'ready') console.log('Open in the Codex browser: http://127.0.0.1:' + port + '/\n'
        + count + (count === 1 ? ' note' : ' notes') + ' in a temporary reading copy. Press Ctrl-C to stop.')
    })
    try {
      const code = await new Promise((done, fail) => {
        child.once('error', fail)
        child.once('exit', (code, signal) => done(code ?? (signal === 'SIGTERM' ? 0 : 1)))
      })
      process.exitCode = code
    } finally {
      process.off('SIGINT', stop)
      process.off('SIGTERM', stop)
    }
  } finally {
    rmSync(session, { recursive: true, force: true })
  }
}

start().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
