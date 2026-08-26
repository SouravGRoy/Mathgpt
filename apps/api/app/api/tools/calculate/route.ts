import { NextResponse } from 'next/server';
import { z } from 'zod';
import { evaluate } from 'mathjs';

const BodySchema = z.object({ expression: z.string().min(1) });

export async function POST(req: Request) {
    const json = await req.json().catch(() => ({}));
    const parse = BodySchema.safeParse(json);
    if (!parse.success) {
        return NextResponse.json({ data: null, error: 'Invalid input' }, { status: 400 });
    }

    const { expression } = parse.data;
    try {
        // Evaluate safely with mathjs
        const res = evaluate(expression);
        return NextResponse.json({ data: { result: String(res) }, error: null });
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Evaluation error';
        return NextResponse.json({ data: null, error: msg }, { status: 400 });
    }
}
