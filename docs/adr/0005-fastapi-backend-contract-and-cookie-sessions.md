# 0005. FastAPI backend contract and cookie sessions

- Status: Accepted
- Date: 2026-12-18

## Context

The backend will be our own FastAPI service. The frontend is being built against mocks first (ADR 0004), so the conventions both sides follow have to be fixed now, or the switch-over will break. Authentication must not expose credentials to XSS.

## Decision

**Transport**

- The API is served **same-origin** under `/api/v1` (`VITE_API_BASE_URL`; validated at startup to be a root-relative path or an `https://` URL). In development, Vite proxies `/api` to FastAPI (`API_PROXY_TARGET`, default `http://127.0.0.1:8000`); in production, a reverse proxy does the same. No CORS is needed.
- **JSON in camelCase.** FastAPI models use `alias_generator=to_camel` with `populate_by_name=True` and respond `by_alias`, so the client does no key mapping.
- **Errors use FastAPI's shape:** `{"detail": "message"}`, `{"detail": {"code", "message"}}` for domain errors, and the standard 422 list `{"detail": [{"loc", "msg", "type"}]}`. `apiRequest` turns them into `ApiError` (`status`, `code`, `fieldErrors`). The UI shows localised text chosen by `code`, never the server's English message.
- Status codes the UI relies on: 401 not signed in, 402 plan doesn't include it, 403 not allowed, 404, 409, 422, 429.

**Sessions**

- **Server-side sessions in an `HttpOnly; Secure; SameSite=Lax; Path=/` cookie**, set by FastAPI. The frontend never sees or stores a token: nothing in `localStorage` or JS memory.
- `GET /auth/session` returns the learner, or 401 for guests (cached as `null` on the client). Sign-in and sign-out are `POST /auth/sign-in` and `POST /auth/sign-out`. Social or OAuth sign-in, if added, runs the authorization-code flow with PKCE on the server.
- **CSRF:** on top of `SameSite=Lax`, a double-submit token. FastAPI sets a readable `csrf_token` cookie; `apiRequest` echoes it in `X-CSRF-Token` on every non-GET request, and FastAPI rejects mismatches.
- **Route guards are UX only** (`app/guards.ts`). The backend authorises every request, including plan entitlements.

## Alternatives considered

- **JWT in `localStorage` with a bearer header:** simple, but any XSS can steal the token, and revoking it is hard.
- **Cross-origin API with CORS and credentials:** more configuration and more ways to get cookies wrong, with no benefit for a single web client.
- **snake_case on the wire with client-side mapping:** a transform on every request, and the types stop matching the network tab.

## Consequences

- The mock handlers must follow these conventions too (they do: 401 for guests, FastAPI error bodies).
- Deployment needs a reverse proxy that routes `/api` to FastAPI on the same origin.
- The FastAPI side owes: camelCase aliases, the error shapes above, the session and CSRF cookies, and rate limiting on auth endpoints.
