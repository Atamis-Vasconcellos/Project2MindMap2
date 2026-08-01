/**
 * Project2MindMap — Server-side AI configuration (shared by API routes)
 *
 * This module reads LLM + Tavily credentials from process.env so that API
 * keys NEVER touch the browser. The client calls /api/ai/* routes; the routes
 * use this module to decide between REAL mode (LLM/Tavily call) and DEMO mode
 * (deterministic local fallback).
 *
 * Marked `server-only` so Next.js refuses to bundle it into client code.
 * The runtime guard below is an extra safety net.
 */

import 'server-only';

if (typeof window !== 'undefined') {
  throw new Error(
    'ai-config.ts must never be imported on the client. It contains server secrets.'
  );
}

export interface AIConfig {
  /** Whether an LLM API key is configured on the server. */
  hasLLM: boolean;
  llmBaseUrl: string;
  llmModel: string;
  llmApiKey: string;
  /** Whether a Tavily API key is configured on the server. */
  hasTavily: boolean;
  tavilyApiKey: string;
}

/** Read AI configuration from process.env. */
export function getAIConfig(): AIConfig {
  const llmApiKey = process.env.LLM_API_KEY?.trim() ?? '';
  const llmBaseUrl = (
    process.env.LLM_BASE_URL?.trim() || 'https://api.openai.com/v1'
  ).replace(/\/$/, '');
  const llmModel = process.env.LLM_MODEL?.trim() || 'gpt-4o-mini';
  const tavilyApiKey = process.env.TAVILY_API_KEY?.trim() ?? '';

  return {
    hasLLM: llmApiKey.length > 0,
    llmBaseUrl,
    llmModel,
    llmApiKey,
    hasTavily: tavilyApiKey.length > 0,
    tavilyApiKey,
  };
}

/**
 * Call an OpenAI-compatible chat completions endpoint.
 * Returns the trimmed text content of the first choice, or '' if empty.
 * Throws on HTTP error.
 */
export async function callLLM(
  config: AIConfig,
  opts: {
    system: string;
    user: string;
    temperature?: number;
    maxTokens?: number;
  }
): Promise<string> {
  if (!config.hasLLM) {
    throw new Error('callLLM called without LLM_API_KEY configured');
  }
  const res = await fetch(`${config.llmBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.llmApiKey}`,
    },
    body: JSON.stringify({
      model: config.llmModel,
      messages: [
        { role: 'system', content: opts.system },
        { role: 'user', content: opts.user },
      ],
      temperature: opts.temperature ?? 0.3,
      max_tokens: opts.maxTokens ?? 400,
    }),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`LLM HTTP ${res.status}: ${t.slice(0, 160)}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() ?? '';
}
