/** Minimal wrapper around the DSH streaming LLM service. */
export async function completeText({ llm, model, system, prompt, maxTokens = 900, timeoutMs = 60_000 }) {
  let output = ''
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error('shelf assistant timeout')), timeoutMs)
  try {
    const stream = llm.stream({
      provider: model.provider,
      model: model.model,
      ...(model.reasoningEffort === undefined ? {} : { reasoningEffort: model.reasoningEffort }),
      system,
      messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
      maxTokens: Math.max(200, Math.min(Number(maxTokens) || 900, 2400)),
      signal: controller.signal,
    })
    for await (const chunk of stream) {
      if (chunk.type === 'text-delta') output += chunk.text
      else if (chunk.type === 'finish' && chunk.reason?.kind === 'error') {
        throw new Error(`模型调用失败：${chunk.reason.failure?.message ?? 'unknown error'}`)
      } else if (chunk.type === 'finish' && chunk.reason?.kind === 'aborted') {
        throw new Error('模型调用被中止')
      }
    }
  } finally {
    clearTimeout(timer)
  }
  if (output.trim().length === 0) throw new Error('模型返回为空')
  return output.trim()
}
