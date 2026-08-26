import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';

export function useOffline() {
    const [isOnline, setIsOnline] = useState<boolean>(true);
    const [pendingCount, setPendingCount] = useState<number>(0);

    useEffect(() => {
        const unsub = NetInfo.addEventListener(state => {
            setIsOnline(Boolean(state.isConnected && state.isInternetReachable));
        });
        // pendingCount would be loaded from local DB — stubbed to 0
        setPendingCount(0);
        return () => unsub();
    }, []);

    return { isOnline, pendingCount } as const;
}
