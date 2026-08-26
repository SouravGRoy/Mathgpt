import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

const supabase = SUPABASE_URL && SUPABASE_ANON ? createClient(SUPABASE_URL, SUPABASE_ANON) : null;

export function useSessionProfile(conversationId?: string) {
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState<boolean>(!!conversationId);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!conversationId || !supabase) return;
        let mounted = true;
        (async () => {
            setLoading(true);
            try {
                const { data, error } = await supabase.from('conversations').select('session_profile').eq('id', conversationId).single();
                if (error) throw error;
                if (mounted) setProfile(data?.session_profile || null);
            } catch (e: any) {
                setError(e?.message || 'Failed');
            } finally {
                setLoading(false);
            }
        })();
        return () => { mounted = false; };
    }, [conversationId]);

    return { profile, loading, error } as const;
}
