export type Room = {
    id: string;
    name: string;
    exam_track: string | null;
    member_count: number;
    created_at: string;
};

export type RoomPost = {
    id: string;
    room_id: string;
    user_id: string | null;
    problem_latex: string | null;
    solution_latex: string | null;
    explanation: string | null;
    upvotes: number;
    moderation_status: "pending" | "approved" | "rejected";
    created_at: string;
};

export type DailyChallenge = {
    id: string;
    date: string;
    question: string;
    answer: string;
    completions: number;
};

const now = () => new Date().toISOString();

const rooms: Room[] = [
    {
        id: "room-jee-advanced",
        name: "JEE Advanced Club",
        exam_track: "JEE",
        member_count: 182,
        created_at: now(),
    },
    {
        id: "room-sat-math",
        name: "SAT Math Sprint",
        exam_track: "SAT",
        member_count: 124,
        created_at: now(),
    },
    {
        id: "room-general-help",
        name: "General Help Desk",
        exam_track: "General",
        member_count: 301,
        created_at: now(),
    },
];

const roomPosts = new Map<string, RoomPost[]>([
    [
        "room-jee-advanced",
        [
            {
                id: "post-1",
                room_id: "room-jee-advanced",
                user_id: "user-1",
                problem_latex: "x^2 - 5x + 6 = 0",
                solution_latex: "x = 2 \text{ or } x = 3",
                explanation: "Factor into (x-2)(x-3).",
                upvotes: 14,
                moderation_status: "approved",
                created_at: now(),
            },
        ],
    ],
    [
        "room-sat-math",
        [
            {
                id: "post-2",
                room_id: "room-sat-math",
                user_id: "user-2",
                problem_latex: "\frac{x}{2} + 4 = 10",
                solution_latex: "x = 12",
                explanation: "Subtract 4, then multiply by 2.",
                upvotes: 8,
                moderation_status: "approved",
                created_at: now(),
            },
        ],
    ],
    ["room-general-help", []],
]);

function todayKey(): string {
    return new Date().toISOString().slice(0, 10);
}

const challenges = new Map<string, DailyChallenge>([
    [
        todayKey(),
        {
            id: "challenge-today",
            date: todayKey(),
            question: "Simplify: (x^2 - 9) / (x - 3)",
            answer: "x + 3",
            completions: 42,
        },
    ],
]);

export function listRooms(examTrack?: string | null): Room[] {
    if (!examTrack) return rooms;
    return rooms.filter((room) => {
        if (!room.exam_track) return true;
        return room.exam_track.toLowerCase() === examTrack.toLowerCase();
    });
}

export function createRoom(name: string, examTrack: string | null): Room {
    const room: Room = {
        id: `room-${crypto.randomUUID()}`,
        name,
        exam_track: examTrack,
        member_count: 1,
        created_at: now(),
    };
    rooms.unshift(room);
    roomPosts.set(room.id, []);
    return room;
}

export function getRoom(roomId: string): Room | null {
    return rooms.find((room) => room.id === roomId) || null;
}

export function listRoomPosts(roomId: string): RoomPost[] {
    return roomPosts.get(roomId) || [];
}

export function addRoomPost(roomId: string, post: Omit<RoomPost, "id" | "created_at" | "upvotes" | "moderation_status">): RoomPost {
    const nextPost: RoomPost = {
        ...post,
        id: `post-${crypto.randomUUID()}`,
        created_at: now(),
        upvotes: 0,
        moderation_status: "approved",
    };
    const posts = roomPosts.get(roomId) || [];
    posts.unshift(nextPost);
    roomPosts.set(roomId, posts);
    return nextPost;
}

export function upvoteRoomPost(roomId: string, postId: string): RoomPost | null {
    const posts = roomPosts.get(roomId) || [];
    const post = posts.find((item) => item.id === postId);
    if (!post) return null;
    post.upvotes += 1;
    return post;
}

export function getTodaysChallenge(): DailyChallenge {
    const key = todayKey();
    const existing = challenges.get(key);
    if (existing) return existing;

    const next: DailyChallenge = {
        id: `challenge-${key}`,
        date: key,
        question: "Solve: 2x + 5 = 17",
        answer: "x = 6",
        completions: 0,
    };
    challenges.set(key, next);
    return next;
}

export function submitChallengeAnswer(answer: string): { correct: boolean; challenge: DailyChallenge } {
    const challenge = getTodaysChallenge();
    const normalize = (value: string) => value.replace(/\s+/g, "").toLowerCase();
    const correct = normalize(answer) === normalize(challenge.answer);
    if (correct) {
        challenge.completions += 1;
    }
    return { correct, challenge };
}
