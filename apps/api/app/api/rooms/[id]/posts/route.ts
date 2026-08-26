import { NextResponse } from "next/server";
import { z } from "zod";
import { addRoomPost, getRoom, listRoomPosts, upvoteRoomPost } from "../../../../lib/community-store";

const CreatePostSchema = z.object({
    userId: z.string().min(1).max(80).optional(),
    problemLatex: z.string().max(2000).nullable().optional(),
    solutionLatex: z.string().max(2000).nullable().optional(),
    explanation: z.string().min(2).max(4000),
});

export async function GET(_: Request, context: { params: { id: string } }) {
    const { id } = context.params;
    const room = getRoom(id);
    if (!room) {
        return NextResponse.json({ data: null, error: "Room not found" }, { status: 404 });
    }

    return NextResponse.json({
        data: {
            room,
            posts: listRoomPosts(id),
        },
        error: null,
    });
}

export async function POST(request: Request, context: { params: { id: string } }) {
    const { id } = context.params;
    const room = getRoom(id);
    if (!room) {
        return NextResponse.json({ data: null, error: "Room not found" }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    if (body?.upvotePostId && typeof body.upvotePostId === "string") {
        const updated = upvoteRoomPost(id, body.upvotePostId);
        if (!updated) {
            return NextResponse.json({ data: null, error: "Post not found" }, { status: 404 });
        }
        return NextResponse.json({ data: { post: updated }, error: null });
    }

    const parsed = CreatePostSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json({ data: null, error: "Invalid post payload" }, { status: 400 });
    }

    const post = addRoomPost(id, {
        room_id: id,
        user_id: parsed.data.userId ?? null,
        problem_latex: parsed.data.problemLatex ?? null,
        solution_latex: parsed.data.solutionLatex ?? null,
        explanation: parsed.data.explanation,
    });

    return NextResponse.json({ data: { post }, error: null }, { status: 201 });
}
