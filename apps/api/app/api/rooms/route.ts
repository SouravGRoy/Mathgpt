import { NextResponse } from "next/server";
import { z } from "zod";
import { createRoom, listRooms } from "../../../lib/community-store";

const CreateRoomSchema = z.object({
    name: z.string().min(2).max(80),
    examTrack: z.string().min(1).max(30).nullable().optional(),
});

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const examTrack = searchParams.get("examTrack");
    return NextResponse.json({ data: { rooms: listRooms(examTrack) }, error: null });
}

export async function POST(request: Request) {
    const body = await request.json().catch(() => ({}));
    const parsed = CreateRoomSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json({ data: null, error: "Invalid room payload" }, { status: 400 });
    }

    const room = createRoom(parsed.data.name, parsed.data.examTrack ?? null);
    return NextResponse.json({ data: { room }, error: null }, { status: 201 });
}
