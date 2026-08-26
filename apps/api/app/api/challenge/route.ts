import { NextResponse } from "next/server";
import { z } from "zod";
import { getTodaysChallenge, submitChallengeAnswer } from "../../../lib/community-store";

const SubmitSchema = z.object({
    answer: z.string().min(1).max(200),
});

export async function GET() {
    const challenge = getTodaysChallenge();
    return NextResponse.json({ data: { challenge }, error: null });
}

export async function POST(request: Request) {
    const body = await request.json().catch(() => ({}));
    const parsed = SubmitSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json({ data: null, error: "Invalid answer payload" }, { status: 400 });
    }

    const result = submitChallengeAnswer(parsed.data.answer);
    return NextResponse.json({
        data: {
            correct: result.correct,
            challenge: result.challenge,
            xpAwarded: result.correct ? 50 : 0,
        },
        error: null,
    });
}
