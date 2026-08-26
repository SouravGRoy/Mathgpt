export type Segment = { type: 'text' | 'math-inline' | 'math-display'; content: string };

export function parseKaTeXSegments(input: string): Segment[] {
    const segments: Segment[] = [];
    let i = 0;
    while (i < input.length) {
        const inlineStart = input.indexOf('$', i);
        const displayStart = input.indexOf('$$', i);
        if (displayStart !== -1 && (displayStart <= inlineStart || inlineStart === -1)) {
            // display math
            const end = input.indexOf('$$', displayStart + 2);
            if (end === -1) {
                // unmatched, push rest as text
                segments.push({ type: 'text', content: input.slice(i) });
                break;
            }
            if (displayStart > i) segments.push({ type: 'text', content: input.slice(i, displayStart) });
            const content = input.slice(displayStart + 2, end);
            segments.push({ type: 'math-display', content });
            i = end + 2;
            continue;
        }
        if (inlineStart !== -1) {
            const end = input.indexOf('$', inlineStart + 1);
            if (end === -1) {
                segments.push({ type: 'text', content: input.slice(i) });
                break;
            }
            if (inlineStart > i) segments.push({ type: 'text', content: input.slice(i, inlineStart) });
            const content = input.slice(inlineStart + 1, end);
            segments.push({ type: 'math-inline', content });
            i = end + 1;
            continue;
        }
        // no more math
        segments.push({ type: 'text', content: input.slice(i) });
        break;
    }
    return segments;
}
