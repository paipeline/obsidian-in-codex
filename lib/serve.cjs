const http = require('node:http')
const { createRequire } = require('node:module')
const { join } = require('node:path')

const [runtime, port, notePath] = process.argv.slice(2)
const load = createRequire(join(runtime, 'src/runtime-server/server/index.js'))
const config = load('./config')
load('./system-plugins').init()
const app = load('./index').createApp(config)
const host = '127.0.0.1:' + port
const origin = 'http://' + host

function localRequest(req) {
  return req.headers.host === host
    && (!req.headers.origin || req.headers.origin === origin)
    && (req.headers['sec-fetch-site'] !== 'cross-site' || req.headers['sec-fetch-mode'] === 'navigate')
}

const server = http.createServer((req, res) => {
  if (!localRequest(req)) return res.writeHead(403).end()
  if (req.url === '/') return res.writeHead(302, { Location: notePath, 'Cache-Control': 'no-store' }).end()
  app(req, res)
})

// The renderer re-stats each changed path. Watch the copy directly so the
// server never needs filesystem permissions on its parent directories.
const { watch } = require('node:fs')
const { WebSocketServer, WebSocket } = load('ws')
const sockets = new WebSocketServer({ noServer: true })
server.on('upgrade', (req, socket, head) => {
  const url = new URL(req.url, origin)
  if (!localRequest(req) || url.pathname !== '/api/watch') return socket.destroy()
  sockets.handleUpgrade(req, socket, head, client => client.send(JSON.stringify({ type: 'ready' })))
})
let watcher
server.on('listening', () => {
  watcher = watch(config.vaultPath, { recursive: true }, (_event, file) => {
    if (!file || file.split('/').some(part => part.startsWith('.'))) return
    const message = JSON.stringify({ type: 'change', path: file })
    for (const client of sockets.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(message)
    }
  })
})
server.on('close', () => { watcher?.close(); sockets.close() })
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'Port ' + port + ' is in use. Choose another with --port.' : error.message)
  process.exitCode = 1
  process.disconnect()
})
server.listen(Number(port), '127.0.0.1', () => process.send('ready'))
