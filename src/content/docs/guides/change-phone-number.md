---
title: Change a Phone Number
description: Step-by-step guide for implementing the phone number change flow using the Eduxal Authentication service.
---

This guide walks through implementing the phone number change flow for an authenticated user. The change is a two-step process: the user provides the new number (triggering an OTP to that new number), then confirms the change by submitting the OTP. The update is not committed until confirmation succeeds.

## Prerequisites

Before you start, make sure:

- The user is authenticated and you have a valid access token stored.
- The new phone number is not already registered to another account.
- The user has access to the new phone number and can receive WhatsApp messages on it.

---

## Step 1: POST /user/change-phone

Send the user's desired new phone number. The service dispatches a 6-digit OTP to the **new** number via WhatsApp.

```http
POST https://auth.eduxal.com/user/change-phone
Authorization: Bearer <access-token>
Content-Type: application/json

{ "phone": "+19998887777" }
```

**Phone number format:** E.164 — a `+` sign followed by the country code and subscriber number, with no spaces or dashes (e.g., `+19998887777`, `+447911123456`, `+254712345678`).

**Success response (200 OK):**

```json
{
  "phone":   "+19998887777",
  "created": "2025-04-26T10:00:00Z",
  "ttl":     "2025-04-26T10:15:00Z"
}
```

The OTP code is **never present in the response** — it is delivered exclusively to the new number via WhatsApp.

**Key errors:**

| Status | Message | Cause | Recommended action |
|--------|---------|-------|--------------------|
| 400 | `nothing new to update` | The submitted number is the same as the current one | Show "That is already your phone number." |
| 400 | `invalid phone number...` | Number fails E.164 validation | Validate the format client-side before submitting |
| 401 | `unauthorized` | Token missing, wrong prefix, or expired | Refresh the access token and retry |
| 403 | `permission denied` | Token is wrong type | Check that you are sending an access token, not a refresh or setup token |
| 409 | `record already exists` | Another account already uses this number | Show "This phone number is already associated with an account." |
| 429 | `too many requests, Please slow down` | OTP already sent to this number within the last 60 seconds | Show a cooldown message; do not retry immediately |

---

## Step 2: PATCH /user/confirm-change-phone

Submit the new phone number together with the OTP the user received on that number. On success, the phone number is immediately updated on the user's account.

```http
PATCH https://auth.eduxal.com/user/confirm-change-phone
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "phone": "+19998887777",
  "code":  "654321"
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `phone` | Yes | The new phone number — same value submitted in Step 1 |
| `code` | Yes | 6-digit OTP sent to the new number via WhatsApp |

**Success response (200 OK):**

The full updated user object with `phone` reflecting the new number:

```json
{
  "id":       "507f1f77bcf86cd799439011",
  "phone":    "+19998887777",
  "name":     "Jane Doe",
  "level":    "Normal",
  "status":   "Active",
  "profiled": true,
  "created":  "2025-01-15T10:30:00Z"
}
```

**Key errors:**

| Status | Message | Cause | Recommended action |
|--------|---------|-------|--------------------|
| 400 | `invalid verification code` | OTP does not match the stored code | Show "Invalid code. Please check and try again." |
| 401 | `unauthorized` | Token missing, wrong prefix, or expired | Refresh the access token and retry |
| 404 | `verification code not found` | OTP expired or no active request for this number | Show "Your code has expired." and offer to restart from Step 1 |
| 409 | `record already exists` | Phone number taken by another account between the two steps | Show "This phone number is already taken." |

---

## After a Successful Change

- **Update your local user record** with the new phone number returned in the response. No additional `GET /user` call is needed.
- **Existing tokens remain valid.** Tokens are tied to the user account, not the phone number. No re-authentication is required after a successful phone change.

---

:::tip[OTP goes to the new number]
The OTP in Step 1 is sent to the **new** phone number, not the user's current one. Before initiating the flow, make sure the user has access to the new number and can receive WhatsApp messages on it. If they do not receive the code, they may need to wait for the 60-second cooldown before requesting another.
:::

---

## What's Next

- Handle token expiry gracefully with [Handle Token Refresh](./handle-token-refresh.md).
- For error handling patterns, see [Handle Auth Errors](./handle-auth-errors.md).
- For the full API reference, see [User Endpoints](/services/authentication/user-endpoints).