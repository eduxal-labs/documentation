---
title: Integration Guide
description: Frontend integration guidance for the Eduxal Authentication service.
---

This guide is written for frontend developers building a client that integrates with the Eduxal Authentication service. It covers the full lifecycle of authentication: from the initial login flow through token management, session control, and account operations.

---

## Login Flow Handling

Authentication always begins with `POST /auth/login`, which sends a one-time password (OTP) to the user's phone via WhatsApp. The flow then branches depending on whether the phone number belongs to an existing account.

### 1. Request an OTP

```https://auth.eduxal.com/auth/login
POST https://auth.eduxal.com/auth/login
Content-Type: application/json

{
  "phone": "<phone-number>"
}
```

On success (`200 OK`), the response includes the `phone`, `created`, and `ttl` fields. Use `ttl` to display a countdown or expiry notice to the user. The OTP itself is never in the response — it arrives on WhatsApp only.

**Handling rate limiting:** A `429` response means an OTP was already sent within the last 60 seconds. Parse the `ttl` from the previous `200` response (if stored) and disable the resend button until that time passes.

### 2. Collect and submit the OTP

Present a 6-digit input to the user. Once they enter the code, submit it along with the phone number and a device label:

```https://auth.eduxal.com/auth/verify
POST https://auth.eduxal.com/auth/verify
Content-Type: application/json

{
  "phone":  "<phone-number>",
  "code":   "<6-digit-otp>",
  "device": "<device-label>"
}
```

The `device` field is a human-readable string that identifies the client (for example, `"Chrome on macOS"`). Use a value that will be recognisable to the user when they view their session list.

### 3. Branch on the response shape

The `POST /auth/verify` response does not include a type field. Determine the next step by inspecting the response shape:

| Response contains        | Meaning                       | Next step                          |
|--------------------------|-------------------------------|------------------------------------|
| `token` key              | New user — no account exists  | Proceed to account setup           |
| `session` + `access_token` keys | Existing user — login complete | Store tokens and continue |

**New user path:** The `token` value is a setup token valid for **15 minutes**. Immediately present a registration form asking for the user's display name. Do not delay — the token expires quickly.

**Existing user path:** Store the `access_token`, `refresh_token`, and `session` values. The user is now authenticated.

### 4. Complete registration (new users only)

Send the setup token in the `Authorization` header along with the user's name and device:

```https://auth.eduxal.com/auth/setup
POST https://auth.eduxal.com/auth/setup
Authorization: Bearer <setup-token>
Content-Type: application/json

{
  "name":   "<display-name>",
  "device": "<device-label>"
}
```

On success, the response includes `session`, `access_token`, `refresh_token`, and the newly created `user` object. Store the tokens. The `user.profiled` field will be `false` for all new accounts — use this to determine whether to prompt the user to complete their profile.

---

## Storing Tokens

After a successful login or registration, you will have three values to persist:

| Value           | TTL     | Notes                                                    |
|-----------------|---------|----------------------------------------------------------|
| `access_token`  | 2 days  | Used on all authenticated requests.                     |
| `refresh_token` | 52 days | Used only on `GET /auth/refresh`. Keep separate from the access token. |
| `session`       | —       | Used to identify the session when listing or revoking sessions. |

**Storage guidance:**

- Store tokens in a location that persists across page loads or app restarts, but is not accessible to third-party scripts.
- Never store tokens in a location that is logged, transmitted in URLs, or exposed to untrusted code.
- Always overwrite previously stored tokens when new values are received from `GET /auth/refresh`.
- Clear all stored tokens immediately when the user logs out, their session is revoked, or their account is deleted.

The access token's 2-day TTL is short by design. Plan your storage and refresh strategy so the user is not interrupted by unexpected `401` errors mid-session.

---

## Token Refresh Handling

When the access token expires, use the refresh token to obtain a new token pair without requiring the user to log in again.

### When to refresh

Refresh proactively rather than reactively where possible. Two practical strategies:

1. **Time-based:** Record the timestamp when the access token was issued. Before making an authenticated request, check whether the token will expire soon (for example, within the next hour) and refresh it first.
2. **Reactive:** Attempt the request normally. If it returns `401 unauthorized`, refresh the token and retry the original request once.

### Calling the refresh endpoint

```https://auth.eduxal.com/auth/refresh
GET https://auth.eduxal.com/auth/refresh
Authorization: Bearer <refresh-token>
```

No request body is needed. On success (`200 OK`), the response has the same shape as the login response: `session`, `access_token`, `refresh_token`, and `user`.

**Important:** Both tokens are rotated on every refresh. Always replace both the stored `access_token` and `refresh_token` with the new values — do not discard the new refresh token.

### Handling refresh failure

| Response        | Action                                                                          |
|-----------------|---------------------------------------------------------------------------------|
| `401 unauthorized` | Refresh token has expired (> 52 days). Clear stored tokens and send the user to the login screen. |
| `403 permission denied` | Session is no longer eligible for renewal. Clear tokens and redirect to login. |
| `404 user not found` | The account no longer exists. Clear tokens and redirect to login.          |
| `400 invalid token` | The stored refresh token is malformed or corrupted. Clear tokens and redirect to login. |

If multiple concurrent requests trigger a refresh at the same time, ensure only one refresh call is in flight at a time. Queue the other requests and resolve them with the new token once the refresh completes.

---

## Session Management

Each login or registration creates a session. Sessions are tied to the refresh token — revoking a session prevents any further token refresh for that device.

