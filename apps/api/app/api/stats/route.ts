import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '../../../lib/supabase';

const PatchSchema = z.object({ xp_delta: z.number().int().optional(), solved_problem: z.boolean().optional() });

export async function GET() {
    const userId = null; // In App Router you'd extract auth; stubbed for now
    if (!userId) return NextResponse.json({ data: null, error: 'Not authenticated' }, { status: 401 });
}

export async function PATCH(req: Request) {
    const body = await req.json().catch(() => ({}));
    const parsed = PatchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ data: null, error: 'Invalid body' }, { status: 400 });
    const { xp_delta = 0, solved_problem } = parsed.data;
    const userId = null;
    if (!userId) return NextResponse.json({ data: null, error: 'Not authenticated' }, { status: 401 });
    try {
        const { data } = await supabaseAdmin.from('user_stats').select('*').eq('user_id', userId).single();
        if (!data) {
            await supabaseAdmin.from('user_stats').insert({ user_id: userId, total_xp: xp_delta });
            return NextResponse.json({ data: { total_xp: xp_delta }, error: null });
        }
        const newXp = (data.total_xp || 0) + xp_delta;
        await supabaseAdmin.from('user_stats').update({ total_xp: newXp }).eq('user_id', userId);
        return NextResponse.json({ data: { total_xp: newXp }, error: null });
    } catch (e) {
        return NextResponse.json({ data: null, error: 'Update failed' }, { status: 500 });
    }
}
