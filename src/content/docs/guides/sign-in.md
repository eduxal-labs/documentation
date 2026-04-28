---
title: Sign In an Existing User
description: Step-by-step guide for implementing the sign-in flow in a frontend application using the Eduxal Authentication service.
---

This guide walks through implementing the sign-in flow for an existing user using the Eduxal Authentication service. By the end you will be able to collect a phone number, trigger an OTP, verify it, and receive the tokens your app needs to make authenticated requests.

## Prerequisites

Before you start, make sure you have:

- Network access to `https://auth.eduxal.com`
- A frontend capable of sending HTTP requests (browser `fetch`, Axios, or similar)
- A UI that can render a phone number input and a 6-digit OTP input field
- A way to store tokens securely on the client (see [Step 6](#step-6-store-tokens-securely))

---

## Step 1: Collect the Phone Number

Prompt the user for their phone number. The Authentication service expects numbers in **E.164 format** — a `+` sign followed by the country code and subscriber number, with no spaces or dashes.

Examples of valid numbers:
- `+12025551234` (US)
- `+447911123456` (UK)
- `+254712345678` (Kenya)

Validate the format client-side before submitting to avoid unnecessary round trips.

---

## Step 2: POST /auth/login

Send the phone number to the login endpoint. This triggers the service to dispatch a 6-digit OTP to the user's WhatsApp account.

```http
POST https://auth.eduxal.com/auth/login
Content-Type: application/json

{ "phone": "+12025551234" }
```

**Expected response (200 OK):**

```json
{ "message": "Verification code sent." }
```

A `200` response means the OTP has been dispatched. If the request fails, check the [Error handling](#error-handling) section below.

---

## Step 3: Collect the OTP

Show the user a 6-digit input field and instruct them to check their WhatsApp for the verification code.

Keep the following in mind:

- **Codes are time-limited.** If the user waits too long, the code will expire. Display a note such as *"Didn't receive a code? Request a new one."* with a way to restart Step 2.
- **Codes are single-use.** Once submitted successfully, the same code cannot be reused.

---

## Step 4: POST /auth/verify

Submit the phone number and the OTP the user entered.

```http
POST https://auth.eduxal.com/auth/verify
Content-Type: application/json

{ "phone": "+12025551234", "code": "123456" }
```

**Expected response (200 OK):** either a setup token (new user) or access and refresh tokens (existing user) — see Step 5.

---

## Step 5: Handle the Response

The shape of the response body tells you whether this is a new or returning user.

### Returning user — tokens issued directly

If the response contains `access_token` and `refresh_token`, the user already has an account. Store the tokens (see Step 6) and proceed to the authenticated part of your app.

```json
{
  "access_token": "<jwt>",
  "refresh_token": "<jwt>"
}
```

### New user — setup required

If the response contains a `token` key (a **setup token**), the phone number is not yet registered. Redirect the user to your account-creation flow and include the setup token when calling `POST /auth/setup`.

```json
{
  "token": "<setup-jwt>"
}
```

The setup token is scoped exclusively to `POST /auth/setup` and expires after **15 minutes**. After a successful setup call, the service returns the full `access_token` + `refresh_token` pair.

---

## Step 6: Store Tokens Securely

Once you have `access_token` and `refresh_token`, store them safely:

| Token | Recommended storage |
|-------|---------------------|
| Access token | In-memory (JS variable / React state) for web; secure keychain for mobile |
| Refresh token | `HttpOnly` cookie (web) or OS secure keychain (iOS / Android) |

**Avoid storing refresh tokens in `localStorage` or `sessionStorage` in production.** These are accessible to any JavaScript running on the page, making them vulnerable to XSS attacks.

The access token is valid for **2 days**. See [Handle Token Refresh](./handle-token-refresh.md) to learn how to keep sessions alive beyond that without asking the user to sign in again.

---

## Error Handling

| Error | HTTP status | Recommended action |
|-------|-------------|-------------------|
| Invalid or expired OTP | 401 | Show an error message and offer a "Resend code" option |
| Malformed request body | 400 | Check that `phone` is in E.164 format and `code` is a 6-digit string |
| Rate limited | 429 | Show a cooldown message; do not retry immediately |
| Server error | 5xx | Show a generic error and allow the user to try again |

---

## What's Next

- **New users:** follow the `POST /auth/setup` flow to complete account creation.
- **All users:** implement [token refresh](./handle-token-refresh.md) so sessions survive beyond the 2-day access token lifetime.
- For the full API reference, see [Authentication API Reference](/services/authentication/api).