### Listing sessions

```https://auth.eduxal.com/sessions
GET https://auth.eduxal.com/sessions
Authorization: Bearer <access-token>
```

The response is a top-level JSON array (not a wrapped object). Each entry includes:

| Field     | Type     | Description                                        |
|-----------|----------|----------------------------------------------------|
| `id`      | `string` | Session identifier. Use this to revoke the session. |
| `device`  | `string` | The device label provided at login or registration. |
| `created` | `string` | ISO 8601 timestamp when the session was created.   |
| `ttl`     | `string` | ISO 8601 timestamp when the session expires.       |

An empty array is a valid response and does not indicate an error.

### Revoking a session

```https://auth.eduxal.com/sessions/{id}
DELETE https://auth.eduxal.com/sessions/69ed056664bc5d80849a9322
Authorization: Bearer <access-token>
```

Replace the path segment with the `id` returned by `GET /sessions`. The operation is idempotent — a `200 OK` response with a `null` body is returned whether or not the session existed. Use this to implement "log out of all devices" (by iterating over all session IDs) or to let users revoke individual devices from a security settings screen.

---

## Phone Number Change

Changing a phone number is a two-step flow. The new number receives an OTP to confirm ownership before the change is committed.

### Step 1 — Initiate the change

```https://auth.eduxal.com/user/change-phone
POST https://auth.eduxal.com/user/change-phone
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "phone": "<new-phone-number>"
}
```

On success, an OTP is sent to the **new** phone number. The response (`phone`, `created`, `ttl`) mirrors the `POST /auth/login` response. Display the expiry time to the user.

**Common errors to handle on the client:**

- `400 nothing new to update` — the user submitted their current phone number. Show a validation message before submitting.
- `409 record already exists` — the new phone number is already registered to another account.
- `429` — resend is rate-limited; use the previous `ttl` to manage the resend button state.

### Step 2 — Confirm the change

```https://auth.eduxal.com/user/confirm-change-phone
PATCH https://auth.eduxal.com/user/confirm-change-phone
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "phone": "<new-phone-number>",
  "code":  "<6-digit-otp>"
}
```

Use the same new phone number submitted in Step 1. On success, the response is the full updated user object with `phone` reflecting the new number. Update the locally cached user record accordingly.

Existing tokens remain valid after the phone number change — no re-authentication is required.

---

## Account Deletion

Account deletion is also a two-step flow. The OTP is sent to the user's **current** phone number as a confirmation step before the account is permanently removed.

### Step 1 — Initiate deletion

```https://auth.eduxal.com/user
DELETE https://auth.eduxal.com/user
Authorization: Bearer <access-token>
```

No request body is needed. On success, an OTP is sent to the user's current phone number and the response mirrors the `POST /auth/login` response shape. Inform the user that a confirmation code has been sent to their registered phone.

### Step 2 — Confirm deletion

```https://auth.eduxal.com/user/confirm-delete
PATCH https://auth.eduxal.com/user/confirm-delete
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "phone": "<current-phone-number>",
  "code":  "<6-digit-otp>"
}
```

Use the user's current phone number (the one that received the OTP) and the 6-digit code.

**On success:** The response is `null`. The account has been permanently deleted and cannot be recovered. Immediately:

1. Clear all locally stored tokens (`access_token`, `refresh_token`, `session`).
2. Clear any locally cached user data.
3. Redirect the user out of the authenticated experience (for example, to a logged-out landing screen).

Do not attempt any further authenticated requests after receiving a `null` response from this endpoint.

---

## Common Client Pitfalls

### Using a refresh token on a non-refresh endpoint

The refresh token is only valid on `GET /auth/refresh`. Presenting it to any other authenticated endpoint returns `403 permission denied`. Always maintain separate storage slots for the access token and the refresh token to avoid mixing them up.

### Presenting the wrong token type

Each of the three token types (access, refresh, setup) is accepted only on specific endpoints. Presenting the wrong type results in `403 permission denied`. Check the [Token Lifecycle](/services/authentication/token-lifecycle) page for the accepted token type per endpoint.

### OTP expiry and stale verification requests

OTPs have a finite lifetime. If the user takes too long to enter a code, subsequent submission will return `404 verification code not found`. Handle this gracefully by showing a clear expiry message and offering a resend option (subject to the 60-second rate limit).

Setup tokens also expire after 15 minutes. If `POST /auth/setup` returns `401 unauthorized`, the setup token has likely expired. Restart the flow from `POST /auth/login`.

### Not rotating refresh tokens

Every successful call to `GET /auth/refresh` issues a new refresh token and invalidates the old one. If you store only the new access token and discard the new refresh token, the next refresh attempt will fail with `400 invalid token`. Always persist both tokens returned from the refresh endpoint.

### Ignoring the response body on account deletion

`PATCH /user/confirm-delete` returns `null` on success — not an empty object or a status string. Check for a `200` status code rather than checking for a specific response body shape.

### Sending requests after receiving a session-revoked or account-deleted response

After a `403` or `404` on `GET /auth/refresh`, do not retry the request or attempt to re-use any stored token. The session or account is gone. Clear all local credentials immediately and prompt the user to log in.

### Missing `Content-Type` header

All endpoints that accept a JSON body require `Content-Type: application/json`. Omitting it results in a `400` request validation error. Ensure your HTTP client sets this header automatically for all POST and PATCH requests with a body.