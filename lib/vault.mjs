import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { randomBytes } from 'node:crypto'

const supported = new Set('.md .canvas .base .png .jpg .jpeg .webp .avif .gif .svg .pdf'.split(' '))

export function prepareVault(source, session, requestedNote) {
  const vault = join(session, 'vault')
  const notes = []
  function copyFolder(relative) {
    mkdirSync(join(vault, relative), { recursive: true })
    for (const entry of readdirSync(join(source, relative), { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.isSymbolicLink()) continue
      const path = join(relative, entry.name)
      if (entry.isDirectory()) {
        copyFolder(path)
      } else if (entry.isFile() && supported.has(extname(path).toLowerCase())) {
        copyFileSync(join(source, path), join(vault, path))
        if (extname(path).toLowerCase() === '.md') notes.push(path)
      }
    }
  }
  copyFolder('')
  if (!notes.length) throw new Error('The selected folder contains no Markdown notes.')
  notes.sort()
  const note = requestedNote || (notes.includes('Home.md') ? 'Home.md' : notes[0])
  if (!notes.includes(note)) throw new Error('Opening note not found in the reading copy: ' + note)
  const id = randomBytes(8).toString('hex')
  const save = (path, data) => writeFileSync(path, JSON.stringify(data))
  const config = join(vault, '.obsidian')
  mkdirSync(config)
  save(join(config, 'app.json'), { defaultViewMode: 'preview', showInlineTitle: false })
  const leaf = { id: 'reader', type: 'leaf', state: {
    type: 'markdown', state: { file: note, mode: 'preview', source: false },
    title: basename(note, extname(note)), icon: 'lucide-file-text'
  } }
  const main = { id: 'main', type: 'split', direction: 'vertical',
    children: [{ id: 'tabs', type: 'tabs', children: [leaf] }] }
  for (const filename of ['workspace.json', 'workspace-mobile.json']) {
    save(join(config, filename), { main, active: leaf.id, lastOpenFiles: [note] })
  }
  const registry = join(session, 'registry.json')
  save(registry, { [id]: { path: vault, ts: Date.now(), open: true } })
  return { vault, registry, id, note, count: notes.length }
}
