---
title: Handle Token Refresh
description: How to implement automatic token refresh in a frontend application using the Eduxal Authentication service.
---

Access tokens issued by the Eduxal Authentication service expire after **2 days**. Refresh tokens last **52 days**. A well-behaved client handles expiry gracefully — either proactively before it happens, or reactively when a request fails — without forcing the user to log in again.

This guide covers both strategies and explains how to handle edge cases like concurrent requests and full session expiry.

---

## Why token refresh matters

When an access token expires, any authenticated API request will return a `401 Unauthorized` response. If your client does not handle this, the user will appear to be "logged out" even though their session (refresh token) is still valid for up to 52 days.

Implementing token refresh lets you:

- Keep users logged in across multiple days without re-authentication
- Maintain seamless UX for long-running sessions
- Detect true session expiry (both tokens expired) and redirect to login appropriately

---

## The refresh endpoint

To obtain a new access token, send a request to the refresh endpoint using the stored refresh token as a bearer credential:

```http
GET https://auth.eduxal.com/auth/refresh
Authorization: Bearer <refresh-token>
```

A successful response contains both a new access token and a new refresh token:

```json
{
  "access_token": "<new-access-token>",
  "refresh_token": "<new-refresh-token>"
}
```

> **Important:** Both tokens are rotated on every refresh. You must store the new `refresh_token` returned in the response — the old one is immediately invalidated. If you discard the new refresh token, the user will need to log in again.

---

## Proactive refresh strategy

The proactive approach checks whether the access token is about to expire *before* making an API request. If it will expire within a short window (for example, less than 5 minutes), the client refreshes first, then proceeds with the original request using the new token.

**General algorithm:**

1. Before making any authenticated request, decode the access token and read its expiry time.
2. Compare the expiry time to the current time.
3. If the token expires in less than 5 minutes (or is already expired), call `GET /auth/refresh` with the stored refresh token.
4. Store the returned `access_token` and `refresh_token`.
5. Proceed with the original request using the new access token.

This strategy prevents mid-flight failures and provides the smoothest experience for users.

---

## Reactive refresh strategy

The reactive approach does not check token expiry proactively. Instead, it intercepts `401 Unauthorized` responses and attempts a refresh before retrying.

**General algorithm:**

1. Make the authenticated request normally.
2. If the response status is `401`:
   a. Call `GET /auth/refresh` with the stored refresh token.
   b. If the refresh succeeds, store the new tokens and retry the original request once with the new access token.
   c. If the refresh fails (e.g., the refresh token is also expired), clear all stored tokens and redirect the user to the login screen.
3. If the retry also returns `401`, treat it as a permanent auth failure — clear tokens and redirect to login.

> Only retry the original request **once** after a successful refresh. Do not create infinite retry loops.

---

## Handling concurrent requests

A common problem arises when multiple requests are in-flight simultaneously and all receive a `401` at the same time. A naive implementation would trigger one refresh per failed request, causing race conditions and invalidating tokens mid-flight.

**Recommended approach — single refresh with request queuing:**

1. Track whether a refresh is currently in progress using a shared flag (e.g., `isRefreshing`).
2. When the first `401` is received, set `isRefreshing = true` and begin the refresh call.
3. Any subsequent `401` responses received while `isRefreshing` is `true` should be added to a pending queue rather than triggering their own refresh.
4. When the refresh completes successfully:
   - Store the new tokens.
   - Set `isRefreshing = false`.
   - Replay all queued requests with the new access token.
5. If the refresh fails, reject all queued requests and redirect to login.

This ensures that exactly one refresh call is made, regardless of how many concurrent requests failed.

---

## Refresh failure handling

If the refresh request itself fails, it means the refresh token has expired (after 52 days of inactivity) or has been revoked (e.g., the session was deleted from another device).

When this happens:

1. **Clear all stored tokens** — remove both the access token and the refresh token from storage.
2. **Cancel any pending requests** — do not retry them; they cannot succeed without a valid session.
3. **Redirect the user to login** — the session has fully expired and the user must re-authenticate.

Avoid showing a generic error message in this case. A message like *"Your session has expired, please sign in again"* gives the user clear context.

---

## Token storage reminder

Both the access token and the refresh token must be stored securely:

- **Access token** — used on every request; can be stored in memory (a module-level variable or application state) for best security. Memory storage means it is lost on page refresh, but a refresh call will obtain a new one from the stored refresh token.
- **Refresh token** — long-lived and highly sensitive. In production browser applications, prefer `httpOnly` cookies (set by the server) to prevent JavaScript access. If cookies are not an option, use a secure, isolated storage mechanism appropriate to your platform (e.g., Keychain on iOS, Keystore on Android).
- **Do not store the refresh token in `localStorage`** in production — it is accessible to any JavaScript running on the page, including injected scripts.

Losing the refresh token (e.g., clearing site data) means the user must log in again — this is expected behavior.

---

## Summary

| Strategy | When to use |
|----------|-------------|
| Proactive refresh | Preferred for most apps; smoother UX, no mid-flight failures |
| Reactive refresh | Simpler to implement; acceptable when token decoding adds complexity |
| Concurrent request queuing | Required in any app that makes parallel API calls |

For most frontend applications, a combination of **proactive refresh** (to handle the common case) and **reactive refresh as a fallback** (to catch edge cases) provides the most robust experience.