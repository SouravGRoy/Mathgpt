import fetch from 'node-fetch';

export type SessionProfile = {
    topics: string[];
    misconceptions: string[];
    level: 'beginner' | 'intermediate' | 'advanced';
};

export async function extractProfileFromExchange(text: string): Promise<SessionProfile | null> {
    const anthropicKey = process.env.ANTHROPIC_API_KEY;
    if (!anthropicKey) return null;

    const prompt = `Extract from this exchange — return JSON only, no prose: { topics: string[], misconceptions: string[], level: 'beginner'|'intermediate'|'advanced' }\n\nExchange:\n${text}`;

    try {
        const res = await fetch('https://api.anthropic.com/v1/complete', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': anthropicKey
            },
            body: JSON.stringify({
                model: 'claude-sonnet-4-20250514',
                prompt,
                max_tokens: 200
            })
        });
        if (!res.ok) return null;
        const data = await res.json();
        const raw = (data?.completion || data?.text || '') as string;
        // Try to find JSON in the completion
        const firstBrace = raw.indexOf('{');
        const lastBrace = raw.lastIndexOf('}');
        if (firstBrace === -1 || lastBrace === -1) return null;
        const jsonStr = raw.slice(firstBrace, lastBrace + 1);
        const parsed = JSON.parse(jsonStr) as Partial<SessionProfile>;
        return {
            topics: parsed.topics || [],
            misconceptions: parsed.misconceptions || [],
            level: parsed.level || 'beginner'
        };
    } catch (e) {
        return null;
    }
}
