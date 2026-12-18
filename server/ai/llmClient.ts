import { getInternalSettings } from '../db.ts';

export interface LlmCallOptions {
  systemPrompt: string;
  userPrompt: string;
  expectJson?: boolean;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface LlmResult {
  text: string;
  providerUsed: 'gemini' | 'openai';
  modelUsed: string;
}

export async function callConfiguredLlm(options: LlmCallOptions): Promise<LlmResult | null> {
  const settings = getInternalSettings();
  if (settings.effectiveMode === 'demo') {
    return null;
  }

  if (settings.effectiveMode === 'gemini' && settings.geminiApiKey) {
    const model = settings.model || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.geminiApiKey)}`;

    const body: Record<string, unknown> = {
      systemInstruction: {
        parts: [{ text: options.systemPrompt }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: options.userPrompt }],
        },
      ],
      generationConfig: {
        temperature: options.temperature ?? 0.8,
        maxOutputTokens: options.maxOutputTokens ?? 8192,
        ...(options.expectJson ? { responseMimeType: 'application/json' } : {}),
      },
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 260)}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim() || '';

    if (!text) {
      throw new Error('Gemini API returned an empty response.');
    }

    return { text, providerUsed: 'gemini', modelUsed: model };
  }

  if (settings.effectiveMode === 'openai' && settings.openaiApiKey) {
    const baseUrl = (settings.openaiBaseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const model = settings.model || 'gpt-4o-mini';

    const body: Record<string, unknown> = {
      model,
      temperature: options.temperature ?? 0.8,
      messages: [
        { role: 'system', content: options.systemPrompt },
        { role: 'user', content: options.userPrompt },
      ],
      ...(options.expectJson ? { response_format: { type: 'json_object' } } : {}),
    };

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.openaiApiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`OpenAI-compatible API error (${res.status}): ${errText.slice(0, 260)}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim() || '';
    if (!text) {
      throw new Error('AI API returned an empty response.');
    }

    return { text, providerUsed: 'openai', modelUsed: model };
  }

  return null;
}

export function extractJson<T>(rawText: string): T {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const firstBrace = candidate.indexOf('{');
    const firstBracket = candidate.indexOf('[');
    const start =
      firstBrace === -1
        ? firstBracket
        : firstBracket === -1
          ? firstBrace
          : Math.min(firstBrace, firstBracket);
    if (start >= 0) {
      const sliced = candidate.slice(start);
      return JSON.parse(sliced) as T;
    }
    throw new Error('Could not parse structured JSON from AI response.');
  }
}

export async function testAiConnection(): Promise<{
  ok: boolean;
  mode: 'demo' | 'gemini' | 'openai';
  message: string;
}> {
  const settings = getInternalSettings();
  if (settings.effectiveMode === 'demo') {
    return {
      ok: true,
      mode: 'demo',
      message:
        'Demonstration Mode is active. Configure a Gemini or OpenAI API key to verify a live AI connection.',
    };
  }

  const res = await callConfiguredLlm({
    systemPrompt: 'You are a concise health-check assistant.',
    userPrompt: 'Reply with exact JSON: {"status":"ok","studio":"Toony Express"}',
    expectJson: true,
    temperature: 0,
    maxOutputTokens: 120,
  });

  if (!res) {
    return {
      ok: true,
      mode: 'demo',
      message: 'Fell back to Demonstration Mode because no API key is configured.',
    };
  }

  return {
    ok: true,
    mode: res.providerUsed,
    message: `Connected successfully to ${res.providerUsed.toUpperCase()} (${res.modelUsed}).`,
  };
}
