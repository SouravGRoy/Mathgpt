import type { NextApiResponse } from "next";

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface StringOptions {
    minLength?: number;
    maxLength?: number;
}

export class RequestValidationError extends Error {
    status: number;

    constructor(message: string, status = 400) {
        super(message);
        this.status = status;
    }
}

export function methodNotAllowed(
    res: NextApiResponse,
    methods: string[]
): void {
    res.setHeader("Allow", methods.join(", "));
    res.status(405).json({ error: "Method not allowed" });
}

export function requireBodyObject(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        throw new RequestValidationError("Invalid request body");
    }
    return value as Record<string, unknown>;
}

export function requireQueryString(
    value: string | string[] | undefined,
    field: string,
    options: StringOptions = {}
): string {
    if (!value || Array.isArray(value)) {
        throw new RequestValidationError(`${field} is required`);
    }

    return requireString(value, field, options);
}

export function requireString(
    value: unknown,
    field: string,
    options: StringOptions = {}
): string {
    if (typeof value !== "string") {
        throw new RequestValidationError(`${field} is required`);
    }

    const trimmed = value.trim();
    const minLength = options.minLength ?? 1;
    const maxLength = options.maxLength ?? 5000;

    if (trimmed.length < minLength) {
        throw new RequestValidationError(`${field} must not be empty`);
    }

    if (trimmed.length > maxLength) {
        throw new RequestValidationError(
            `${field} must be at most ${maxLength} characters`
        );
    }

    return trimmed;
}

export function requireUuid(value: unknown, field: string): string {
    const text = requireString(value, field, { maxLength: 64 });
    if (!UUID_REGEX.test(text)) {
        throw new RequestValidationError(`${field} must be a valid UUID`);
    }
    return text;
}

export function toErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }
    return "Unknown error";
}

export function handleRouteError(
    res: NextApiResponse,
    error: unknown,
    fallbackMessage: string
): void {
    if (error instanceof RequestValidationError) {
        res.status(error.status).json({ error: error.message });
        return;
    }

    const message = toErrorMessage(error);
    console.error(fallbackMessage, message);
    res.status(500).json({ error: fallbackMessage });
}