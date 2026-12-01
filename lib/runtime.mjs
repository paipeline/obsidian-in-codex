import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, realpathSync, renameSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const commit = 'e321e7c6b7d693a4c56ae9cf2054cf8e61188988'
const version = '1.12.7'
const remote = 'https://github.com/MusiCode1/markport.git'

export function prepareRuntime() {
  const cache = join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'obsidian-in-codex')
  mkdirSync(cache, { recursive: true, mode: 0o700 })
  // Node's permission grants must use the resolved path, including on macOS /var.
  const runtime = join(realpathSync(cache), commit + '-' + version)
  if (existsSync(runtime)) return runtime
  const stage = mkdtempSync(join(cache, 'install-'))
  try {
    const run = (bin, args, cwd = stage) => execFileSync(bin, args, { cwd, stdio: 'inherit' })
    console.log('Preparing Markport and downloading the Obsidian renderer for local use…')
    run('git', ['init', '-q'])
    run('git', ['fetch', '--quiet', '--depth=1', remote, commit])
    run('git', ['checkout', '--quiet', '--detach', commit])
    run('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], join(stage, 'src/runtime-server/server'))
    run(process.execPath, ['scripts/update-obsidian-mobile.js', '--version', version, '--no-cache'])
    try {
      renameSync(stage, runtime)
    } catch (error) {
      // A concurrent first launch can finish installing the same pinned runtime.
      if (!['EEXIST', 'ENOTEMPTY'].includes(error.code) || !existsSync(runtime)) throw error
    }
    return runtime
  } finally {
    rmSync(stage, { recursive: true, force: true })
  }
}
