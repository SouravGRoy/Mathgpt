import { NextResponse } from 'next/server';
import { z } from 'zod';
import { estimateTokensFromChars } from '../../../../../apps/api/lib/token-counter';
import { extractProfileFromExchange } from '../../../../../apps/api/lib/profile-extractor';
import { supabaseAdmin } from '../../../../../apps/api/lib/supabase';
import { log } from '../../../../../apps/api/lib/logger';

const MessageSchema = z.object({ role: z.enum(['system', 'user', 'assistant', 'tool']), content: z.string(), metadata: z.record(z.unknown()).optional() });
const BodySchema = z.object({ conversationId: z.string().optional(), messages: z.array(MessageSchema) });

type ApiResp<T> = { data: T | null; error: string | null };

async function callAnthropic(messages: { role: string; content: string }[]) {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) throw new Error('No Anthropic key');
    const prompt = messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n');
    const res = await fetch('https://api.anthropic.com/v1/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': key },
        body: JSON.stringify({ model: 'claude-sonnet-4-20250514', prompt, max_tokens: 800 })
    });
    if (!res.ok) throw new Error('Anthropic error');
    const data = await res.json();
    // data.completion or data.text
    const text = data?.completion || data?.text || '';
    const usage = data?.usage || null;
    return { text, usage };
}

async function callOpenRouter(messages: { role: string; content: string }[]) {
    const key = process.env.OPENROUTER_API_KEY;
    if (!key) throw new Error('No OpenRouter key');
    const model = process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini';
    const res = await fetch('https://api.openrouter.ai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({ model, messages })
    });
    if (!res.ok) {
        const t = await res.text();
        throw new Error(`OpenRouter error: ${t}`);
    }
    const j = await res.json();
    const text = j?.choices?.[0]?.message?.content || '';
    return { text, usage: j?.usage || null };
}

export async function POST(req: Request) {
    const body = await req.json().catch(() => ({}));
    const parsed = BodySchema.safeParse(body);
    if (!parsed.success) return NextResponse.json<ApiResp<null>>({ data: null, error: 'Invalid request' }, { status: 400 });

    const { conversationId, messages } = parsed.data;

    // estimate tokens
    const chars = messages.map(m => m.content.length).reduce((a, b) => a + b, 0);
    const estimated = estimateTokensFromChars(chars);

    // Summarise old messages if too big (simple heuristic)
    if (estimated > 6000 && conversationId) {
        try {
            // Fetch conversation messages from Supabase and create a short summary using Claude/Anthropic
            const { data } = await supabaseAdmin.from('conversations').select('messages').eq('id', conversationId).single();
            const oldText = JSON.stringify(data?.messages || '').slice(0, 10000);
            const summ = await callAnthropic([{ role: 'system', content: 'Summarise this math tutoring session preserving LaTeX' }, { role: 'user', content: oldText }]);
            // upsert summary_text
            await supabaseAdmin.from('conversations').update({ summary_text: summ.text }).eq('id', conversationId);
        } catch (e) {
            log.warn('Summarisation failed', e);
        }
    }

    // Build system prompt with session_profile if available
    let sessionProfileXml = '';
    if (conversationId) {
        try {
            const { data } = await supabaseAdmin.from('conversations').select('session_profile').eq('id', conversationId).single();
            const profile = data?.session_profile || {};
            const level = profile.level || 'beginner';
            const topics = (profile.topics || []).join(',');
            const misconceptions = (profile.misconceptions || []).join(',');
            sessionProfileXml = `<student_profile>\n  <level>${level}</level>\n  <topics>${topics}</topics>\n  <misconceptions>${misconceptions}</misconceptions>\n</student_profile>`;
        } catch (e) {
            // ignore
        }
    }

    const systemPrompt = `You are an expert math tutor. Provide step-by-step reasoning in LaTeX, never skip steps. Adapt to student level. Use Socratic questions when stuck.\n${sessionProfileXml}`;

    // detect tool calls and run them inline
    const augmentedMessages: { role: string; content: string }[] = [{ role: 'system', content: systemPrompt }, ...messages.map(m => ({ role: m.role, content: m.content }))];

    // If any message includes a tool invocation marker like [tool:calculate]{...}, handle it
    for (let i = 0; i < augmentedMessages.length; i++) {
        const msg = augmentedMessages[i];
        const match = msg.content.match(/\[tool:calculate\]\((.*?)\)/);
        if (match) {
            try {
                const payload = JSON.parse(match[1]);
                const r = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL || ''}/api/tools/calculate`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ expression: payload.expression })
                });
                const jr = await r.json();
                const result = jr?.data?.result ?? jr?.error ?? 'error';
                // inject tool result as assistant message
                augmentedMessages.splice(i + 1, 0, { role: 'assistant', content: `__tool_result__: ${result}` });
                i++;
            } catch (e) {
                log.warn('Tool call failed', e);
            }
        }
    }

    // Call Anthropic if available, else OpenRouter
    try {
        let resp;
        if (process.env.ANTHROPIC_API_KEY) {
            resp = await callAnthropic(augmentedMessages);
        } else {
            resp = await callOpenRouter(augmentedMessages);
        }

        // after assistant response, run profile extractor asynchronously
        (async () => {
            try {
                const profile = await extractProfileFromExchange(resp.text);
                if (profile && conversationId) {
                    // merge into session_profile
                    const { data: conv } = await supabaseAdmin.from('conversations').select('session_profile').eq('id', conversationId).single();
                    const existing = conv?.session_profile || {};
                    const merged = {
                        topics: Array.from(new Set([...(existing.topics || []), ...(profile.topics || [])])),
                        misconceptions: Array.from(new Set([...(existing.misconceptions || []), ...(profile.misconceptions || [])])),
                        level: profile.level || existing.level || 'beginner'
                    };
                    await supabaseAdmin.from('conversations').update({ session_profile: merged }).eq('id', conversationId);
                }
            } catch (e) {
                log.warn('Profile extraction failed', e);
            }
        })();

        return NextResponse.json<ApiResp<{ text: string }>>({ data: { text: resp.text }, error: null });
    } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : 'Unknown error';
        return NextResponse.json<ApiResp<null>>({ data: null, error: msg }, { status: 500 });
    }
}
