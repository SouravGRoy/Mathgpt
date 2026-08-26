# Mathflow Monorepo

Mathflow is a server-side-first chat application with:
- `apps/mobile`: Expo React Native client
- `apps/api`: Next.js Pages Router API
- `supabase/migrations`: PostgreSQL schema and indexes

## Architecture

### Mobile (`apps/mobile`)
- Chat-first UI with sidebar history, streaming messages, retries, and markdown assistant rendering.
- All network calls go through `lib/api.ts`, backed by shared `lib/http.ts` and `lib/config.ts`.
- Push registration flows through backend `/api/push-token`.

### API (`apps/api`)
- Supabase and OpenRouter are called only from server routes.
- Request validation and response consistency are centralized in:
  - `lib/request.ts`
  - `lib/sse.ts`
  - `lib/env.ts`
- Conversation ownership is enforced by `user_ip` in ID-based routes.

## Environment Setup

Create `apps/api/.env.local` from this baseline:

```env
SUPABASE_URL=https://your-project.supabase.co
# Optional alias also supported by server env loader:
# NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
OPENROUTER_API_KEY=your-openrouter-key
EXPO_ACCESS_TOKEN=
OPENROUTER_MODEL=meta-llama/llama-3.1-8b-instruct:free
```

For mobile, set API base URL in either:
- `apps/mobile/app.json` at `expo.extra.apiBaseUrl`
- or `EXPO_PUBLIC_API_BASE_URL` env var

## Local Development

Install all workspaces:

```bash
npm install
```

Run API:

```bash
npm run api:dev
```

Run mobile app:

```bash
npm run mobile:start
```

## Database

Run `supabase/migrations/001_init.sql` in your Supabase SQL editor.

## Scripts

- `npm run api:dev`
- `npm run mobile:start`
- `npm run mobile:ios`
