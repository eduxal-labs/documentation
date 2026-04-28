---
title: Register a New User
description: Step-by-step guide for implementing new user registration using the Eduxal Authentication service.
---

New user registration uses the same first two endpoints as the sign-in flow. The service distinguishes new from existing users automatically at the verify step: new users receive a short-lived setup token; existing users receive a full session directly. This guide covers the three-step path for a user who has no existing account.

## Prerequisites

Before you start, make sure you have:

- Network access to `https://auth.eduxal.com`
- A frontend capable of sending HTTP requests (browser `fetch`, Axios, or similar)
- A phone number input field and a 6-digit OTP input field in your UI
- A text input for the user's display name

---

## Overview

| Step | Endpoint | Purpose |
|------|----------|---------|
| 1 | `POST /auth/login` | Send an OTP to the user's phone via WhatsApp |
| 2 | `POST /auth/verify` | Verify the OTP — detect new vs. existing user |
| 3 | `POST /auth/setup` | Supply a display name and receive tokens (new users only) |

---

## Step 1: POST /auth/login

Send the user's phone number to the login endpoint. The service dispatches a 6-digit OTP to that number via WhatsApp.

```http
POST https://auth.eduxal.com/auth/login
Content-Type: application/json

{ "phone": "+12025551234" }
```

**Phone number format:** E.164 — a `+` sign followed by the country code and subscriber number, with no spaces or dashes (e.g., `+12025551234`, `+447911123456`, `+254712345678`). Validate the format client-side before submitting.

**Success response (200 OK):**

```json
{
  "phone":   "+12025551234",
  "created": "2025-04-26T07:30:00Z",
  "ttl":     "2025-04-26T07:45:00Z"
}
```

The OTP code is **never present in the response** — it arrives exclusively over WhatsApp.

**Key errors:**

| Status | Cause | Recommended action |
|--------|-------|--------------------|
| 422 | `phone` is missing or not a valid E.164 number | Validate the number client-side before submitting |
| 429 | An OTP was already sent to this number within the last 60 seconds | Show a cooldown message; do not retry immediately |
| 500 | Downstream delivery error | Show a generic error and offer a retry |

---

## Step 2: POST /auth/verify

Submit the phone number, the OTP the user received on WhatsApp, and a device label. **The shape of the response tells you whether this is a new or a returning user.**

```http
POST https://auth.eduxal.com/auth/verify
Content-Type: application/json

{
  "phone":  "+12025551234",
  "code":   "123456",
  "device": "My iPhone"
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `phone` | Yes | E.164 phone number |
| `code` | Yes | 6-digit OTP received on WhatsApp |
| `device` | Yes | Human-readable device label (e.g., `"My iPhone"`, `"Chrome on Windows"`) |

### Branching on the response

**New user** — response contains a `token` key:

```json
{ "token": "<setup-token>" }
```

The setup token is valid for **15 minutes**. Continue to [Step 3](#step-3-post-authsetup).

**Existing user** — response contains `access_token` and `refresh_token`:

```json
{
  "session":       "69ed056664bc5d80849a9322",
  "access_token":  "<access-token>",
  "refresh_token": "<refresh-token>",
  "user": { "..." }
}
```

If you receive `access_token`, the user already has an account and is now signed in — no further steps are required. Store the tokens and proceed to the authenticated part of your app.

> **Detection rule:** check the response shape — `token` key present → new user, proceed to Step 3. `session` + `access_token` keys present → existing user, login complete.

**Key errors:**

| Status | Message | Cause | Recommended action |
|--------|---------|-------|--------------------|
| 400 | `invalid verification code` | OTP is incorrect | Show an error and offer to resend |
| 403 | `permission denied` | Account not permitted to proceed | Show a generic error |
| 404 | `verification code not found` | No active verification request found for this number | Ask the user to restart from Step 1 |

---

## Step 3: POST /auth/setup

Use the setup token from Step 2 as a `Bearer` token. Provide the user's display name. The phone number is encoded in the setup token — you do not need to send it again.

```http
POST https://auth.eduxal.com/auth/setup
Authorization: Bearer <setup-token>
Content-Type: application/json

{
  "name":   "Jane Doe",
  "device": "My iPhone"
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `name` | Yes | User's display name |
| `device` | Yes | Human-readable device label — the same value used in Step 2 is fine |

**Success response (200 OK):**

```json
{
  "session":       "69ed056664bc5d80849a9322",
  "access_token":  "<access-token>",
  "refresh_token": "<refresh-token>",
  "user": {
    "id":       "507f1f77bcf86cd799439011",
    "phone":    "+12025551234",
    "name":     "Jane Doe",
    "level":    "Normal",
    "status":   "Active",
    "profiled": false,
    "created":  "2025-04-26T07:55:00Z"
  }
}
```

The `user.profiled` field is always `false` for newly created accounts.

**Key errors:**

| Status | Message | Cause | Recommended action |
|--------|---------|-------|--------------------|
| 401 | `unauthorized` | Setup token missing, wrong prefix, or expired (> 15 min) | Restart from Step 1 — the setup token cannot be renewed |
| 403 | `permission denied` | Token cannot be used for this action | Check that you are using the `token` from Step 2, not an access or refresh token |
| 422 | Request validation error | `name` or `device` is missing from the request body | Add the missing field and retry |

---

## After Registration

Once you receive `access_token` and `refresh_token` from Step 3:

1. **Store both tokens securely.** See the [sign-in guide](./sign-in.md#step-6-store-tokens-securely) for storage recommendations.
2. **Treat the user as authenticated.** Use the `access_token` in the `Authorization: Bearer` header for all subsequent API calls.
3. **Plan for token expiry.** The access token lasts **2 days** and the refresh token lasts **52 days**. See [Handle Token Refresh](./handle-token-refresh.md) to keep sessions alive without forcing re-authentication.

---

## UX Tip

Because new and returning users share the same first two steps, you can use a single UI flow for both:

1. Show the phone number input → call `POST /auth/login`.
2. Show the OTP input → call `POST /auth/verify`.
3. **Branch on the response:** if the response contains a `token` key, show the display name input and call `POST /auth/setup`. If it contains `access_token`, the user is already registered — proceed directly to the authenticated screen.

This lets you implement both flows in one coherent user journey without duplicating your OTP collection UI.

---

## What's Next

- Implement [token refresh](./handle-token-refresh.md) to handle access token expiry gracefully.
- Handle errors proactively with the patterns in [Handle Auth Errors](./handle-auth-errors.md).
- For the full API reference, see [Authentication Flows](/services/authentication/authentication-flows).