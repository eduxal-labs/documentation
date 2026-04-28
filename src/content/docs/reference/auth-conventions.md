---
title: Auth Conventions
description: Shared authentication and authorization conventions used across Eduxal services.
---

This page documents the authentication and authorization conventions that apply across all Eduxal platform services. Client implementations should follow these conventions to ensure correct and secure interaction with the API.

---

## 1. Bearer Token Format

All authenticated endpoints require a bearer token in the `Authorization` HTTP request header:

```
Authorization: Bearer <token>
```

The header value must be the literal string `Bearer ` (with a trailing space) followed immediately by the token. No other schemes (e.g., `Basic`, `Token`) are accepted.

**What happens when the header is incorrect:**

| Condition | Status | Message |
|-----------|--------|---------|
| `Authorization` header is missing entirely | `401` | `unauthorized` |
| Header is present but does not start with `Bearer ` | `401` | `unauthorized` |
| Header is present and prefixed correctly, but the token is malformed or unparseable | `400` | `invalid token` |
| Token is structurally valid but has expired | `401` | `unauthorized` |
| Token is valid but is the wrong type for this endpoint | `403` | `permission denied` |

These checks run before any endpoint-specific logic. A `401` means you need to re-authenticate or rotate tokens. A `403` means you are authenticated but using the wrong token type — check the scoping table below.

---

## 2. Token Types and Endpoint Scoping

The Eduxal Authentication service issues three distinct bearer token types. Each type is scoped to a specific class of endpoints and will be rejected everywhere else.

| Token type | TTL | Valid on | Rejected on |
|------------|-----|----------|-------------|
| **Access token** | 2 days | All standard authenticated endpoints (`GET /user`, `PATCH /user/rename`, `DELETE /user`, session endpoints, etc.) | `GET /auth/refresh`, `POST /auth/setup` |
| **Refresh token** | 52 days | `GET /auth/refresh` only | All other endpoints |
| **Setup token** | 15 minutes | `POST /auth/setup` only | All other endpoints |

**Key rules:**

- Presenting a refresh token on any endpoint other than `GET /auth/refresh` returns `403 Forbidden`.
- Presenting a setup token on any endpoint other than `POST /auth/setup` returns `403 Forbidden`.
- Presenting an access token on `GET /auth/refresh` or `POST /auth/setup` returns `403 Forbidden`.
- All three token types return `401 Unauthorized` if expired, regardless of which endpoint they are used on.

Clients should store each token type separately and route them to the correct endpoint. Never use a refresh token as a general-purpose access credential.

---

## 3. Phone Number Format

All phone numbers submitted to the API must be in **E.164 format** — the international standard for phone number representation.

**Rules:**

- Must begin with a `+` sign.
- Followed immediately by the country code, then the subscriber number.
- No spaces, dashes, parentheses, or other separators.
- Examples: `+12025551234` (US), `+254759762268` (Kenya), `+447911123456` (UK).

**Invalid examples** (all will be rejected with `400 Bad Request`):

- `0759762268` — missing country code and `+` prefix
- `+254 759 762 268` — contains spaces
- `(+254) 759-762-268` — contains parentheses and dashes
- `00254759762268` — uses `00` prefix instead of `+`

The API returns `{ "message": "invalid phone number. Make sure to include country code" }` when phone validation fails. Clients should validate phone input on the client side before submission to surface a friendlier error to users earlier in the flow.

---

## 4. OTP / Verification Code Conventions

OTPs (one-time passwords) are used throughout the authentication and account management flows to verify phone number ownership.

- **Format:** 6-digit numeric string (e.g., `"136483"`).
- **Delivery:** Sent exclusively via **WhatsApp** to the phone number being verified. The code is never present in any API response.
- **Expiry:** OTPs are time-limited. If the code expires before submission, start the flow again by requesting a new OTP.
- **Single-use:** Submitting a correct OTP consumes it. It cannot be reused.
- **Invalidation:** Requesting a new OTP for a phone number invalidates any previously issued OTP for that number.
- **Resend cooldown:** There is a **60-second cooldown** between successful OTP send requests for the same phone number. Attempting to resend within this window returns `429 Too Many Requests` with the message `too many requests, Please slow down`. Clients should disable the resend control and display a countdown timer during this window.
- **New user vs. existing user:** On `POST /auth/verify`, the response shape indicates the account state — a `token` key means the phone is unregistered (setup token issued); `session` + `access_token` keys mean an existing account was found. There is no explicit `type` field.

---

## 5. Error Response Format

All API errors return a JSON object with a single `message` field:

```json
{ "message": "error message string" }
```

The HTTP status code signals the error category (see [Status Codes](/reference/status-codes)). The `message` value provides the specific reason within that category.

**Exception:** Some low-level request validation errors — such as a missing `Content-Type` header or completely unparseable request bodies — may return a plain-text response rather than JSON. Clients should not assume every error response is valid JSON, and should handle parse failures gracefully.

**Best practice:** Branch primarily on the HTTP status code in your error-handling logic, and use the `message` value for logging, debugging, or displaying context-specific guidance to users.

---

## 6. Idempotency Notes

Not all endpoints behave identically when called multiple times with the same input.

- **`DELETE /sessions/{id}` is idempotent.** Calling it on a session that has already been deleted (or never existed) returns `200 OK` — it does not return `404`. Clients can safely retry this request without checking whether the session exists first.

- **`DELETE /user` is not idempotent.** Each call sends a new OTP to the user's phone via WhatsApp and enforces a 60-second cooldown. It has a real-world side effect (WhatsApp message delivery) and will return `429 Too Many Requests` if called again within the cooldown window.

- **`POST /auth/login`** (OTP send) is also not idempotent for the same reason — each successful call sends a message and invalidates the previous OTP for that phone number.

- **`PATCH` endpoints** (`/user/rename`, `/user/confirm-change-phone`, `/user/confirm-delete`) are safe to retry on network failure before a response is received, but calling them with the same payload after a successful response may return `400` with `nothing new to update` (for rename) or cause unexpected state changes.

---

## 7. Timestamp Format

All timestamps and datetime values returned by Eduxal APIs are formatted as **ISO 8601 / RFC 3339** strings in **UTC**, with a `Z` suffix:

```
2025-04-26T07:30:00Z
```

Fields that follow this convention include (but are not limited to):

| Field | Example |
|-------|---------|
| `created` (user account creation time) | `"2025-01-15T10:30:00Z"` |
| `created` (OTP generation time) | `"2025-04-26T07:30:00Z"` |
| `ttl` (OTP expiry time) | `"2025-04-26T07:45:00Z"` |

Clients should parse these values using an ISO 8601-compatible date library and store them in UTC. Display times in the user's local timezone only at the presentation layer. Do not compare or compute durations by string comparison — always parse to a native date/time type first.