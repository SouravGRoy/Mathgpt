import { useState, useEffect } from "react";

/**
 * Hook to get the user's public IP address.
 * Used as the user identifier throughout the app.
 */
export function useUserIp() {
  const [userIp, setUserIp] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function fetchIp() {
      try {
        const res = await fetch("https://api.ipify.org?format=json");
        const data = await res.json();
        if (!cancelled) {
          setUserIp(data.ip);
        }
      } catch (error) {
        console.error("Failed to fetch IP:", error);
        // Fallback to a placeholder if IP fetch fails
        if (!cancelled) {
          setUserIp("unknown-" + Date.now());
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchIp();
    return () => {
      cancelled = true;
    };
  }, []);

  return { userIp, loading };
}
