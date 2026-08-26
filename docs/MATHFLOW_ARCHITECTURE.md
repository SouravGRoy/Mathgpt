# Mathflow — architecture overview

This document summarises Mathflow's architecture, key pipelines, caching strategy, XP system, offline sync, and how to run evals locally.

Solver pipeline
- Python FastAPI sidecar (`solver/main.py`) runs SymPy-backed endpoints on `SOLVER_URL` (default `http://localhost:8001`).
- The App Router `/api/solver` proxies to this sidecar for verification and computation tasks.
- Dockerfile provided at `/solver/Dockerfile` for local/containerised runs.

Prompt caching strategy
- Primary LLM: Anthropic (`claude-sonnet-4-20250514`) when `ANTHROPIC_API_KEY` is present.
- Fallback: OpenRouter/OpenAI-compatible models when Anthropic is unavailable.
- System prompts are sent with an ephemeral-style cache hint (included in the request body) and logs capture input token approximations.

XP and streak system
- `user_stats` table stores XP and streaks.
- `/api/stats` supports GET and PATCH for retrieving and atomically updating XP.
- Mobile shows `XPToast` after awarded XP; `useStats` hook syncs state.

Offline sync
- Mobile uses `expo-sqlite` (stubs present) to queue pending messages in `pending_messages`.
- `useOffline` hook uses `@react-native-community/netinfo` to detect connectivity and trigger `sync.ts` to flush queued messages on reconnect.

Eval harness
- Fixtures in `evals/fixtures.ts` and runner `evals/run.ts` send test prompts to `/api/chat` and score matches.
- Run with: `npm run eval` (requires local dev server running at http://localhost:3000).

Notes
- All server-side code uses zod for request validation and a consistent response shape: `{ data: T | null, error: string | null }`.
- Logging is quiet in production and verbose in development via `apps/api/lib/logger.ts`.
