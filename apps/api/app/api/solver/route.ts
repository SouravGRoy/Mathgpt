import { NextResponse } from 'next/server';
import { z } from 'zod';

const BodySchema = z.object({ expression: z.string().min(1), mode: z.enum(['simplify', 'integrate', 'differentiate', 'solve', 'verify']).default('verify') });

export async function POST(req: Request) {
    const json = await req.json().catch(() => ({}));
    const parsed = BodySchema.safeParse(json);
    if (!parsed.success) return NextResponse.json({ data: null, error: 'Invalid body' }, { status: 400 });

    const solverUrl = process.env.SOLVER_URL || 'http://localhost:8001';
    try {
        const r = await fetch(`${solverUrl}/solve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(parsed.data)
        });
        const data = await r.json();
        return NextResponse.json({ data, error: null });
    } catch (e) {
        return NextResponse.json({ data: null, error: 'Solver proxy failed' }, { status: 500 });
    }
}
