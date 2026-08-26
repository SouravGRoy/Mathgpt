export function estimateTokensFromChars(chars: number): number {
    // Simple heuristic: 4 chars per token
    return Math.max(1, Math.ceil(chars / 4));
}
