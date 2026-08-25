// Supabase Edge Function: `ai` (Deno). Server-side AI proxy (§63).
//
// ALL model calls happen here so the provider API key never reaches the client.
// The key is read from function secrets (set via `supabase secrets set`), NEVER
// from EXPO_PUBLIC_* vars.
//
// Deploy:  supabase functions deploy ai
// Secrets: supabase secrets set OPENAI_API_KEY=...   (or ANTHROPIC_API_KEY=...)
//
// Request body: { useCase: 'generate_workout' | 'meal_plan' | 'explain', input: unknown }

// deno-lint-ignore-file no-explicit-any
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  try {
    // Require a valid authenticated session — never trust the client blindly
    // (§35). This keeps anonymous callers from burning the AI quota.
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Não autorizado' }, 401);
    const clientKey = Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? '';
    const asUser = createClient(Deno.env.get('SUPABASE_URL')!, clientKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: authData, error: authErr } = await asUser.auth.getUser();
    if (authErr || !authData.user) return json({ error: 'Sessão inválida' }, 401);

    const provider = Deno.env.get('AI_PROVIDER') ?? 'openai';
    const openaiKey = Deno.env.get('OPENAI_API_KEY');
    const anthropicKey = Deno.env.get('ANTHROPIC_API_KEY');

    const { useCase, input } = await req.json();

    const system =
      'Você é um assistente de treino e nutrição. Produza sugestões seguras e ' +
      'educativas. Nunca faça diagnóstico médico. Responda em JSON estruturado.';
    const prompt = buildPrompt(useCase, input);

    let text: string;
    if (provider === 'anthropic') {
      if (!anthropicKey) return json({ error: 'ANTHROPIC_API_KEY não configurada' }, 501);
      text = await callAnthropic(anthropicKey, system, prompt);
    } else {
      if (!openaiKey) return json({ error: 'OPENAI_API_KEY não configurada' }, 501);
      text = await callOpenAI(openaiKey, system, prompt);
    }

    return json({ ok: true, result: text });
  } catch (e) {
    return json({ error: String((e as any)?.message ?? e) }, 500);
  }
});

function buildPrompt(useCase: string, input: unknown): string {
  return `Caso de uso: ${useCase}\nDados do usuário: ${JSON.stringify(input)}`;
}

async function callOpenAI(key: string, system: string, prompt: string): Promise<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
      temperature: 0.4,
    }),
  });
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? '';
}

async function callAnthropic(key: string, system: string, prompt: string): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: 'claude-sonnet-5',
      max_tokens: 1024,
      system,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  const data = await res.json();
  return data.content?.[0]?.text ?? '';
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}
