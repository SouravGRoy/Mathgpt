# Mathflow API

Next.js Pages Router backend for Mathflow.

## Responsibilities

- Validate and process chat requests server-side.
- Stream LLM responses from OpenRouter to clients via SSE.
- Persist conversations, transactions, and push tokens in Supabase.
- Send Expo push notifications after chat completion.

## Environment

Create `apps/api/.env.local`:

```env
SUPABASE_URL=https://your-project.supabase.co
# Optional alias also supported by server env loader:
# NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
OPENROUTER_API_KEY=your-openrouter-key
EXPO_ACCESS_TOKEN=
OPENROUTER_MODEL=meta-llama/llama-3.1-8b-instruct:free
```

## Development

```bash
npm install
npm run dev
```

## API Endpoints

- `GET /api/conversations?user_ip=:userIp`
- `POST /api/conversations` body: `{ user_ip }`
- `GET /api/conversations/:id?user_ip=:userIp`
- `DELETE /api/conversations/:id` body: `{ user_ip }`
- `POST /api/chat` body: `{ conversation_id, message, user_ip }` (SSE)
- `POST /api/push-token` body: `{ user_ip, token }`
- `DELETE /api/push-token` body: `{ token }`
- `POST /api/generate-title` body: `{ conversation_id, user_ip }`

## Internal Modules

- `lib/env.ts`: environment resolution helpers.
- `lib/request.ts`: request parsing and validation helpers.
- `lib/sse.ts`: streaming response utilities.
- `lib/openrouter.ts`: LLM streaming and title generation.
- `lib/supabase.ts`: Supabase admin client and shared types.
