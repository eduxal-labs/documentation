---
title: Account Deletion
description: The two-step account deletion flow for the Eduxal Authentication service.
---

Deleting a user account is an irreversible, two-step action designed to prevent accidental or unauthorized deletion. The user must first initiate deletion (which triggers an OTP to their phone), then confirm with that OTP before the account is permanently removed.

---

## Overview

| Step | Endpoint | What it does |
|------|----------|--------------|
| 1 — Initiate | `DELETE /user` | Sends a 6-digit verification code to the user's current phone number |
| 2 — Confirm | `PATCH /user/confirm-delete` | Validates the code and permanently deletes the account |

Both steps require a valid **access token** in the `Authorization` header.

---

## Step 1: Initiate Deletion

### `DELETE /user`

Sends a 6-digit OTP to the authenticated user's current phone number via WhatsApp. The account is **not** deleted at this point — this step only starts the flow.

> 🔑 **Requires access token**

### Request

```http
DELETE https://auth.eduxal.com/user
Authorization: Bearer <access-token>
```

No request body is needed.

### Success Response — 200 OK

Returns an OTP record confirming that the verification code was sent.

| Field | Type | Description |
|-------|------|-------------|
| `phone` | `string` | The phone number the OTP was sent to (E.164) |
| `created` | `string` | ISO 8601 timestamp of when the OTP was generated |
| `ttl` | `string` | ISO 8601 timestamp of when the OTP expires |

```json
{
  "phone": "+1234567890",
  "created": "2025-04-26T07:30:00Z",
  "ttl": "2025-04-26T07:45:00Z"
}
```

The OTP itself is **never returned in the response** — it is delivered exclusively via WhatsApp.

### Error Responses

| Status | Message | Condition |
|--------|---------|-----------|
| `401` | `unauthorized` | Header missing, wrong prefix, or access token expired |
| `403` | `permission denied` | Token is not an access token |
| `404` | `user not found` | User record does not exist |
| `429` | `too many requests, Please slow down` | A deletion code was already sent within the past 60 seconds |
| `500` | `internal server error` | Unexpected server-side error |

---

## Step 2: Confirm Deletion

### `PATCH /user/confirm-delete`

Validates the OTP received in Step 1 and permanently deletes the user account. On success, the account and all associated data are immediately removed.

> 🔑 **Requires access token**

### Request

```http
PATCH https://auth.eduxal.com/user/confirm-delete
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "phone": "+1234567890",
  "code": "861877"
}
```

### Request Body Parameters

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `phone` | `string` | ✅ Yes | The user's current phone number in E.164 format — must match the number that received the OTP |
| `code` | `string` | ✅ Yes | The 6-digit verification code received via WhatsApp |

### Success Response — 200 OK

Returns `null`. The account has been permanently deleted.

```json
null
```

### Error Responses

| Status | Message | Condition |
|--------|---------|-----------|
| `400` | `invalid verification code` | The OTP does not match the stored code, is expired, or is not valid for this deletion request |
| `401` | `unauthorized` | Header missing, wrong prefix, or access token expired |
| `403` | `permission denied` | Token is not an access token, or the verification request does not belong to the authenticated user |
| `404` | `verification code not found` | No active verification request was found for this phone number (OTP may have expired) |
| `500` | `internal server error` | Unexpected server-side error |

---

## After Successful Deletion

When `PATCH /user/confirm-delete` returns `200 null`, the account no longer exists. Your client application should immediately:

1. **Clear all stored tokens** — discard the access token, refresh token, and any stored session identifiers.
2. **Clear any locally cached user data** — names, profile fields, or any data derived from the account.
3. **Treat the user as signed out** — redirect them to a sign-in or farewell screen; do not attempt any further authenticated requests with the old tokens.

Any further API calls using the now-invalid tokens will receive `401 unauthorized` or `404 user not found` responses.

---

## Retry Behavior

Each OTP sent by `DELETE /user` is valid for a limited window (see the `ttl` field in the response). If the user does not confirm in time:

1. The OTP expires and `PATCH /user/confirm-delete` will return `404 verification code not found`.
2. Call `DELETE /user` again to generate and send a new OTP.
3. A **60-second cooldown** applies between successive sends — if you call `DELETE /user` again too quickly, the server returns `429 too many requests, Please slow down`. Wait until the cooldown window has elapsed before retrying.

---

## Error Cases Summary

| Scenario | What to do |
|----------|-----------|
| `401` on either step | Access token has expired — refresh it with `GET /auth/refresh`, then retry |
| `404 user not found` on Step 1 | The account was already deleted |
| `429` on Step 1 | Wait 60 seconds and then call `DELETE /user` again |
| `400 invalid verification code` on Step 2 | The entered code is wrong — prompt the user to re-check the code or request a new one |
| `404 verification code not found` on Step 2 | The OTP has expired — call `DELETE /user` again to get a fresh code |
| `403 permission denied` on Step 2 | Token mismatch — ensure the access token belongs to the same user who initiated deletion |