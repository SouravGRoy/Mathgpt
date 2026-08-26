import { API_BASE } from "./config";

const DEFAULT_TIMEOUT_MS = 30000;

export class ApiError extends Error {
    status: number;

    constructor(message: string, status: number) {
        super(message);
        this.name = "ApiError";
        this.status = status;
    }
}

async function parseErrorMessage(res: Response): Promise<string> {
    try {
        const json = await res.json();
        if (json && typeof json.error === "string") {
            return json.error;
        }
    } catch {
        // Ignore JSON parse failures and fall back to text/status.
    }

    try {
        const text = await res.text();
        if (text.trim()) {
            return text;
        }
    } catch {
        // Ignore text parse failures and fall back to status.
    }

    return `Request failed with status ${res.status}`;
}

export function toApiUrl(path: string): string {
    if (path.startsWith("http://") || path.startsWith("https://")) {
        return path;
    }
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    return `${API_BASE}${normalizedPath}`;
}

export async function requestJson<T>(
    path: string,
    init: RequestInit = {},
    timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    const headers = new Headers(init.headers || undefined);
    if (!headers.has("Content-Type") && init.body) {
        headers.set("Content-Type", "application/json");
    }

    try {
        const res = await fetch(toApiUrl(path), {
            ...init,
            signal: init.signal ?? controller.signal,
            headers,
        });

        if (!res.ok) {
            throw new ApiError(await parseErrorMessage(res), res.status);
        }

        return (await res.json()) as T;
    } catch (error: any) {
        if (error?.name === "AbortError") {
            throw new ApiError("Request timed out", 408);
        }
        throw error;
    } finally {
        clearTimeout(timeoutId);
    }
}