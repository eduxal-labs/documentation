---
title: Handle Auth Errors
description: Guide for handling common authentication errors gracefully in a frontend application.
---

The Eduxal Authentication service returns consistent, machine-readable error responses. Handling them properly lets your app degrade gracefully — keeping users informed without exposing internal details.

## Error Response Format

All error responses from the Authentication service return a JSON body with a single `message` field:

```json
{ "message": "unauthorized" }
```

The HTTP status code carries the primary classification; the `message` field provides a machine-readable detail string. Your error handling logic should branch on the status code first, and use the message for finer-grained decisions where needed.

---

## Common Error Patterns

### 401 Unauthorized

The request was made without a token, with a malformed token, or with a token that has expired.

**What to do:**

1. Attempt to refresh the session using `GET /auth/refresh` with the stored refresh token.
2. If the refresh succeeds, store the new tokens and retry the original request once.
3. If the refresh fails (also returns `401`), clear all stored tokens and redirect the user to the login screen.

See [Token Expiry Handling](#token-expiry-handling) for a complete decision tree.

---

### 403 Forbidden

The request was made with the wrong token type for the endpoint. This is a client-side programming error, not a user error.

Common mistakes:

| Mistake | Correct token |
|---------|---------------|
| Using an access token on `GET /auth/refresh` | Use the **refresh token** |
| Using a refresh token on `/user` endpoints | Use the **access token** |
| Using a setup token anywhere other than `POST /auth/setup` | Use the **setup token only** for setup |

**What to do:** Check that the token in the `Authorization` header matches what the endpoint expects. No retry is needed — fix the token type and resubmit.

---

### 400 Bad Request

The request body contains invalid input. Common causes include a malformed phone number, an incorrect OTP, or a malformed token string.

| Message | Meaning |
|---------|---------|
| `invalid phone number...` | Phone is not in E.164 format |
| `invalid verification code` | The OTP was submitted but is incorrect |
| `invalid token` | The token string itself is malformed |
| `nothing new to update` | The submitted value matches the current stored value |

**What to do:** Show a user-friendly error message and let the user correct their input. Do not retry automatically.

---

### 404 Not Found

A resource could not be found. The most common client-facing case is an expired OTP:

| Message | Meaning |
|---------|---------|
| `verification code not found` | No active verification request exists for this phone — the OTP has expired or was never requested |
| `user not found` | The user account does not exist (it may have been deleted after the token was issued) |
| `invalid session` | The referenced session was deleted (e.g., from another device) |

**Special case — session deletion:** If `DELETE /auth/session` returns `404 invalid session`, treat this as a success — the session is already gone.

**What to do for an expired OTP:** Show "Your code has expired. Request a new one." and provide a button to restart from the OTP request step.

---

### 409 Conflict

A record that conflicts with the submitted data already exists.

| Scenario | User-facing message |
|----------|---------------------|
| Phone number already registered to another account | "This phone number is already associated with an account." |

**What to do:** Show the specific message above. Do not retry automatically.

---

### 429 Too Many Requests

The client has hit a rate limit or a per-operation cooldown. OTP-related endpoints enforce a **60-second cooldown** between requests for the same phone number.

**What to do:**

- Show a message such as: *"Please wait before requesting a new code."*
- Parse the `message` field for cooldown details if available.
- Display a countdown timer to indicate when the user can try again.
- Do not retry automatically.

---

### 500 Internal Server Error

An unexpected error occurred on the server side.

**What to do:**

- Retry the request with exponential backoff: wait 2 seconds, then 4 seconds, then 8 seconds.
- After 3 failed attempts, show a generic error message: *"Something went wrong. Please try again later."*
- Do not expose the raw `"internal server error"` string to the user.

---

## Token Expiry Handling

When any authenticated request returns `401 Unauthorized`, follow this decision tree:

1. **Receive 401** on an authenticated request.
2. **Call `GET /auth/refresh`** with the stored refresh token.
3. **If refresh succeeds (200):**
   - Store the new `access_token` and `refresh_token`.
   - Retry the original request **once** with the new access token.
   - If the retry also returns `401`, treat it as a permanent failure and proceed to step 4.
4. **If refresh fails (401 or 403):**
   - Clear all stored tokens (access and refresh).
   - Redirect the user to the login screen.
   - Show the message: *"Your session has expired. Please sign in again."*

> **Do not retry the original request more than once after a refresh.** If the retry fails, you are in an unrecoverable state for that session.

For a full guide on implementing this pattern, including concurrent request handling, see [Handle Token Refresh](./handle-token-refresh.md).

---

## OTP-Specific Error Handling

OTP errors require careful UX treatment — the user cannot automatically fix them and needs clear guidance on what to do next.

| Scenario | Status | User-facing action |
|----------|--------|--------------------|
| Expired OTP | 404 | "Your code has expired. Request a new one." + resend button |
| Invalid OTP | 400 | "Invalid code. Please check and try again." + allow retry |
| OTP request cooldown | 429 | "Please wait before requesting a new code." + countdown timer |

**Limit OTP retry attempts.** After 3–5 failed OTP attempts, disable the submit button and require the user to request a fresh code. This prevents brute-force guessing and provides a clear exit from an error loop.

---

## Global Error Interceptor Pattern

For apps that make many authenticated requests, a global HTTP interceptor is the most maintainable way to handle `401` responses consistently. The general approach:

1. Wrap your HTTP client so that all requests pass through a central handler.
2. In the handler, inspect every response for a `401` status.
3. On `401`, suspend the failed request, call `GET /auth/refresh`, and on success replay the original request with the new token.
4. On refresh failure, reject the suspended request and trigger the logout flow.
5. If multiple requests fail with `401` simultaneously, perform **only one** refresh call — queue the other failed requests and replay them all once the refresh completes.

This keeps all token management in one place and prevents individual features from needing their own `401` handling logic.

---

## Never Expose Raw Error Messages

Always map API error messages to user-friendly strings before displaying them in your UI:

| API message | User-facing message |
|-------------|---------------------|
| `unauthorized` | "Please sign in to continue." |
| `permission denied` | "You don't have permission to do that." |
| `invalid verification code` | "Invalid code. Please try again." |
| `verification code not found` | "Your code has expired. Request a new one." |
| `record already exists` | "That phone number is already in use." |
| `too many requests, Please slow down` | "Please wait a moment before trying again." |
| `internal server error` | "Something went wrong. Please try again later." |

Never render `"internal server error"` or `"permission denied"` directly in your UI — they are confusing to non-technical users and may hint at implementation details you do not want to surface.

---

## What's Next

- Implement [token refresh](./handle-token-refresh.md) to handle session expiry automatically.
- For the full error code reference, see [Error Reference](/services/authentication/error-reference).