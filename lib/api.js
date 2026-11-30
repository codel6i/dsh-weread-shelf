import { askShelf } from './assistant.js'

const PREFIX = '/api/weread'

function sendJson(res, status, value) {
  const body = JSON.stringify(value)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Length', Buffer.byteLength(body))
  res.end(body)
}

async function readJson(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 1_000_000) throw new Error('request body too large')
    chunks.push(chunk)
  }
  if (chunks.length === 0) return {}
  const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  return parsed && typeof parsed === 'object' ? parsed : {}
}

function failure(res, error, status = 500) {
  const message = error instanceof Error ? error.message : String(error)
  const code = /API Key 未配置/.test(message) ? 'key_missing' : 'weread_error'
  sendJson(res, status, { ok: false, error: { code, message } })
}

/** Register the local UI API for the shelf page. */
export function registerApi(ctx, { client, llm, selection, version }) {
  const handler = async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1')
    const path = url.pathname.startsWith(`${PREFIX}/`) ? url.pathname.slice(PREFIX.length + 1) : url.pathname
    const method = (req.method ?? 'GET').toUpperCase()
    const remote = req.socket?.remoteAddress ?? ''
    if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(remote)) {
      sendJson(res, 403, { ok: false, error: { code: 'loopback_only', message: 'This local shelf only accepts loopback requests.' } })
      return
    }
    try {
      if (method === 'GET' && (path === 'health' || path === 'health/')) {
        sendJson(res, 200, { ok: true, data: { version, key: client.hasKey(), at: new Date().toISOString() } })
        return
      }
      if (method === 'GET' && (path === 'shelf' || path === 'shelf/')) {
        const refresh = url.searchParams.get('refresh') === '1'
        sendJson(res, 200, { ok: true, data: await client.shelf({ refresh }) })
        return
      }
      const bookMatch = /^book\/([^/]+)$/.exec(path)
      if (method === 'GET' && bookMatch) {
        sendJson(res, 200, { ok: true, data: await client.book(decodeURIComponent(bookMatch[1])) })
        return
      }
      if (method === 'GET' && (path === 'stats' || path === 'stats/')) {
        const mode = String(url.searchParams.get('mode') || 'monthly')
        sendJson(res, 200, { ok: true, data: { stats: await client.readStats(mode) } })
        return
      }
      if (method === 'GET' && (path === 'search' || path === 'search/')) {
        const query = String(url.searchParams.get('q') ?? '').trim()
        sendJson(res, 200, { ok: true, data: await client.search(query) })
        return
      }
      if (method === 'POST' && (path === 'ask' || path === 'ask/')) {
        const body = await readJson(req)
        const question = String(body.question ?? '').trim()
        if (!question) {
          sendJson(res, 400, { ok: false, error: { code: 'bad_request', message: 'question is required' } })
          return
        }
        const shelf = await client.shelf()
        let detail = null
        if (body.bookId) {
          try { detail = await client.book(String(body.bookId)) } catch { /* answer from shelf if detail fails */ }
        }
        const answer = await askShelf({ llm, model: selection(), shelf, detail, question })
        sendJson(res, 200, { ok: true, data: { answer, at: new Date().toISOString() } })
        return
      }
      sendJson(res, 404, { ok: false, error: { code: 'not_found', message: `unknown route ${method} ${path}` } })
    } catch (error) {
      failure(res, error)
    }
  }
  return ctx.webServer.register({ kind: 'prefix', path: PREFIX, handler })
}
