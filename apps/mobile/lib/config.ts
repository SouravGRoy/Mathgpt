import Constants from "expo-constants";

interface AppExtraConfig {
    apiBaseUrl?: string;
}

function normalizeBaseUrl(value: string): string {
    return value.trim().replace(/\/+$/, "");
}

function readConfigBaseUrl(): string | null {
    const fromEnv = process.env.EXPO_PUBLIC_API_BASE_URL;
    if (typeof fromEnv === "string" && fromEnv.trim()) {
        return normalizeBaseUrl(fromEnv);
    }

    const extra = Constants.expoConfig?.extra as AppExtraConfig | undefined;
    if (extra?.apiBaseUrl && extra.apiBaseUrl.trim()) {
        return normalizeBaseUrl(extra.apiBaseUrl);
    }

    return null;
}

// Get network IP for local development - defaults to 192.168.10.243 (your machine)
// Update this if your machine's IP address changes
const fallbackBaseUrl = __DEV__
    ? "http://192.168.10.244:3000"
    : "https://your-production-url.vercel.app";

export const API_BASE = readConfigBaseUrl() ?? fallbackBaseUrl;