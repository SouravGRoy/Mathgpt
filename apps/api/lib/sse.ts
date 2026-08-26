import type { NextApiResponse } from "next";

export interface SseEvent {
    type: "token" | "done" | "title" | "error";
    content: string;
}

export function initializeSse(res: NextApiResponse): void {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();
}

export function writeSseEvent(res: NextApiResponse, event: SseEvent): void {
    if (res.writableEnded || res.destroyed) {
        return;
    }
    res.write(`data: ${JSON.stringify(event)}\n\n`);
}

export function closeSse(res: NextApiResponse): void {
    if (!res.writableEnded && !res.destroyed) {
        res.end();
    }
}