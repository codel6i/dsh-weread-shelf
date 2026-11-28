/**
 * WeRead Shelf — Host half. Wraps the WeRead Agent gateway for the dedicated
 * DSH page and exposes a small tool family to the Agent.
 */
import os from 'node:os'
import path from 'node:path'
import { WeReadClient } from './lib/weread-client.js'
import { registerApi } from './lib/api.js'
import { registerTools } from './lib/tools.js'

const VERSION = '0.4.11'

export const inject = ['webServer', 'llm', 'agentDefaultModel', 'tools']

function resolveConfig(raw) {
  const value = raw && typeof raw === 'object' ? raw : {}
  return {
    dataDir: typeof value.dataDir === 'string' ? value.dataDir.trim() : '',
    apiKey: typeof value.apiKey === 'string' ? value.apiKey.trim() : '',
    apiKeyPath: typeof value.apiKeyPath === 'string' ? value.apiKeyPath.trim() : '',
    cacheMinutes: Math.max(1, Math.min(Number(value.cacheMinutes) || 5, 60)),
  }
}

/** Mount the plugin. */
export function apply(ctx, rawConfig) {
  const config = resolveConfig(rawConfig)
  const dataDir = config.dataDir || path.join(os.homedir(), '.dsh', 'weread-shelf')
  const log = message => console.log(`[weread-shelf] ${message}`)
  const client = new WeReadClient({
    apiKey: config.apiKey,
    apiKeyPath: config.apiKeyPath || path.join(dataDir, 'api-key.txt'),
    cacheMinutes: config.cacheMinutes,
    log,
  })
  const selection = () => {
    try {
      return ctx.agentDefaultModel.currentSelection()
    } catch {
      return { provider: '', model: '', reasoningEffort: undefined }
    }
  }

  ctx.effect(() => registerApi(ctx, { client, llm: ctx.llm, selection, version: VERSION }), 'weread-shelf: http routes')
  registerTools(ctx, { client, llm: ctx.llm, selection, version: VERSION })
  log(`已就绪 · key ${client.hasKey() ? '已配置' : '未配置'}`)
}
