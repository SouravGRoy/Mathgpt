import { useEffect, useState } from 'react';

type Stats = {
    total_xp: number;
    current_streak: number;
};

export function useStats() {
    const [stats, setStats] = useState<Stats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const r = await fetch("/api/stats");
                const j = await r.json();
                if (mounted) setStats(j.data || null);
            } catch (e: any) {
                setError(e?.message || 'Failed');
            } finally { if (mounted) setLoading(false); }
        })();
        return () => { mounted = false; };
    }, []);

    return { stats, loading, error } as const;
}
