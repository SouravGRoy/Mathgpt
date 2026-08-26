// Use a broadly available model by default so the API keeps working even
// if the OpenRouter account does not have access to free Llama endpoints.
const DEFAULT_MODEL = "openai/gpt-4o-mini";

function readFirstEnv(names: string[]): string | undefined {
    for (const name of names) {
        const value = process.env[name]?.trim();
        if (value) {
            return value;
        }
    }
    return undefined;
}

function requiredEnv(names: string[], hint?: string): string {
    const value = readFirstEnv(names);
    if (!value) {
        const fallbackHint = hint ? ` ${hint}` : "";
        throw new Error(
            `Missing environment variable: ${names.join(" or ")}.${fallbackHint}`
        );
    }
    return value;
}

export const env = {
    getSupabaseUrl: () =>
        requiredEnv(["SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"]),
    getSupabaseServiceRoleKey: () =>
        requiredEnv(["SUPABASE_SERVICE_ROLE_KEY"]),
    getOpenRouterApiKey: () => requiredEnv(["OPENROUTER_API_KEY"]),
    getOpenRouterModel: () => process.env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL,
    getExpoAccessToken: () => process.env.EXPO_ACCESS_TOKEN?.trim() || null,
};

export { DEFAULT_MODEL };